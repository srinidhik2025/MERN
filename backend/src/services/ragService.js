const pdfParse = require('pdf-parse');
const env = require('../config/env');
const logger = require('../config/logger');
const LearningResource = require('../models/LearningResource');
const aiService = require('./aiService');

// In-memory tenant-isolated vector store fallback when Pinecone is not configured.
// Structure: Map<namespace, Array<{ id, values, metadata }>>
const localVectorIndex = new Map();

function getTenantNamespace(userId) {
  return `tenant-${String(userId)}`;
}

async function extractTextFromBuffer(buffer, mimeType, fallbackMeta = '') {
  if (mimeType === 'application/pdf') {
    try {
      const parsed = await pdfParse(buffer);
      const clean = (parsed.text || '').replace(/\s+/g, ' ').trim();
      if (clean.length > 0) return clean;
    } catch (err) {
      logger.warn('PDF text extraction warning', { error: err.message });
    }
  }
  return fallbackMeta || '';
}

function chunkText(text, chunkSize = 650, overlap = 120) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  const chunks = [];
  let start = 0;
  while (start < clean.length) {
    const end = Math.min(clean.length, start + chunkSize);
    chunks.push(clean.slice(start, end).trim());
    if (end >= clean.length) break;
    start = Math.max(0, end - overlap);
  }
  return chunks;
}

/**
 * Generates an embedding via Gemini/OpenAI if configured, otherwise computes
 * a deterministic 128-dim hashed character/word n-gram embedding for local cosine similarity.
 */
async function generateEmbedding(text) {
  const input = String(text || '').slice(0, 4000);

  if (env.ai.geminiApiKey) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/text-embedding-004:embedContent?key=${env.ai.geminiApiKey}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: { parts: [{ text: input }] },
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.embedding?.values)) return data.embedding.values;
      }
    } catch (err) {
      logger.warn('Gemini embedding failed, using local vector embedding', { error: err.message });
    }
  }

  if (env.ai.openaiApiKey) {
    try {
      const url = `${env.ai.openaiBaseUrl.replace(/\/$/, '')}/embeddings`;
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${env.ai.openaiApiKey}`,
        },
        body: JSON.stringify({
          model: 'text-embedding-3-small',
          input,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.data?.[0]?.embedding)) return data.data[0].embedding;
      }
    } catch (err) {
      logger.warn('OpenAI embedding failed, using local vector embedding', { error: err.message });
    }
  }

  // Deterministic 128-dim semantic token + trigram embedding
  const dims = 128;
  const vec = new Array(dims).fill(0);
  const tokens = input
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

  const features = [...tokens];
  for (const t of tokens) {
    for (let i = 0; i <= t.length - 3; i++) {
      features.push(t.slice(i, i + 3));
    }
  }

  for (const feat of features) {
    let h = 2166136261;
    for (let i = 0; i < feat.length; i++) {
      h ^= feat.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    const idx = Math.abs(h) % dims;
    vec[idx] += 1;
  }

  const norm = Math.sqrt(vec.reduce((acc, v) => acc + v * v, 0)) || 1;
  return vec.map((v) => v / norm);
}

function cosineSimilarity(a, b) {
  if (!a || !b || a.length !== b.length) return 0;
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  const denom = Math.sqrt(na) * Math.sqrt(nb);
  return denom ? dot / denom : 0;
}

async function upsertVectors(namespace, vectors) {
  if (env.pinecone.apiKey && env.pinecone.indexHost) {
    try {
      const host = env.pinecone.indexHost.replace(/^https?:\/\//, '').replace(/\/$/, '');
      const res = await fetch(`https://${host}/vectors/upsert`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Api-Key': env.pinecone.apiKey,
        },
        body: JSON.stringify({ namespace, vectors }),
      });
      if (res.ok) {
        return { backend: 'pinecone', count: vectors.length };
      }
      logger.warn('Pinecone upsert failed, using isolated local vector store', { status: res.status });
    } catch (err) {
      logger.warn('Pinecone upsert error, using local vector store', { error: err.message });
    }
  }

  const existing = localVectorIndex.get(namespace) || [];
  const filtered = existing.filter((v) => !vectors.some((nv) => nv.id === v.id));
  localVectorIndex.set(namespace, [...filtered, ...vectors]);
  return { backend: 'local-isolated-vector-store', count: vectors.length };
}

