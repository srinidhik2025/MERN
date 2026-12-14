import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  Sparkles,
  ArrowRight,
  Users,
  BookOpen,
  Calendar,
  ShieldCheck,
  Bot,
  MessageSquare,
  Star,
  CheckCircle2,
  Layers,
  Award,
} from 'lucide-react';
import api from '../services/api';
import { PublicNavbar } from '../components/layout/PublicNavbar';
import { Avatar, Badge, Button, Card, CardContent } from '../components/ui';

export default function HomePage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalSkills: 0,
    completedExchanges: 0,
    totalSessions: 0,
    popularCategories: [],
    featuredProviders: [],
  });
  const [recommendedSkills, setRecommendedSkills] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    api
      .get('/analytics/public')
      .then((res) => setStats(res.data.data))
      .catch(() => {});
    api
      .get('/skills?limit=6&sort=popular')
      .then((res) => setRecommendedSkills(res.data.data.skills || []))
      .catch(() => {});
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    navigate(`/discover?q=${encodeURIComponent(searchQuery.trim())}`);
  };

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <PublicNavbar />

      {/* Hero Section */}
      <section className="relative overflow-hidden gradient-soft pt-16 pb-20 lg:pt-24 lg:pb-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <Badge variant="violet" className="mb-5 px-3.5 py-1 text-xs font-semibold">
              <Sparkles className="h-3.5 w-3.5" /> AI-Powered Peer-to-Peer Learning Ecosystem
            </Badge>
            <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 sm:text-6xl leading-tight">
              Share What You Know.{' '}
              <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-600 bg-clip-text text-transparent">
                Learn What You Love.
              </span>
            </h1>
            <p className="mt-6 text-lg text-slate-600 leading-relaxed">
              Connect with compatible peers who want to learn your strengths and teach what you want
              to master. Match mutually, schedule 1-on-1 sessions, collaborate in real time, and
              study smarter with RAG document intelligence.
            </p>

            {/* Skill Search */}
            <form
              onSubmit={handleSearch}
              className="mt-8 flex flex-col sm:flex-row items-center gap-3 rounded-2xl border border-slate-200 bg-white p-2 shadow-lg max-w-2xl mx-auto"
            >
              <div className="flex flex-1 items-center gap-2.5 pl-3 w-full">
                <Search className="h-5 w-5 text-indigo-500 shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Try searching Python, UI/UX Design, React, RAG..."
                  className="w-full py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none"
                />
              </div>
              <Button type="submit" size="lg" className="w-full sm:w-auto rounded-xl">
                Explore Skills
                <ArrowRight className="h-4 w-4" />
              </Button>
            </form>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3 text-xs text-slate-500">
              <span>Popular searches:</span>
              {['Python', 'UI/UX Design', 'React.js', 'RAG & AI', 'Docker'].map((tag) => (
                <button
                  key={tag}
                  onClick={() => navigate(`/discover?q=${encodeURIComponent(tag)}`)}
                  className="rounded-full bg-white border border-slate-200 px-3 py-1 font-medium text-slate-700 hover:border-indigo-300 hover:text-indigo-600 transition"
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Live Statistics */}
      <section className="border-y border-slate-100 bg-slate-50/70 py-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 gap-6 md:grid-cols-4 text-center">
            {[
              { label: 'Active Learners & Mentors', value: stats.totalUsers || 6 },
              { label: 'Listed Skills', value: stats.totalSkills || 8 },
              { label: 'Sessions Hosted', value: stats.totalSessions || 2 },
              { label: 'Verified Security & RAG', value: '100%' },
            ].map((item) => (
              <div key={item.label} className="rounded-2xl bg-white p-5 border border-slate-200/70 shadow-card">
                <p className="text-3xl font-extrabold text-indigo-600">{item.value}</p>
                <p className="mt-1 text-xs font-medium text-slate-500 uppercase tracking-wide">{item.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-20 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto">
            <Badge variant="indigo">How SkillSwap Works</Badge>
            <h2 className="mt-3 text-3xl font-extrabold text-slate-900">
              From Mutual Compatibility to Real Mastery
            </h2>
            <p className="mt-3 text-slate-600">
              Srinidhi knows Python and wants UI/UX Design. Arun knows UI/UX Design and wants Python.
              SkillSwap pairs them automatically.
            </p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {[
              {
                step: '01',
                icon: BookOpen,
                title: 'List Skills to Teach & Learn',
                desc: 'Create your profile with skills you can mentor others in and skills you are excited to acquire.',
              },
              {
                step: '02',
                icon: Sparkles,
                title: 'Get Intelligent Mutual Matches',
                desc: 'Our matching algorithm computes compatibility scores using two-way skill overlap, availability, and campus proximity.',
              },
              {
                step: '03',
                icon: Calendar,
                title: 'Swap Sessions, Chat & Ask Docs',
                desc: 'Accept exchange requests, book conflict-free sessions, chat live via Socket.IO, and query shared PDFs with RAG.',
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <Card key={card.step} hover className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                      <Icon className="h-6 w-6" />
                    </div>
                    <span className="text-2xl font-extrabold text-slate-200">{card.step}</span>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900">{card.title}</h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">{card.desc}</p>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Popular Categories */}
      <section id="categories" className="py-20 bg-slate-50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <Badge variant="purple">Browse Domains</Badge>
              <h2 className="mt-2 text-3xl font-extrabold text-slate-900">Popular Skill Categories</h2>
            </div>
            <Link to="/discover">
              <Button variant="outline">
                View All Categories <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {(stats.popularCategories?.length
              ? stats.popularCategories
              : [
                  { category: 'Programming & Tech', count: 3 },
                  { category: 'UI/UX & Design', count: 2 },
                  { category: 'Data Science & AI', count: 2 },
                  { category: 'Web & Mobile Dev', count: 2 },
                ]
            ).map((cat) => (
              <Link
                key={cat.category}
                to={`/discover?category=${encodeURIComponent(cat.category)}`}
                className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-card hover:border-indigo-300 hover:shadow-card-hover transition-all"
              >
                <div className="flex items-center justify-between">
                  <Layers className="h-5 w-5 text-indigo-600" />
                  <Badge variant="slate">{cat.count} skills</Badge>
                </div>
                <h3 className="mt-4 font-bold text-slate-900 group-hover:text-indigo-600 transition">
                  {cat.category}
                </h3>
                <p className="mt-1 text-xs text-slate-500">Explore mentors & learners</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Skill Providers */}
      <section className="py-20 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <Badge variant="indigo">Community Mentors</Badge>
            <h2 className="mt-2 text-3xl font-extrabold text-slate-900">Featured Skill Providers</h2>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {stats.featuredProviders.slice(0, 3).map((provider) => (
              <Card key={provider._id} hover className="p-6">
                <div className="flex items-center gap-3.5">
                  <Avatar name={provider.fullName} src={provider.avatar?.url} size="lg" />
                  <div>
                    <h3 className="font-bold text-slate-900">{provider.fullName}</h3>
                    <p className="text-xs text-slate-500">{provider.college || provider.location || 'Community Mentor'}</p>
                    <div className="mt-1 flex items-center gap-1 text-xs font-semibold text-amber-600">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      {provider.averageRating ? provider.averageRating.toFixed(1) : '5.0'} ({provider.reviewCount || 0} reviews)
                    </div>
                  </div>
                </div>
                <p className="mt-4 text-sm text-slate-600 line-clamp-2">{provider.bio}</p>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {(provider.skillsToTeach || []).slice(0, 3).map((s, i) => (
                    <Badge key={i} variant="indigo">Teaches: {s.name}</Badge>
                  ))}
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Recommended Skills */}
      {recommendedSkills.length > 0 && (
        <section className="py-20 bg-slate-50">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex items-end justify-between mb-10">
              <div>
                <Badge variant="violet">Trending Now</Badge>
                <h2 className="mt-2 text-3xl font-extrabold text-slate-900">Recommended Skills</h2>
              </div>
              <Link to="/discover">
                <Button variant="outline">Browse Catalog</Button>
              </Link>
            </div>
            <div className="grid gap-6 md:grid-cols-3">
              {recommendedSkills.slice(0, 6).map((skill) => (
                <Link key={skill._id} to={`/skills/${skill._id}`}>
                  <Card hover className="h-full p-5 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant={skill.type === 'teach' ? 'indigo' : 'purple'}>
                          {skill.type === 'teach' ? 'Offering to Teach' : 'Looking to Learn'}
                        </Badge>
                        <Badge variant="slate">{skill.proficiency}</Badge>
                      </div>
                      <h3 className="mt-3 text-lg font-bold text-slate-900">{skill.title}</h3>
                      <p className="mt-1.5 text-sm text-slate-600 line-clamp-2">{skill.description}</p>
                    </div>
                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                      <span>{skill.owner?.fullName}</span>
                      <span>{skill.category}</span>
                    </div>
                  </Card>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Platform Benefits */}
      <section className="py-20 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <Badge variant="indigo">Why SkillSwap</Badge>
            <h2 className="mt-2 text-3xl font-extrabold text-slate-900">
              Built for Modern, Secure Peer Learning
            </h2>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: Bot, title: 'AI Learning Copilot', desc: 'Generate custom learning paths, objectives, and resource summaries via our secure AI proxy.' },
              { icon: MessageSquare, title: 'Real-Time Socket.IO Chat', desc: 'Instant 1-on-1 messaging with typing indicators, unread counters, and live presence.' },
              { icon: Award, title: 'Ask Your Documents (RAG)', desc: 'Upload study PDFs, chunk & embed into Pinecone with strict tenant isolation and citations.' },
              { icon: ShieldCheck, title: 'Enterprise Security', desc: 'HttpOnly JWT cookies, Zod validation, NoSQL defense, SSRF allowlisting, and Winston audit logs.' },
            ].map((b) => {
              const Icon = b.icon;
              return (
                <Card key={b.title} className="p-5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 font-bold text-slate-900">{b.title}</h3>
                  <p className="mt-1.5 text-sm text-slate-600">{b.desc}</p>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section id="testimonials" className="py-20 bg-slate-50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <Badge variant="purple">Learner Stories</Badge>
            <h2 className="mt-2 text-3xl font-extrabold text-slate-900">Trusted by Campus Peers</h2>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {[
              {
                name: 'Srinidhi R',
                role: 'CS Undergrad • Python Mentor',
                quote: 'Matched with Arun at 92% compatibility. Teaching Python while learning Figma auto-layout accelerated my portfolio faster than any video course.',
              },
              {
                name: 'Arun Kumar',
                role: 'UI/UX Designer • Python Learner',
                quote: 'Booking sessions with conflict checking and asking questions directly against shared PDF notes made every 1-on-1 exchange productive.',
              },
              {
                name: 'Priya Dharshini',
                role: 'AI/ML Researcher',
                quote: 'The AI Learning Path generator and tenant-isolated RAG assistant turned our peer study group into a structured mini-bootcamp.',
              },
            ].map((t) => (
              <Card key={t.name} className="p-6">
                <div className="flex items-center gap-1 text-amber-400 mb-3">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-amber-400" />
                  ))}
                </div>
                <p className="text-sm text-slate-700 leading-relaxed">"{t.quote}"</p>
                <div className="mt-5 flex items-center gap-3">
                  <Avatar name={t.name} size="sm" />
                  <div>
                    <p className="text-sm font-bold text-slate-900">{t.name}</p>
                    <p className="text-xs text-slate-500">{t.role}</p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 bg-white">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl gradient-brand p-10 sm:p-14 text-center text-white shadow-xl">
            <h2 className="text-3xl sm:text-4xl font-extrabold">
              Ready to Trade Skills and Grow Together?
            </h2>
            <p className="mt-3 text-indigo-100 max-w-xl mx-auto">
              Join SkillSwap today, publish your first teaching skill, and connect with your ideal
              learning partner in minutes.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-4">
              <Link to="/register">
                <Button size="lg" className="bg-white text-indigo-700 hover:bg-indigo-50">
                  Create Free Account <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/discover">
                <Button size="lg" variant="outline" className="border-white/30 bg-white/10 text-white hover:bg-white/20">
                  Browse Skills
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-slate-900 text-slate-300 py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg gradient-brand text-white">
              <Sparkles className="h-4 w-4" />
            </div>
            <span className="text-lg font-bold text-white">SkillSwap</span>
          </div>
          <p className="text-xs text-slate-400">
            © {new Date().getFullYear()} SkillSwap Peer-to-Peer Skill Exchange Ecosystem. Built on MERN + Socket.IO + AI + RAG.
          </p>
          <div className="flex gap-5 text-xs">
            <Link to="/discover" className="hover:text-white">Discover</Link>
            <Link to="/login" className="hover:text-white">Login</Link>
            <Link to="/register" className="hover:text-white">Register</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
