const env = require('../config/env');
const logger = require('../config/logger');

async function callGemini(prompt, systemInstruction = '') {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${env.ai.geminiModel}:generateContent?key=${env.ai.geminiApiKey}`;
  const body = {
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: { temperature: 0.4, maxOutputTokens: 1200 },
  };
  if (systemInstruction) {
    body.systemInstruction = { parts: [{ text: systemInstruction }] };
  }

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini API error (${res.status}): ${errText}`);
  }
  const data = await res.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text || '';
}

async function callOpenAI(prompt, systemInstruction = '') {
  const url = `${env.ai.openaiBaseUrl.replace(/\/$/, '')}/chat/completions`;
  const messages = [];
  if (systemInstruction) messages.push({ role: 'system', content: systemInstruction });
  messages.push({ role: 'user', content: prompt });

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${env.ai.openaiApiKey}`,
    },
    body: JSON.stringify({
      model: env.ai.openaiModel,
      messages,
      temperature: 0.4,
      max_tokens: 1200,
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`OpenAI API error (${res.status}): ${errText}`);
  }
  const data = await res.json();
  return data.choices?.[0]?.message?.content || '';
}

async function generateTextWithFallback(prompt, systemInstruction, fallbackFn) {
  if (env.ai.geminiApiKey) {
    try {
      const text = await callGemini(prompt, systemInstruction);
      if (text) return { text, provider: 'gemini' };
    } catch (err) {
      logger.warn('Gemini call failed, falling back', { error: err.message });
    }
  }
  if (env.ai.openaiApiKey) {
    try {
      const text = await callOpenAI(prompt, systemInstruction);
      if (text) return { text, provider: 'openai' };
    } catch (err) {
      logger.warn('OpenAI call failed, falling back', { error: err.message });
    }
  }
  return { text: fallbackFn(), provider: 'skillswap-engine' };
}

async function recommendSkills({ user, availableSkills = [] }) {
  const teachNames = (user.skillsToTeach || []).map((s) => s.name).join(', ') || 'None';
  const learnNames = (user.skillsToLearn || []).map((s) => s.name).join(', ') || 'None';
  const catalogNames = availableSkills.slice(0, 25).map((s) => `${s.title} (${s.category})`).join('; ');

  const prompt = `User teaches: ${teachNames}. User wants to learn: ${learnNames}. Goals: ${user.learningGoals || 'Grow full-stack & interdisciplinary skills'}. Platform skills available: ${catalogNames}. Recommend 5 complementary skills with short reasons and next steps in markdown bullet points.`;

  return generateTextWithFallback(
    prompt,
    'You are SkillSwap AI Career & Peer Learning Advisor. Keep recommendations practical and concise.',
    () => {
      const suggestions = [
        {
          skill: 'System Design & API Architecture',
          reason: `Complements your current stack (${teachNames || 'core skills'}) and prepares you for real-world peer mentoring.`,
        },
        {
          skill: 'UI/UX Prototyping with Figma',
          reason: 'High mutual-exchange demand on SkillSwap; pairs naturally with software & product skills.',
        },
        {
          skill: 'Applied Generative AI & RAG',
          reason: 'Helps you integrate LLM workflows and document intelligence into portfolio projects.',
        },
        {
          skill: 'Technical Communication & Code Review',
          reason: 'Amplifies your effectiveness when teaching peers during 1-on-1 exchange sessions.',
        },
        {
          skill: 'Docker & Cloud Deployment',
          reason: 'Bridges development to production hosting on Render, Vercel, and Atlas.',
        },
      ];
      return suggestions
        .map((item, idx) => `${idx + 1}. **${item.skill}** — ${item.reason}`)
        .join('\n');
    }
  );
}

async function generateLearningPath({ skill, level = 'Beginner', weeks = 4, goal = '' }) {
  const prompt = `Create a structured ${weeks}-week peer-exchange learning path for "${skill}" starting at ${level} level. User goal: ${goal || 'Practical mastery'}. Include weekly milestones, hands-on mini-projects, and 3 measurable learning objectives.`;

  return generateTextWithFallback(
    prompt,
    'You are an expert curriculum designer for peer-to-peer skill exchanges.',
    () => {
      const totalWeeks = Math.max(2, Math.min(12, Number(weeks) || 4));
      const lines = [
        `### ${totalWeeks}-Week Learning Path: ${skill} (${level})`,
        '',
        '**Core Learning Objectives:**',
        `- Understand foundational mental models and core syntax/workflows of ${skill}.`,
        `- Build and review at least two practical artifacts with your SkillSwap partner.`,
        `- Demonstrate mastery by teaching a 20-minute recap session back to a peer.`,
        '',
      ];
      for (let w = 1; w <= totalWeeks; w++) {
        const phase =
          w === 1
            ? 'Foundations & Environment Setup'
            : w === totalWeeks
            ? 'Capstone Project & Peer Review'
            : `Applied Practice & Guided Patterns (Part ${w - 1})`;
        lines.push(`**Week ${w}: ${phase}**`);
        lines.push(`- Session Focus: Interactive walkthrough of ${skill} concepts (${level} track).`);
        lines.push(`- Practice Deliverable: Complete a focused 45-minute exercise and share notes in Learning Resources.`);
        lines.push('');
      }
      if (goal) lines.push(`*Tailored Goal Alignment:* ${goal}`);
      return lines.join('\n');
    }
  );
}

