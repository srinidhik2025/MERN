const { z } = require('zod');

const registerSchema = z.object({
  fullName: z.string().min(2).max(100),
  email: z.string().email(),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
  college: z.string().max(150).optional().default(''),
  location: z.string().max(120).optional().default(''),
  bio: z.string().max(1000).optional().default(''),
  experienceLevel: z.enum(['Beginner', 'Intermediate', 'Advanced', 'Expert']).optional(),
  skillsToTeach: z
    .array(
      z.object({
        name: z.string().min(1),
        category: z.string().optional(),
        proficiency: z.enum(['Beginner', 'Intermediate', 'Advanced', 'Expert']).optional(),
      })
    )
    .optional(),
  skillsToLearn: z
    .array(
      z.object({
        name: z.string().min(1),
        category: z.string().optional(),
        targetLevel: z.enum(['Beginner', 'Intermediate', 'Advanced', 'Expert']).optional(),
      })
    )
    .optional(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const forgotPasswordSchema = z.object({
  email: z.string().email(),
});

const resetPasswordSchema = z.object({
  token: z.string().min(10),
  newPassword: z.string().min(8).max(128),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8).max(128),
});

const skillSchema = z.object({
  title: z.string().min(2).max(100),
  category: z.string().min(2),
  type: z.enum(['teach', 'learn']),
  proficiency: z.enum(['Beginner', 'Intermediate', 'Advanced', 'Expert']),
  description: z.string().min(10).max(1200),
  tags: z.array(z.string()).optional().default([]),
  location: z.string().max(120).optional(),
  mode: z.enum(['online', 'offline', 'both']).optional().default('both'),
});

const exchangeRequestSchema = z.object({
  recipientId: z.string().min(10),
  offeredSkill: z.string().min(1).max(120),
  requestedSkill: z.string().min(1).max(120),
  offeredSkillRef: z.string().optional(),
  requestedSkillRef: z.string().optional(),
  message: z.string().max(800).optional().default(''),
});

const respondRequestSchema = z.object({
  action: z.enum(['accept', 'reject']),
});

const bookSessionSchema = z.object({
  exchangeId: z.string().min(10),
  title: z.string().min(3).max(150),
  skillTopic: z.string().min(2).max(120),
  scheduledAt: z.string().min(5),
  durationMinutes: z.coerce.number().min(15).max(240).default(60),
  mode: z.enum(['online', 'offline']).default('online'),
  meetingLinkOrLocation: z.string().max(400).optional().default(''),
  notes: z.string().max(1000).optional().default(''),
});

const rescheduleSessionSchema = z.object({
  scheduledAt: z.string().min(5),
  durationMinutes: z.coerce.number().min(15).max(240).optional(),
  reason: z.string().max(300).optional(),
});

const sessionStatusSchema = z.object({
  status: z.enum(['completed', 'cancelled']),
});

const messageSchema = z.object({
  content: z.string().min(1).max(2500),
});

const reviewSchema = z.object({
  sessionId: z.string().min(10),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().min(5).max(1000),
  skillPracticed: z.string().max(120).optional().default(''),
});

const reportSchema = z.object({
  targetType: z.enum(['user', 'skill', 'resource', 'message']),
  targetId: z.string().min(1),
  reason: z.string().min(3).max(200),
  details: z.string().max(1200).optional().default(''),
});

const ragAskSchema = z.object({
  question: z.string().min(2).max(1000),
  resourceId: z.string().nullable().optional(),
});

module.exports = {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema,
  skillSchema,
  exchangeRequestSchema,
  respondRequestSchema,
  bookSessionSchema,
  rescheduleSessionSchema,
  sessionStatusSchema,
  messageSchema,
  reviewSchema,
  reportSchema,
  ragAskSchema,
};
