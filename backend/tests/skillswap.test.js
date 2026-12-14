const fs = require('fs');
const path = require('path');
const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../src/app');
const User = require('../src/models/User');
const { validateExternalUrl } = require('../src/utils/ssrfGuard');
const ragService = require('../src/services/ragService');

let mongoServer;

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  const cachedBinary = path.resolve(__dirname, '../../mongodb-binaries/mongod-x64-win32-7.0.24.exe');
  const opts = fs.existsSync(cachedBinary) ? { binary: { systemBinary: cachedBinary } } : {};
  mongoServer = await MongoMemoryServer.create(opts);
  await mongoose.connect(mongoServer.getUri());
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) await mongoServer.stop();
});

describe('SkillSwap End-to-End API & Security Suite', () => {
  let srinidhiAgent;
  let arunAgent;
  let adminAgent;
  let srinidhiId;
  let arunId;
  let createdSkillId;
  let exchangeId;
  let sessionId;

  test('1. Health endpoint & API Gateway headers', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.headers['x-request-id']).toBeDefined();
    expect(res.headers['x-api-gateway']).toBe('SkillSwap-Gateway/1.0');
  });

  test('2. SSRF protection blocks private/localhost/non-allowlisted URLs', () => {
    expect(() => validateExternalUrl('http://127.0.0.1:8080/admin')).toThrow();
    expect(() => validateExternalUrl('http://169.254.169.254/latest/meta-data')).toThrow();
    expect(() => validateExternalUrl('file:///etc/passwd')).toThrow();
    expect(() => validateExternalUrl('https://evil.example.org/payload')).toThrow();
    expect(validateExternalUrl('https://meet.google.com/abc-defg-hij')).toBe(
      'https://meet.google.com/abc-defg-hij'
    );
  });

  test('3. User registration, HttpOnly JWT cookie, and protected /me', async () => {
    srinidhiAgent = request.agent(app);
    const regRes = await srinidhiAgent.post('/api/v1/auth/register').send({
      fullName: 'Srinidhi R',
      email: 'srinidhi.test@skillswap.edu',
      password: 'Password@123',
      college: 'SECE',
      location: 'Coimbatore',
      skillsToTeach: [{ name: 'Python', category: 'Programming & Tech', proficiency: 'Expert' }],
      skillsToLearn: [{ name: 'UI/UX Design', category: 'UI/UX & Design', targetLevel: 'Intermediate' }],
    });

    expect(regRes.status).toBe(201);
    expect(regRes.body.data.user.email).toBe('srinidhi.test@skillswap.edu');
    expect(regRes.headers['set-cookie'].join(';')).toMatch(/HttpOnly/i);
    srinidhiId = regRes.body.data.user._id;

    const meRes = await srinidhiAgent.get('/api/v1/auth/me');
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user._id).toBe(srinidhiId);

    // Unauthenticated access should be blocked
    const unauth = await request(app).get('/api/v1/auth/me');
    expect(unauth.status).toBe(401);
  });

  test('4. NoSQL operator injection is neutralized during login', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: { $ne: null }, password: { $gt: '' } });
    expect(res.status).toBe(400);
  });

  test('5. Forgot password & reset password flow', async () => {
    const forgotRes = await request(app)
      .post('/api/v1/auth/forgot-password')
      .send({ email: 'srinidhi.test@skillswap.edu' });

    expect(forgotRes.status).toBe(200);
    const token = forgotRes.body.data.devResetToken;
    expect(token).toBeDefined();

    const resetRes = await request(app)
      .post('/api/v1/auth/reset-password')
      .send({ token, newPassword: 'NewPassword@123' });
    expect(resetRes.status).toBe(200);

    const loginRes = await srinidhiAgent
      .post('/api/v1/auth/login')
      .send({ email: 'srinidhi.test@skillswap.edu', password: 'NewPassword@123' });
    expect(loginRes.status).toBe(200);
  });

  test('6. Register Arun & verify Intelligent Mutual Skill Matching algorithm', async () => {
    arunAgent = request.agent(app);
    const regArun = await arunAgent.post('/api/v1/auth/register').send({
      fullName: 'Arun K',
      email: 'arun.test@skillswap.edu',
      password: 'Password@123',
      college: 'SECE',
      location: 'Coimbatore',
      skillsToTeach: [{ name: 'UI/UX Design', category: 'UI/UX & Design', proficiency: 'Expert' }],
      skillsToLearn: [{ name: 'Python', category: 'Programming & Tech', targetLevel: 'Intermediate' }],
    });
    expect(regArun.status).toBe(201);
    arunId = regArun.body.data.user._id;

    const matchRes = await srinidhiAgent.get('/api/v1/matches');
    expect(matchRes.status).toBe(200);
    expect(matchRes.body.data.matches.length).toBeGreaterThan(0);

    const topMatch = matchRes.body.data.matches[0];
    expect(topMatch.partner._id).toBe(arunId);
    expect(topMatch.isMutualMatch).toBe(true);
    expect(topMatch.compatibilityScore).toBeGreaterThanOrEqual(55);
    expect(topMatch.explanations.some((e) => e.includes('Mutual Skill Match'))).toBe(true);
  });

  test('7. Skill CRUD, search, and category filtering', async () => {
    const createRes = await srinidhiAgent.post('/api/v1/skills').send({
      title: 'Python FastAPI Mastery',
      category: 'Programming & Tech',
      type: 'teach',
      proficiency: 'Expert',
      description: 'Learn asynchronous Python web APIs with validation and testing.',
      tags: ['python', 'fastapi'],
      mode: 'online',
    });

    expect(createRes.status).toBe(201);
    createdSkillId = createRes.body.data.skill._id;

    const listRes = await request(app).get('/api/v1/skills?q=FastAPI');
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.skills.some((s) => s._id === createdSkillId)).toBe(true);
  });

  test('8. Exchange Request -> Accept -> Session Booking -> Conflict Validation -> Review', async () => {
    // Srinidhi sends request to Arun
    const reqRes = await srinidhiAgent.post('/api/v1/exchanges/requests').send({
      recipientId: arunId,
      offeredSkill: 'Python',
      requestedSkill: 'UI/UX Design',
      message: 'Let us exchange Python and UI/UX!',
    });
    expect(reqRes.status).toBe(201);
    const requestId = reqRes.body.data.request._id;

    // Arun accepts
    const acceptRes = await arunAgent
      .patch(`/api/v1/exchanges/requests/${requestId}/respond`)
      .send({ action: 'accept' });
    expect(acceptRes.status).toBe(200);
    exchangeId = acceptRes.body.data.exchange._id;

    // Book a session
    const futureDate = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    const bookRes = await srinidhiAgent.post('/api/v1/sessions').send({
      exchangeId,
      title: 'Python Kickoff',
      skillTopic: 'Python',
      scheduledAt: futureDate,
      durationMinutes: 60,
      mode: 'online',
      meetingLinkOrLocation: 'https://meet.google.com/abc-defg-hij',
    });
    expect(bookRes.status).toBe(201);
    sessionId = bookRes.body.data.session._id;

    // Overlapping booking conflict must return 409
    const conflictRes = await arunAgent.post('/api/v1/sessions').send({
      exchangeId,
      title: 'Conflicting Session',
      skillTopic: 'UI/UX Design',
      scheduledAt: futureDate,
      durationMinutes: 45,
      mode: 'online',
    });
    expect(conflictRes.status).toBe(409);
    expect(conflictRes.body.code).toBe('BOOKING_CONFLICT');

    // Review before completion must fail (400)
    const earlyReview = await arunAgent.post('/api/v1/reviews').send({
      sessionId,
      rating: 5,
      comment: 'Too early!',
    });
    expect(earlyReview.status).toBe(400);

    // Complete session, then review succeeds, duplicate review blocked (409)
    await srinidhiAgent.patch(`/api/v1/sessions/${sessionId}/status`).send({ status: 'completed' });
    const reviewRes = await arunAgent.post('/api/v1/reviews').send({
      sessionId,
      rating: 5,
      comment: 'Great structured Python mentoring session!',
    });
    expect(reviewRes.status).toBe(201);

    const dupReview = await arunAgent.post('/api/v1/reviews').send({
      sessionId,
      rating: 4,
      comment: 'Duplicate attempt',
    });
    expect(dupReview.status).toBe(409);
  });

  test('9. Real-time Chat & AI Learning Assistant proxy', async () => {
    const convosRes = await srinidhiAgent.get('/api/v1/chat/conversations');
    expect(convosRes.status).toBe(200);
    expect(convosRes.body.data.conversations.length).toBeGreaterThan(0);

    const convoId = convosRes.body.data.conversations[0]._id;
    const msgRes = await srinidhiAgent
      .post(`/api/v1/chat/conversations/${convoId}/messages`)
      .send({ content: 'Hello Arun, ready for our session?' });
    expect(msgRes.status).toBe(201);

    const aiPath = await srinidhiAgent
      .post('/api/v1/ai/learning-path')
      .send({ skill: 'UI/UX Design', level: 'Beginner', weeks: 4 });
    expect(aiPath.status).toBe(200);
    expect(aiPath.body.data.learningPath).toContain('UI/UX Design');
  });

  test('10. RAG Document Chunking & Tenant Isolation', async () => {
    const chunks = ragService.chunkText('A'.repeat(1500), 500, 100);
    expect(chunks.length).toBeGreaterThan(2);

    const nsA = ragService.getTenantNamespace(srinidhiId);
    const nsB = ragService.getTenantNamespace(arunId);
    expect(nsA).not.toBe(nsB);

    const askEmpty = await arunAgent
      .post('/api/v1/rag/ask')
      .send({ question: 'What is inside private doc?' });
    expect(askEmpty.status).toBe(200);
    expect(askEmpty.body.data.sources.length).toBe(0);
  });

  test('11. Admin RBAC Enforcement & Analytics', async () => {
    // Member cannot access admin routes
    const memberAdminRes = await srinidhiAgent.get('/api/v1/admin/overview');
    expect(memberAdminRes.status).toBe(403);

    // Promote/create admin user and log in
    const adminHash = await User.hashPassword('AdminPass@123');
    await User.create({
      fullName: 'Admin User',
      email: 'admin.test@skillswap.edu',
      passwordHash: adminHash,
      role: 'admin',
    });

    adminAgent = request.agent(app);
    await adminAgent.post('/api/v1/auth/login').send({
      email: 'admin.test@skillswap.edu',
      password: 'AdminPass@123',
    });

    const adminOverview = await adminAgent.get('/api/v1/admin/overview');
    expect(adminOverview.status).toBe(200);
    expect(adminOverview.body.data.stats.totalUsers).toBeGreaterThanOrEqual(3);

    const analyticsRes = await srinidhiAgent.get('/api/v1/analytics/dashboard');
    expect(analyticsRes.status).toBe(200);
    expect(analyticsRes.body.data.platform.totalUsers).toBeGreaterThanOrEqual(3);
  });
});