async function generateLearningObjectives({ skill, level = 'Intermediate' }) {
  const prompt = `Generate 5 SMART learning objectives for learning "${skill}" at "${level}" proficiency.`;
  return generateTextWithFallback(
    prompt,
    'Return clear, measurable learning objectives.',
    () =>
      [
        `1. Explain the core principles and vocabulary of **${skill}** clearly to a peer.`,
        `2. Apply **${skill}** (${level}) techniques to solve a real-world mini-challenge within 2 weeks.`,
        `3. Identify and debug 3 common pitfalls or anti-patterns in **${skill}**.`,
        `4. Collaborate with a SkillSwap partner to review and refine a shared deliverable.`,
        `5. Synthesize a concise cheat-sheet or guide in Learning Resources to reinforce retention.`,
      ].join('\n')
  );
}

async function summarizeResource({ title, content }) {
  const snippet = String(content || '').slice(0, 6000);
  const prompt = `Summarize the learning resource "${title}" into: (1) Executive Summary, (2) 5 Key Takeaways, and (3) 3 Suggested Study Questions.\n\nContent:\n${snippet}`;

  return generateTextWithFallback(
    prompt,
    'You summarize technical and academic learning documents accurately without inventing facts.',
    () => {
      const sentences = snippet
        .replace(/\s+/g, ' ')
        .split(/(?<=[.!?])\s+/)
        .filter((s) => s.length > 20);
      const top = sentences.slice(0, 5);
      return [
        `### Summary of "${title}"`,
        top.length
          ? top.slice(0, 2).join(' ')
          : `This resource covers structured study material related to ${title}.`,
        '',
        '**Key Takeaways:**',
        ...(top.length
          ? top.map((s) => `- ${s}`)
          : [`- Review core concepts introduced in ${title}.`, '- Practice applying these notes during your next SkillSwap session.']),
        '',
        '**Suggested Discussion Questions:**',
        `1. Which concept in "${title}" requires hands-on demonstration with your partner?`,
        '2. How can you apply the main workflow from this resource in a small project?',
        '3. What prerequisite concepts should be reviewed first?',
      ].join('\n');
    }
  );
}

async function generateSkillDescription({ title, category, proficiency, type }) {
  const prompt = `Write an engaging, clear 3-sentence SkillSwap listing description for a "${type}" skill: "${title}" in category "${category}" at "${proficiency}" level.`;
  return generateTextWithFallback(
    prompt,
    'Write concise, welcoming peer-to-peer skill descriptions.',
    () =>
      type === 'teach'
        ? `I offer structured, hands-on peer mentoring in ${title} (${proficiency} level) within ${category}. Sessions combine clear concept breakdowns, live walkthroughs, and practical exercises tailored to your pace. Ideal for learners seeking real feedback and collaborative practice.`
        : `I am actively looking to learn ${title} (${proficiency} target) in ${category} through regular peer-exchange sessions. I bring enthusiasm, consistent weekly availability, and complementary skills to swap in return.`
  );
}

async function answerLearningQuestion({ question, context = '' }) {
  const prompt = context
    ? `Context: ${context}\n\nStudent Question: ${question}`
    : `Student Question: ${question}`;

  return generateTextWithFallback(
    prompt,
    'You are SkillSwap AI Tutor. Provide accurate, structured, beginner-friendly explanations with practical examples.',
    () =>
      [
        `### SkillSwap AI Tutor Response`,
        `**Question:** ${question}`,
        '',
        `**Structured Explanation:**`,
        `1. **Core Concept:** Start by breaking "${question}" into its fundamental inputs, rules, and expected outputs.`,
        `2. **Practical Approach:** Build a minimal working example first, verify each step, and then iterate on edge cases.`,
        `3. **Peer Exchange Tip:** Bring this exact question to a 30-minute SkillSwap session and walk through one concrete example together.`,
        '',
        `*Tip: Add a \`GEMINI_API_KEY\` or \`OPENAI_API_KEY\` in backend \`.env\` to enable live LLM synthesis.*`,
      ].join('\n')
  );
}

async function recommendPartnersWithAI({ user, matches = [] }) {
  const top = matches.slice(0, 5);
  const summary = top
    .map(
      (m, i) =>
        `${i + 1}. ${m.partner.fullName} (Score: ${m.compatibilityScore}%, Mutual: ${m.isMutualMatch}) - ${m.explanations.join(' ')}`
    )
    .join('\n');

  const prompt = `User ${user.fullName} wants to optimize their peer matches. Based on these real computed matches:\n${summary || 'No matches yet.'}\nProvide personalized outreach advice and how to structure the first exchange session with the top partner.`;

  return generateTextWithFallback(
    prompt,
    'You are a SkillSwap peer-matching strategist.',
    () => {
      if (!top.length) {
        return 'Add at least one teaching skill and one learning interest to your profile so our matching engine can pair you with compatible peers.';
      }
      const best = top[0];
      return [
        `### AI Partner Strategy for ${user.fullName}`,
        `**Top Recommended Partner:** ${best.partner.fullName} (**${best.compatibilityScore}% compatibility**)`,
        `- **Why this pairing works:** ${best.explanations.join(' ')}`,
        `- **Suggested First Message:** "Hi ${best.partner.fullName.split(' ')[0]}, I noticed we have a ${best.compatibilityScore}% skill match! Would you like to swap two 45-minute sessions this week?"`,
        `- **Recommended Format:** 25 min teaching + 25 min learning + 10 min shared goal setting.`,
      ].join('\n');
    }
  );
}

module.exports = {
  generateTextWithFallback,
  recommendSkills,
  generateLearningPath,
  generateLearningObjectives,
  summarizeResource,
  generateSkillDescription,
  answerLearningQuestion,
  recommendPartnersWithAI,
};
