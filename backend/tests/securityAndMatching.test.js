const { validateExternalUrl } = require('../src/utils/ssrfGuard');
const { sanitizeObject, stripHtmlAndDangerousChars } = require('../src/utils/sanitize');
const { computeCompatibility, skillsMatch } = require('../src/services/matchingService');
const { chunkText, generateEmbedding } = require('../src/services/ragService');
const { hasValidMagicBytes } = require('../src/middleware/upload');
const aiService = require('../src/services/aiService');

describe('SkillSwap Security, Matching, RAG & AI Unit Tests', () => {
  test('SSRF Guard allows safe domains and blocks loopback/metadata/private IPs', () => {
    expect(() => validateExternalUrl('http://localhost:5000')).toThrow();
    expect(() => validateExternalUrl('http://127.0.0.1/secret')).toThrow();
    expect(() => validateExternalUrl('http://169.254.169.254/latest/meta-data/')).toThrow();
    expect(() => validateExternalUrl('http://10.0.0.5/internal')).toThrow();
    expect(() => validateExternalUrl('javascript:alert(1)')).toThrow();
    expect(() => validateExternalUrl('https://unlisted-evil-site.xyz/hook')).toThrow();

    expect(validateExternalUrl('https://meet.google.com/xyz-abcd-efg')).toBe(
      'https://meet.google.com/xyz-abcd-efg'
    );
    expect(validateExternalUrl('https://zoom.us/j/123456789')).toBe('https://zoom.us/j/123456789');
  });

  test('NoSQL & XSS sanitizers strip $ operators, dotted keys, and script tags', () => {
    const dirty = {
      email: 'user@example.com',
      $where: '1==1',
      nested: { $ne: null, 'a.b': 'injected', safe: 'ok' },
    };
    const cleaned = sanitizeObject(dirty);
    expect(cleaned.$where).toBeUndefined();
    expect(cleaned.nested.$ne).toBeUndefined();
    expect(cleaned.nested['a.b']).toBeUndefined();
    expect(cleaned.nested.safe).toBe('ok');

    const xss = '<script>alert(1)</script><b>Hello</b>';
    expect(stripHtmlAndDangerousChars(xss)).toBe('&lt;b&gt;Hello&lt;/b&gt;');
  });

  test('Magic-byte validator verifies PDF and PNG headers', () => {
    const pdfBuf = Buffer.from('%PDF-1.7 sample content');
    const fakePdf = Buffer.from('MZ executable masquerading as PDF');
    const pngBuf = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a]);

    expect(hasValidMagicBytes(pdfBuf, 'application/pdf')).toBe(true);
    expect(hasValidMagicBytes(fakePdf, 'application/pdf')).toBe(false);
    expect(hasValidMagicBytes(pngBuf, 'image/png')).toBe(true);
  });

  test('Intelligent Skill Matching computes real mutual scores & explanations', () => {
    expect(skillsMatch('Python', 'Python Programming')).toBe(true);
    expect(skillsMatch('UI/UX Design', 'UI/UX')).toBe(true);

    const srinidhi = {
      college: 'SECE',
      location: 'Coimbatore',
      availability: { days: ['Monday', 'Wednesday'], mode: 'both' },
    };
    const arun = {
      fullName: 'Arun Kumar',
      college: 'SECE',
      location: 'Coimbatore',
      availability: { days: ['Monday', 'Sunday'], mode: 'online' },
      averageRating: 4.9,
      reviewCount: 4,
      completedExchangesCount: 2,
    };

    const srinidhiSkills = {
      teach: [{ name: 'Python', category: 'Programming & Tech' }],
      learn: [{ name: 'UI/UX Design', category: 'UI/UX & Design' }],
    };
    const arunSkills = {
      teach: [{ name: 'UI/UX Design', category: 'UI/UX & Design' }],
      learn: [{ name: 'Python', category: 'Programming & Tech' }],
    };

    const result = computeCompatibility(srinidhi, srinidhiSkills, arun, arunSkills);
    expect(result.isMutualMatch).toBe(true);
    expect(result.compatibilityScore).toBeGreaterThanOrEqual(70);
    expect(result.iCanTeachThem).toContain('Python');
    expect(result.theyCanTeachMe).toContain('UI/UX Design');
    expect(result.explanations.some((e) => e.includes('Mutual Skill Match'))).toBe(true);
  });

  test('RAG chunking & deterministic embeddings produce normalized vectors', async () => {
    const text = 'SkillSwap RAG pipeline extracts PDF text, chunks it with overlap, and isolates tenant namespaces. '.repeat(20);
    const chunks = chunkText(text, 300, 50);
    expect(chunks.length).toBeGreaterThan(3);

    const vec = await generateEmbedding(chunks[0]);
    expect(Array.isArray(vec)).toBe(true);
    expect(vec.length).toBe(128);
    const norm = Math.sqrt(vec.reduce((s, v) => s + v * v, 0));
    expect(norm).toBeCloseTo(1, 3);
  });

  test('AI Learning Assistant generates structured paths & descriptions safely', async () => {
    const pathRes = await aiService.generateLearningPath({
      skill: 'React.js',
      level: 'Beginner',
      weeks: 4,
    });
    expect(pathRes.text).toContain('Week 1');
    expect(pathRes.text).toContain('Week 4');

    const descRes = await aiService.generateSkillDescription({
      title: 'Docker Security',
      category: 'Programming & Tech',
      proficiency: 'Advanced',
      type: 'teach',
    });
    expect(descRes.text).toContain('Docker Security');
  });
});