async function queryVectors(namespace, queryVector, topK = 5, filter = {}) {
  if (env.pinecone.apiKey && env.pinecone.indexHost) {
    try {
      const host = env.pinecone.indexHost.replace(/^https?:\/\//, '').replace(/\/$/, '');
      const res = await fetch(`https://${host}/query`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Api-Key': env.pinecone.apiKey,
        },
        body: JSON.stringify({
          namespace,
          vector: queryVector,
          topK,
          includeMetadata: true,
          filter,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        return { backend: 'pinecone', matches: data.matches || [] };
      }
    } catch (err) {
      logger.warn('Pinecone query error, using local vector store', { error: err.message });
    }
  }

  const entries = localVectorIndex.get(namespace) || [];
  const scored = entries
    .filter((item) => {
      if (filter.ownerId && item.metadata.ownerId !== filter.ownerId) return false;
      if (filter.resourceId && item.metadata.resourceId !== filter.resourceId) return false;
      return true;
    })
    .map((item) => ({
      id: item.id,
      score: cosineSimilarity(queryVector, item.values),
      metadata: item.metadata,
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);

  return { backend: 'local-isolated-vector-store', matches: scored };
}

async function deleteResourceVectors(namespace, resourceId) {
  const entries = localVectorIndex.get(namespace) || [];
  localVectorIndex.set(
    namespace,
    entries.filter((e) => e.metadata.resourceId !== String(resourceId))
  );
  if (env.pinecone.apiKey && env.pinecone.indexHost) {
    try {
      const host = env.pinecone.indexHost.replace(/^https?:\/\//, '').replace(/\/$/, '');
      await fetch(`https://${host}/vectors/delete`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Api-Key': env.pinecone.apiKey,
        },
        body: JSON.stringify({
          namespace,
          filter: { resourceId: { $eq: String(resourceId) } },
        }),
      });
    } catch {
      // Ignore cleanup failure
    }
  }
}

async function indexDocumentForRag({ resource, text }) {
  const ownerId = String(resource.uploader);
  const namespace = getTenantNamespace(ownerId);
  const chunks = chunkText(text, 650, 120);

  if (chunks.length === 0) {
    return { chunkCount: 0, namespace, backend: 'none' };
  }

  const vectors = [];
  for (let i = 0; i < chunks.length; i++) {
    const embedding = await generateEmbedding(chunks[i]);
    vectors.push({
      id: `${resource._id}_chunk_${i}`,
      values: embedding,
      metadata: {
        ownerId,
        resourceId: String(resource._id),
        title: resource.title,
        fileName: resource.fileName,
        skillCategory: resource.skillCategory,
        chunkIndex: i,
        text: chunks[i],
      },
    });
  }

  const upsertResult = await upsertVectors(namespace, vectors);

  resource.extractedText = text;
  resource.chunkCount = chunks.length;
  resource.indexedInRag = true;
  resource.ragNamespace = namespace;
  await resource.save();

  return {
    chunkCount: chunks.length,
    namespace,
    backend: upsertResult.backend,
  };
}

/**
 * Ensures strict tenant isolation: a user can ONLY query documents they own
 * OR documents explicitly shared with them / marked public (and re-indexed in accessible namespaces).
 */
async function askDocuments({ userId, question, resourceId = null }) {
  const accessibleQuery = {
    indexedInRag: true,
    $or: [
      { uploader: userId },
      { visibility: 'public' },
      { visibility: 'shared', sharedWith: userId },
    ],
  };
  if (resourceId) {
    accessibleQuery._id = resourceId;
  }

  const accessibleDocs = await LearningResource.find(accessibleQuery)
    .select('_id title fileName uploader ragNamespace skillCategory extractedText')
    .lean();

  if (accessibleDocs.length === 0) {
    return {
      answer:
        'You do not have any indexed PDF documents accessible yet. Upload a PDF document in "Ask Your Documents" to start querying it.',
      sources: [],
      vectorBackend: env.pinecone.apiKey ? 'pinecone' : 'local-isolated-vector-store',
    };
  }

  // Rehydrate local vector store from persisted extractedText if server restarted in dev
  for (const doc of accessibleDocs) {
    const ns = doc.ragNamespace || getTenantNamespace(doc.uploader);
    const currentEntries = localVectorIndex.get(ns) || [];
    const hasDoc = currentEntries.some((e) => e.metadata.resourceId === String(doc._id));
    if (!hasDoc && doc.extractedText) {
      const chunks = chunkText(doc.extractedText, 650, 120);
      const vectors = [];
      for (let i = 0; i < chunks.length; i++) {
        vectors.push({
          id: `${doc._id}_chunk_${i}`,
          values: await generateEmbedding(chunks[i]),
          metadata: {
            ownerId: String(doc.uploader),
            resourceId: String(doc._id),
            title: doc.title,
            fileName: doc.fileName,
            skillCategory: doc.skillCategory,
            chunkIndex: i,
            text: chunks[i],
          },
        });
      }
      await upsertVectors(ns, vectors);
    }
  }

  const queryVec = await generateEmbedding(question);
  const namespaces = [...new Set(accessibleDocs.map((d) => d.ragNamespace || getTenantNamespace(d.uploader)))];
  const allowedIds = new Set(accessibleDocs.map((d) => String(d._id)));

  let allMatches = [];
  let backendUsed = 'local-isolated-vector-store';

  for (const ns of namespaces) {
    const filter = resourceId ? { resourceId: String(resourceId) } : {};
    const res = await queryVectors(ns, queryVec, 5, filter);
    backendUsed = res.backend;
    const verified = res.matches.filter((m) => allowedIds.has(String(m.metadata?.resourceId)));
    allMatches = allMatches.concat(verified);
  }

  allMatches.sort((a, b) => b.score - a.score);
  const topChunks = allMatches.slice(0, 4);

  if (topChunks.length === 0) {
    return {
      answer: 'No relevant passages were found in your accessible documents for that question.',
      sources: [],
      vectorBackend: backendUsed,
    };
  }

  const contextBlock = topChunks
    .map((m, idx) => `[Source ${idx + 1}: ${m.metadata.title} (Chunk #${m.metadata.chunkIndex + 1})]\n${m.metadata.text}`)
    .join('\n\n');

  const prompt = `Answer the user's question ONLY using the retrieved document excerpts below. Cite sources like [Source 1].\n\nExcerpts:\n${contextBlock}\n\nQuestion: ${question}`;

  const generated = await aiService.generateTextWithFallback(
    prompt,
    'You are SkillSwap RAG Document Assistant. Ground every claim in the retrieved chunks and list citations.',
    () => {
      const bullets = topChunks.map(
        (m, idx) =>
          `- **[Source ${idx + 1}: ${m.metadata.title}]** ${m.metadata.text.slice(0, 260)}...`
      );
      return [
        `### Answer Based on Your Learning Documents`,
        `Based on the retrieved excerpts from **${[...new Set(topChunks.map((c) => c.metadata.title))].join(', ')}**:`,
        '',
        ...bullets,
      ].join('\n');
    }
  );

  return {
    answer: generated.text,
    provider: generated.provider,
    vectorBackend: backendUsed,
    sources: topChunks.map((m) => ({
      resourceId: m.metadata.resourceId,
      title: m.metadata.title,
      fileName: m.metadata.fileName,
      chunkIndex: m.metadata.chunkIndex,
      score: Number((m.score || 0).toFixed(3)),
      excerpt: m.metadata.text,
    })),
  };
}

module.exports = {
  extractTextFromBuffer,
  chunkText,
  generateEmbedding,
  indexDocumentForRag,
  askDocuments,
  deleteResourceVectors,
  getTenantNamespace,
};
