const User = require('../models/User');
const Skill = require('../models/Skill');
const cache = require('../config/redis');

function normalizeToken(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[^a-z0-9+#/\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function skillsMatch(skillA, skillB) {
  const a = normalizeToken(skillA);
  const b = normalizeToken(skillB);
  if (!a || !b) return false;
  if (a === b || a.includes(b) || b.includes(a)) return true;

  const wordsA = a.split(' ').filter((w) => w.length > 2);
  const wordsB = b.split(' ').filter((w) => w.length > 2);
  return wordsA.some((w) => wordsB.includes(w));
}

function collectUserSkills(user, userSkillDocs = []) {
  const teachSet = new Map();
  const learnSet = new Map();

  for (const s of user.skillsToTeach || []) {
    if (s?.name) teachSet.set(normalizeToken(s.name), { name: s.name, category: s.category, level: s.proficiency });
  }
  for (const s of user.skillsToLearn || []) {
    if (s?.name) learnSet.set(normalizeToken(s.name), { name: s.name, category: s.category, level: s.targetLevel });
  }
  for (const doc of userSkillDocs) {
    if (doc.type === 'teach') {
      teachSet.set(normalizeToken(doc.title), { name: doc.title, category: doc.category, level: doc.proficiency });
    } else if (doc.type === 'learn') {
      learnSet.set(normalizeToken(doc.title), { name: doc.title, category: doc.category, level: doc.proficiency });
    }
  }

  return {
    teach: Array.from(teachSet.values()),
    learn: Array.from(learnSet.values()),
  };
}

function computeCompatibility(currentUser, currentSkills, candidate, candidateSkills) {
  const explanations = [];
  let score = 0;

  // 1. Mutual skill exchange: I teach what they want, they teach what I want
  const iCanTeachThem = [];
  for (const myTeach of currentSkills.teach) {
    if (candidateSkills.learn.some((cl) => skillsMatch(myTeach.name, cl.name))) {
      iCanTeachThem.push(myTeach.name);
    }
  }

  const theyCanTeachMe = [];
  for (const theirTeach of candidateSkills.teach) {
    if (currentSkills.learn.some((ml) => skillsMatch(theirTeach.name, ml.name))) {
      theyCanTeachMe.push(theirTeach.name);
    }
  }

  const isMutual = iCanTeachThem.length > 0 && theyCanTeachMe.length > 0;
  if (isMutual) {
    const pairCount = Math.min(iCanTeachThem.length, theyCanTeachMe.length);
    const mutualScore = Math.min(50, 36 + pairCount * 7);
    score += mutualScore;
    explanations.push(
      `Mutual Skill Match: You can teach ${iCanTeachThem.slice(0, 2).join(', ')} while ${candidate.fullName.split(' ')[0]} teaches ${theyCanTeachMe.slice(0, 2).join(', ')}.`
    );
  } else {
    if (theyCanTeachMe.length > 0) {
      score += Math.min(26, 16 + theyCanTeachMe.length * 5);
      explanations.push(
        `${candidate.fullName.split(' ')[0]} teaches ${theyCanTeachMe.slice(0, 2).join(', ')} which matches your learning goals.`
      );
    }
    if (iCanTeachThem.length > 0) {
      score += Math.min(20, 12 + iCanTeachThem.length * 4);
      explanations.push(
        `${candidate.fullName.split(' ')[0]} wants to learn ${iCanTeachThem.slice(0, 2).join(', ')} from your teaching skills.`
      );
    }
  }

  // 2. Category affinity if no direct name overlap or to boost relevant peers
  const myLearnCats = new Set(currentSkills.learn.map((s) => s.category));
  const theirTeachCats = new Set(candidateSkills.teach.map((s) => s.category));
  const sharedCategories = [...myLearnCats].filter((c) => theirTeachCats.has(c));
  if (sharedCategories.length > 0) {
    score += Math.min(12, sharedCategories.length * 6);
    if (!isMutual && theyCanTeachMe.length === 0) {
      explanations.push(`Shares domain focus in ${sharedCategories.slice(0, 2).join(', ')}.`);
    }
  }

  // 3. Availability & Mode alignment (max 15 pts)
  const myDays = new Set(currentUser.availability?.days || []);
  const theirDays = candidate.availability?.days || [];
  const commonDays = theirDays.filter((d) => myDays.has(d));
  if (commonDays.length > 0) {
    score += Math.min(10, 4 + commonDays.length * 2);
    explanations.push(`Overlapping availability on ${commonDays.slice(0, 3).join(', ')}.`);
  }

  const myMode = currentUser.availability?.mode || 'both';
  const theirMode = candidate.availability?.mode || 'both';
  if (myMode === 'both' || theirMode === 'both' || myMode === theirMode) {
    score += 5;
  }

  // 4. Location / College affinity (max 10 pts)
  if (
    currentUser.college &&
    candidate.college &&
    normalizeToken(currentUser.college) === normalizeToken(candidate.college)
  ) {
    score += 6;
    explanations.push(`Same campus/institution (${candidate.college}).`);
  }
  if (
    currentUser.location &&
    candidate.location &&
    normalizeToken(currentUser.location) === normalizeToken(candidate.location)
  ) {
    score += 4;
    explanations.push(`Located in ${candidate.location}.`);
  }

  // 5. Reputation & completed exchanges (max 13 pts)
  if (candidate.averageRating > 0) {
    score += Math.round((candidate.averageRating / 5) * 8);
    explanations.push(`Rated ${candidate.averageRating.toFixed(1)}/5 (${candidate.reviewCount} reviews).`);
  }
  if (candidate.completedExchangesCount > 0) {
    score += Math.min(5, candidate.completedExchangesCount * 2);
  }

  const finalScore = Math.max(0, Math.min(99, Math.round(score)));

  return {
    compatibilityScore: finalScore,
    isMutualMatch: isMutual,
    iCanTeachThem,
    theyCanTeachMe,
    commonDays,
    explanations: explanations.length
      ? explanations
      : ['Active community peer with complementary learning profile.'],
  };
}

async function findMatchesForUser(userId, { limit = 20, mutualOnly = false } = {}) {
  const cacheKey = `matches:${userId}:${mutualOnly}:${limit}`;
  const cached = await cache.get(cacheKey);
  if (cached) return cached;

  const currentUser = await User.findById(userId).lean();
  if (!currentUser) return [];

  const [candidates, allSkills] = await Promise.all([
    User.find({
      _id: { $ne: userId },
      isActive: true,
      isBanned: false,
      role: { $in: ['member', 'admin'] },
    })
      .select('-passwordHash -resetPasswordToken -resetPasswordExpires')
      .lean(),
    Skill.find({ isApproved: true }).lean(),
  ]);

  const skillsByOwner = new Map();
  for (const s of allSkills) {
    const key = String(s.owner);
    if (!skillsByOwner.has(key)) skillsByOwner.set(key, []);
    skillsByOwner.get(key).push(s);
  }

  const currentSkills = collectUserSkills(currentUser, skillsByOwner.get(String(userId)) || []);

  const results = [];
  for (const candidate of candidates) {
    const candidateSkills = collectUserSkills(candidate, skillsByOwner.get(String(candidate._id)) || []);
    const analysis = computeCompatibility(currentUser, currentSkills, candidate, candidateSkills);

    if (mutualOnly && !analysis.isMutualMatch) continue;
    if (analysis.compatibilityScore <= 0) continue;

    results.push({
      partner: {
        _id: candidate._id,
        fullName: candidate.fullName,
        email: candidate.email,
        avatar: candidate.avatar,
        bio: candidate.bio,
        college: candidate.college,
        location: candidate.location,
        experienceLevel: candidate.experienceLevel,
        availability: candidate.availability,
        averageRating: candidate.averageRating,
        reviewCount: candidate.reviewCount,
        completedExchangesCount: candidate.completedExchangesCount,
        skillsToTeach: candidateSkills.teach,
        skillsToLearn: candidateSkills.learn,
      },
      ...analysis,
    });
  }

  results.sort((a, b) => {
    if (a.isMutualMatch !== b.isMutualMatch) return a.isMutualMatch ? -1 : 1;
    return b.compatibilityScore - a.compatibilityScore;
  });

  const sliced = results.slice(0, limit);
  await cache.set(cacheKey, sliced, 60);
  return sliced;
}

module.exports = {
  findMatchesForUser,
  computeCompatibility,
  skillsMatch,
  collectUserSkills,
};
