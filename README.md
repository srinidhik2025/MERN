# SkillSwap — Peer-to-Peer Skill Exchange Ecosystem

**SkillSwap** is a full-stack MERN + Socket.IO + AI + RAG peer-to-peer learning platform where learners teach skills they know and learn skills they want to master through intelligent mutual compatibility matching.

## Integrated Architecture & Features

- **Frontend**: React 18, Vite, Tailwind CSS, Shadcn-style UI components, React Router DOM, Axios, React Hook Form + Zod, Lucide Icons, Recharts, `socket.io-client`.
- **Backend**: Node.js, Express.js, API Gateway middleware (`X-Request-Id`, `X-API-Gateway`, `X-Response-Time`), Helmet, CORS, Rate Limiting, Zod validation, NoSQL operator sanitization, SSRF URL allowlist guard, Winston structured & audit logging.
- **Database & Caching**: MongoDB + Mongoose (12 models: `User`, `Skill`, `SkillExchange`, `ExchangeRequest`, `LearningSession`, `Conversation`, `Message`, `Notification`, `LearningResource`, `Review`, `Activity`, `Report`) + Redis caching (`ioredis` with graceful in-memory fallback).
- **Authentication & RBAC**: `bcryptjs`, JWT in `HttpOnly` cookies, forgot/reset password flow, protected routes, Member & Admin RBAC enforced server-side.
- **Real-Time**: Authenticated Socket.IO for 1-to-1 chat, typing indicators, online presence, and real-time notifications.
- **Uploads**: Multer (5 MB max, MIME + extension + magic-byte signature validation) + Cloudinary (with secure local storage fallback).
- **AI & RAG**: Secure backend AI proxy (Gemini / OpenAI-compatible + deterministic fallback) and **"Ask Your Learning Documents"** RAG pipeline (`pdf-parse`, chunking, embeddings, Pinecone with strict `tenant-{userId}` namespace isolation & citations).
- **Testing & DevOps**: Jest + Supertest + `mongodb-memory-server`, Postman collection, multi-stage non-root Dockerfiles, `docker-compose.yml`, GitHub Actions CI/CD (`npm audit`, Snyk), Render & Vercel configs.

## Quick Start (Local Development)

```bash
# 1. Backend
cd backend
npm install
npm run dev

# 2. Frontend (new terminal)
cd frontend
npm install
npm run dev
```

Demo Accounts (auto-seeded when database is empty):
- **Member (Srinidhi)**: `srinidhi@skillswap.edu` / `SkillSwap@2026`
- **Member (Arun)**: `arun@skillswap.edu` / `SkillSwap@2026`
- **Admin**: `admin@skillswap.edu` / `Admin@2026`

## Run Automated Tests & Security Audit

```bash
cd backend
npm test
npm audit
```
