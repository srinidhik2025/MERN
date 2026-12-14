import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  Calendar,
  ArrowLeftRight,
  BookOpen,
  Bot,
  FileSearch,
  ArrowRight,
  Clock,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { AppLayout } from '../components/layout/AppLayout';
import { Avatar, Badge, Button, Card, CardContent, CardHeader, CardTitle } from '../components/ui';

export default function DashboardPage() {
  const { user } = useAuth();
  const [analytics, setAnalytics] = useState(null);
  const [matches, setMatches] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/analytics/dashboard').then((r) => setAnalytics(r.data.data)),
      api.get('/matches?limit=3').then((r) => setMatches(r.data.data.matches || [])),
      api.get('/sessions?scope=upcoming').then((r) => setSessions(r.data.data.sessions || [])),
    ])
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const personal = analytics?.personal || {};

  return (
    <AppLayout title="Dashboard">
      <div className="space-y-6">
        {/* Welcome Banner */}
        <div className="rounded-2xl gradient-brand p-6 sm:p-8 text-white shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-100">
              SkillSwap Learning Workspace
            </p>
            <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold">
              Welcome back, {user?.fullName}!
            </h2>
            <p className="mt-1.5 text-sm text-indigo-100 max-w-xl">
              You have {personal.incomingRequests || 0} pending exchange requests and{' '}
              {personal.upcomingSessions || 0} upcoming learning sessions.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/matches">
              <Button className="bg-white text-indigo-700 hover:bg-indigo-50">
                <Sparkles className="h-4 w-4" /> View Matches
              </Button>
            </Link>
            <Link to="/ai-assistant">
              <Button variant="outline" className="border-white/30 bg-white/10 text-white hover:bg-white/20">
                <Bot className="h-4 w-4" /> AI Copilot
              </Button>
            </Link>
          </div>
        </div>

        {/* KPI Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'My Listed Skills', value: personal.mySkillsCount ?? 0, icon: BookOpen, color: 'text-indigo-600 bg-indigo-50' },
            { label: 'Active Exchanges', value: personal.activeExchanges ?? 0, icon: ArrowLeftRight, color: 'text-violet-600 bg-violet-50' },
            { label: 'Upcoming Sessions', value: personal.upcomingSessions ?? 0, icon: Calendar, color: 'text-purple-600 bg-purple-50' },
            { label: 'Uploaded Resources', value: personal.uploadedResources ?? 0, icon: FileSearch, color: 'text-emerald-600 bg-emerald-50' },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <Card key={stat.label} className="p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-slate-500">{stat.label}</p>
                    <p className="mt-1 text-2xl font-extrabold text-slate-900">
                      {loading ? '—' : stat.value}
                    </p>
                  </div>
                  <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${stat.color}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                </div>
              </Card>
            );
          })}
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          {/* Top Matches */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Top Recommended Matches</CardTitle>
                <p className="text-xs text-slate-500 mt-0.5">Real-time mutual compatibility scoring</p>
              </div>
              <Link to="/matches" className="text-xs font-semibold text-indigo-600 hover:underline flex items-center gap-1">
                See all <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </CardHeader>
            <CardContent className="space-y-3">
              {matches.length === 0 ? (
                <p className="text-sm text-slate-500 py-4">
                  Add teaching & learning skills in <Link to="/my-skills" className="text-indigo-600 font-medium underline">My Skills</Link> to unlock matches.
                </p>
              ) : (
                matches.map((m) => (
                  <div
                    key={m.partner._id}
                    className="flex items-start justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5"
                  >
                    <div className="flex items-start gap-3">
                      <Avatar name={m.partner.fullName} src={m.partner.avatar?.url} />
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-semibold text-slate-900 text-sm">{m.partner.fullName}</p>
                          {m.isMutualMatch && <Badge variant="emerald">Mutual Match</Badge>}
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">{m.explanations[0]}</p>
                      </div>
                    </div>
                    <Badge variant="indigo" className="shrink-0 font-bold">
                      {m.compatibilityScore}%
                    </Badge>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/* Upcoming Sessions */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Upcoming Learning Sessions</CardTitle>
                <p className="text-xs text-slate-500 mt-0.5">Scheduled peer exchanges</p>
              </div>
              <Link to="/sessions" className="text-xs font-semibold text-indigo-600 hover:underline flex items-center gap-1">
                Manage <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </CardHeader>
            <CardContent className="space-y-3">
              {sessions.length === 0 ? (
                <p className="text-sm text-slate-500 py-4">
                  No upcoming sessions booked yet. Accept an exchange request to schedule one!
                </p>
              ) : (
                sessions.slice(0, 4).map((s) => (
                  <div key={s._id} className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
                    <div>
                      <p className="font-semibold text-sm text-slate-900">{s.title}</p>
                      <div className="flex items-center gap-2 text-xs text-slate-500 mt-1">
                        <Clock className="h-3.5 w-3.5 text-indigo-500" />
                        <span>{new Date(s.scheduledAt).toLocaleString()}</span>
                        <span>• {s.durationMinutes} min</span>
                      </div>
                    </div>
                    <Badge variant="violet">{s.mode}</Badge>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </AppLayout>
  );
}
