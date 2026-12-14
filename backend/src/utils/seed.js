const User = require('../models/User');
const Skill = require('../models/Skill');
const ExchangeRequest = require('../models/ExchangeRequest');
const SkillExchange = require('../models/SkillExchange');
const LearningSession = require('../models/LearningSession');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const Notification = require('../models/Notification');
const Review = require('../models/Review');
const LearningResource = require('../models/LearningResource');
const Activity = require('../models/Activity');
const Report = require('../models/Report');
const logger = require('../config/logger');
const { connectDB, disconnectDB } = require('../config/db');

async function seedData() {
  logger.info('Seeding SkillSwap ecosystem database...');

  const memberPass = await User.hashPassword('SkillSwap@2026');
  const adminPass = await User.hashPassword('Admin@2026');

  const users = await User.insertMany([
    {
      fullName: 'Srinidhi R',
      email: 'srinidhi@skillswap.edu',
      passwordHash: memberPass,
      role: 'member',
      bio: 'Computer Science undergraduate passionate about Python, backend APIs, and crafting intuitive product experiences.',
      college: 'Sri Eshwar College of Engineering',
      location: 'Coimbatore, IN',
      experienceLevel: 'Advanced',
      availability: {
        days: ['Monday', 'Wednesday', 'Saturday'],
        timeSlot: 'Evening (6 PM - 9 PM)',
        timezone: 'Asia/Kolkata',
        mode: 'both',
      },
      learningGoals: 'Master UI/UX Design systems in Figma and design accessible SaaS dashboards.',
      skillsToTeach: [
        { name: 'Python', category: 'Programming & Tech', proficiency: 'Expert' },
        { name: 'Node.js & Express', category: 'Web & Mobile Dev', proficiency: 'Advanced' },
      ],
      skillsToLearn: [
        { name: 'UI/UX Design', category: 'UI/UX & Design', targetLevel: 'Intermediate' },
        { name: 'Figma Prototyping', category: 'UI/UX & Design', targetLevel: 'Intermediate' },
      ],
      averageRating: 4.9,
      reviewCount: 4,
      completedExchangesCount: 3,
    },
    {
      fullName: 'Arun Kumar',
      email: 'arun@skillswap.edu',
      passwordHash: memberPass,
      role: 'member',
      bio: 'Product Designer & design-system enthusiast looking to automate design workflows with Python & AI.',
      college: 'Sri Eshwar College of Engineering',
      location: 'Coimbatore, IN',
      experienceLevel: 'Advanced',
      availability: {
        days: ['Monday', 'Wednesday', 'Sunday'],
        timeSlot: 'Evening (6 PM - 9 PM)',
        timezone: 'Asia/Kolkata',
        mode: 'both',
      },
      learningGoals: 'Build Python automation scripts and full-stack AI tools.',
      skillsToTeach: [
        { name: 'UI/UX Design', category: 'UI/UX & Design', proficiency: 'Expert' },
        { name: 'Figma Prototyping', category: 'UI/UX & Design', proficiency: 'Expert' },
      ],
      skillsToLearn: [
        { name: 'Python', category: 'Programming & Tech', targetLevel: 'Intermediate' },
        { name: 'Data Science', category: 'Data Science & AI', targetLevel: 'Beginner' },
      ],
      averageRating: 4.8,
      reviewCount: 3,
      completedExchangesCount: 2,
    },
    {
      fullName: 'Priya Dharshini',
      email: 'priya@skillswap.edu',
      passwordHash: memberPass,
      role: 'member',
      bio: 'AI/ML Researcher exploring RAG pipelines, vector databases, and React frontend development.',
      college: 'PSG College of Technology',
      location: 'Coimbatore, IN',
      experienceLevel: 'Expert',
      availability: {
        days: ['Tuesday', 'Thursday', 'Saturday'],
        timeSlot: 'Evening (7 PM - 9 PM)',
        mode: 'online',
      },
      learningGoals: 'Build modern React + Tailwind interfaces for ML demos.',
      skillsToTeach: [
        { name: 'Machine Learning & RAG', category: 'Data Science & AI', proficiency: 'Expert' },
        { name: 'Python', category: 'Programming & Tech', proficiency: 'Advanced' },
      ],
      skillsToLearn: [
        { name: 'React.js', category: 'Web & Mobile Dev', targetLevel: 'Advanced' },
        { name: 'Docker & DevOps', category: 'Programming & Tech', targetLevel: 'Intermediate' },
      ],
      averageRating: 4.9,
      reviewCount: 5,
      completedExchangesCount: 4,
    },
    {
      fullName: 'Karthik V',
      email: 'karthik@skillswap.edu',
      passwordHash: memberPass,
      role: 'member',
      bio: 'MERN Stack builder & cloud security learner focusing on Docker, CI/CD, and scalable APIs.',
      college: 'Anna University',
      location: 'Chennai, IN',
      experienceLevel: 'Advanced',
      availability: {
        days: ['Monday', 'Friday', 'Saturday'],
        timeSlot: 'Weekend Morning / Evening',
        mode: 'online',
      },
      learningGoals: 'Learn Applied AI & Pinecone RAG architectures.',
      skillsToTeach: [
        { name: 'React.js', category: 'Web & Mobile Dev', proficiency: 'Expert' },
        { name: 'Docker & DevOps', category: 'Programming & Tech', proficiency: 'Advanced' },
      ],
      skillsToLearn: [
        { name: 'Machine Learning & RAG', category: 'Data Science & AI', targetLevel: 'Intermediate' },
        { name: 'Technical Speaking', category: 'Career & Soft Skills', targetLevel: 'Intermediate' },
      ],
      averageRating: 4.7,
      reviewCount: 2,
      completedExchangesCount: 2,
    },
    {
      fullName: 'Meera Nair',
      email: 'meera@skillswap.edu',
      passwordHash: memberPass,
      role: 'member',
      bio: 'Bilingual communicator & digital growth strategist helping engineers present their ideas clearly.',
      college: 'NIT Trichy',
      location: 'Trichy, IN',
      experienceLevel: 'Intermediate',
      availability: {
        days: ['Wednesday', 'Saturday', 'Sunday'],
        timeSlot: 'Afternoon (3 PM - 6 PM)',
        mode: 'online',
      },
      learningGoals: 'Learn Node.js backend basics and SQL/NoSQL data modeling.',
      skillsToTeach: [
        { name: 'Technical Speaking', category: 'Career & Soft Skills', proficiency: 'Expert' },
        { name: 'Product Marketing', category: 'Business & Marketing', proficiency: 'Advanced' },
      ],
      skillsToLearn: [
        { name: 'Node.js & Express', category: 'Web & Mobile Dev', targetLevel: 'Beginner' },
      ],
      averageRating: 4.85,
      reviewCount: 3,
      completedExchangesCount: 2,
    },
    {
      fullName: 'SkillSwap Admin',
      email: 'admin@skillswap.edu',
      passwordHash: adminPass,
      role: 'admin',
      bio: 'Platform Administrator & Trust/Safety Moderator.',
      college: 'SkillSwap HQ',
      location: 'Coimbatore, IN',
      experienceLevel: 'Expert',
      skillsToTeach: [{ name: 'Platform Security', category: 'Programming & Tech', proficiency: 'Expert' }],
      skillsToLearn: [],
    },
  ]);

  const [srinidhi, arun, priya, karthik, meera, admin] = users;

  await Skill.insertMany([
    {
      owner: srinidhi._id,
      title: 'Python Programming & Automation',
      category: 'Programming & Tech',
      type: 'teach',
      proficiency: 'Expert',
      description: 'Hands-on Python mentoring covering data structures, scripting, FastAPI/Flask, and clean problem-solving.',
      tags: ['python', 'automation', 'backend'],
      location: 'Coimbatore, IN',
      mode: 'both',
      views: 142,
    },
    {
      owner: srinidhi._id,
      title: 'Node.js & Secure REST APIs',
      category: 'Web & Mobile Dev',
      type: 'teach',
      proficiency: 'Advanced',
      description: 'Build production Express + MongoDB APIs with Zod validation, JWT HttpOnly auth, and rate limiting.',
      tags: ['nodejs', 'express', 'mongodb'],
      location: 'Coimbatore, IN',
      mode: 'online',
      views: 98,
    },
    {
      owner: arun._id,
      title: 'UI/UX Design & Design Systems',
      category: 'UI/UX & Design',
      type: 'teach',
      proficiency: 'Expert',
      description: 'Learn user research, wireframing, typography, color hierarchy, and interactive Figma components.',
      tags: ['ui/ux', 'figma', 'design-systems'],
      location: 'Coimbatore, IN',
      mode: 'both',
      views: 185,
    },
    {
      owner: arun._id,
      title: 'Python for Designers',
      category: 'Programming & Tech',
      type: 'learn',
      proficiency: 'Beginner',
      description: 'Looking to learn Python fundamentals to build automation scripts and AI prototypes.',
      tags: ['python', 'beginner'],
      location: 'Coimbatore, IN',
      mode: 'both',
      views: 44,
    },
    {
      owner: priya._id,
      title: 'Applied Generative AI & Pinecone RAG',
      category: 'Data Science & AI',
      type: 'teach',
      proficiency: 'Expert',
      description: 'End-to-end document chunking, vector embeddings, Pinecone tenant isolation, and LLM grounding.',
      tags: ['ai', 'rag', 'pinecone', 'llm'],
      location: 'Coimbatore, IN',
      mode: 'online',
      views: 210,
    },
    {
      owner: karthik._id,
      title: 'React.js, Tailwind & Shadcn UI',
      category: 'Web & Mobile Dev',
      type: 'teach',
      proficiency: 'Expert',
      description: 'Modern React architecture, React Hook Form + Zod, accessible components, and responsive SaaS layouts.',
      tags: ['react', 'tailwind', 'frontend'],
      location: 'Chennai, IN',
      mode: 'online',
      views: 164,
    },
    {
      owner: karthik._id,
      title: 'Docker Multi-Stage & CI/CD Security',
      category: 'Programming & Tech',
      type: 'teach',
      proficiency: 'Advanced',
      description: 'Containerize MERN apps securely with non-root users, Docker Compose, GitHub Actions, and vulnerability audits.',
      tags: ['docker', 'devops', 'security'],
      location: 'Chennai, IN',
      mode: 'online',
      views: 89,
    },
    {
      owner: meera._id,
      title: 'Technical Storytelling & Pitch Mastery',
      category: 'Career & Soft Skills',
      type: 'teach',
      proficiency: 'Expert',
      description: 'Ace hackathon demos, technical interviews, and product presentations with clarity and confidence.',
      tags: ['speaking', 'interviews', 'career'],
      location: 'Trichy, IN',
      mode: 'online',
      views: 112,
    },
  ]);

  // Accepted exchange between Srinidhi and Arun + Completed session for review testing
  const acceptedReq = await ExchangeRequest.create({
    sender: srinidhi._id,
    recipient: arun._id,
    offeredSkill: 'Python',
    requestedSkill: 'UI/UX Design',
    message: 'Hi Arun! I can teach you Python automation and would love to learn UI/UX Design in Figma.',
    status: 'accepted',
    respondedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
  });

  const exchange1 = await SkillExchange.create({
    participants: [srinidhi._id, arun._id],
    initiator: srinidhi._id,
    partner: arun._id,
    request: acceptedReq._id,
    initiatorTeaches: 'Python',
    partnerTeaches: 'UI/UX Design',
    status: 'active',
    startedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
  });
  acceptedReq.exchange = exchange1._id;
  await acceptedReq.save();

  // Pending request from Priya to Karthik
  await ExchangeRequest.create({
    sender: priya._id,
    recipient: karthik._id,
    offeredSkill: 'Machine Learning & RAG',
    requestedSkill: 'React.js',
    message: 'Hey Karthik, noticed our 90%+ match! Want to swap RAG engineering for React UI tips?',
    status: 'pending',
  });

  // Completed & upcoming sessions between Srinidhi & Arun
  const completedSession = await LearningSession.create({
    exchange: exchange1._id,
    organizer: srinidhi._id,
    participant: arun._id,
    title: 'Python Basics & Figma Auto-Layout Kickoff',
    skillTopic: 'Python & UI/UX Foundations',
    scheduledAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
    durationMinutes: 60,
    mode: 'online',
    meetingLinkOrLocation: 'https://meet.google.com/skillswap-demo',
    notes: 'Covered Python dictionaries/functions (30m) and Figma component tokens (30m).',
    status: 'completed',
  });

  await LearningSession.create({
    exchange: exchange1._id,
    organizer: arun._id,
    participant: srinidhi._id,
    title: 'Interactive Prototyping & Python API Calls',
    skillTopic: 'UI/UX Prototyping',
    scheduledAt: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
    durationMinutes: 60,
    mode: 'online',
    meetingLinkOrLocation: 'https://meet.google.com/skillswap-next',
    notes: 'Next session: prototyping dashboard cards & Python requests script.',
    status: 'scheduled',
  });

  await Review.create({
    session: completedSession._id,
    exchange: exchange1._id,
    reviewer: arun._id,
    reviewee: srinidhi._id,
    rating: 5,
    comment: 'Srinidhi explained Python concepts with crystal-clear real examples. Awesome peer mentor!',
    skillPracticed: 'Python',
  });

  const convoKey = [String(srinidhi._id), String(arun._id)].sort().join('_');
  const convo = await Conversation.create({
    participants: [srinidhi._id, arun._id],
    participantKey: convoKey,
    exchange: exchange1._id,
    lastMessageText: 'Looking forward to our UI/UX prototyping session this week!',
    lastMessageAt: new Date(),
    unreadCounts: { [String(srinidhi._id)]: 0, [String(arun._id)]: 0 },
  });

  const msg1 = await Message.create({
    conversation: convo._id,
    sender: srinidhi._id,
    recipient: arun._id,
    content: 'Hi Arun! Excited to start our Python ↔ UI/UX exchange.',
    readBy: [srinidhi._id, arun._id],
  });
  const msg2 = await Message.create({
    conversation: convo._id,
    sender: arun._id,
    recipient: srinidhi._id,
    content: 'Looking forward to our UI/UX prototyping session this week!',
    readBy: [arun._id, srinidhi._id],
  });
  convo.lastMessage = msg2._id;
  await convo.save();

  await Notification.insertMany([
    {
      recipient: srinidhi._id,
      sender: arun._id,
      type: 'new_review',
      title: 'New 5-Star Review Received',
      message: 'Arun Kumar rated your Python & UI/UX Foundations session 5/5 stars.',
      link: '/profile',
      isRead: false,
    },
    {
      recipient: srinidhi._id,
      sender: arun._id,
      type: 'session_scheduled',
      title: 'Upcoming Session Reminder',
      message: 'Interactive Prototyping & Python API Calls is coming up in 2 days.',
      link: '/sessions',
      isRead: false,
    },
  ]);

  await LearningResource.create({
    uploader: srinidhi._id,
    title: 'Python & REST APIs Quick Reference Guide',
    description: 'Concise study notes covering Pythonic patterns, virtual environments, and FastAPI/Flask endpoints.',
    skillCategory: 'Programming & Tech',
    skillName: 'Python',
    fileUrl: 'https://res.cloudinary.com/demo/raw/upload/skillswap-python-guide.pdf',
    fileName: 'python-quick-reference.pdf',
    mimeType: 'application/pdf',
    fileSize: 245760,
    resourceType: 'pdf',
    visibility: 'public',
    extractedText:
      'Python Quick Reference: Use list comprehensions for concise transformations. Virtual environments isolate dependencies per project using python -m venv .venv. REST APIs should validate payloads with schemas, enforce HTTP status codes (200, 201, 400, 401, 403, 404), and never expose secrets in source code.',
    chunkCount: 1,
    indexedInRag: true,
    ragNamespace: `tenant-${srinidhi._id}`,
  });

  await Report.create({
    reporter: meera._id,
    targetType: 'skill',
    targetId: 'sample-flagged-listing',
    reason: 'Incomplete description',
    details: 'Demo moderation ticket for Admin Dashboard review.',
    status: 'open',
  });

  await Activity.insertMany([
    {
      user: srinidhi._id,
      actorRole: 'member',
      action: 'EXCHANGE_STARTED',
      entityType: 'skill_exchange',
      entityId: String(exchange1._id),
      description: 'Mutual exchange started between Srinidhi R and Arun Kumar',
    },
    {
      user: admin._id,
      actorRole: 'admin',
      action: 'SYSTEM_SEEDED',
      entityType: 'system',
      description: 'SkillSwap ecosystem demo dataset initialized',
    },
  ]);

  logger.info('SkillSwap seed completed successfully.');
}

async function seedIfEmpty() {
  const count = await User.countDocuments();
  if (count === 0) {
    await seedData();
  }
}

if (require.main === module) {
  (async () => {
    await connectDB();
    await User.deleteMany({});
    await Skill.deleteMany({});
    await ExchangeRequest.deleteMany({});
    await SkillExchange.deleteMany({});
    await LearningSession.deleteMany({});
    await Conversation.deleteMany({});
    await Message.deleteMany({});
    await Notification.deleteMany({});
    await Review.deleteMany({});
    await LearningResource.deleteMany({});
    await Activity.deleteMany({});
    await Report.deleteMany({});
    await seedData();
    await disconnectDB();
    process.exit(0);
  })();
}

module.exports = { seedData, seedIfEmpty };
