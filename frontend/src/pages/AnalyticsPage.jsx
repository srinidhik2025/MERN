import React, { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  AreaChart,
  Area,
} from 'recharts';
import { Users, BookOpen, ArrowLeftRight, Calendar, CheckCircle2, Clock } from 'lucide-react';
import api from '../services/api';
import { AppLayout } from '../components/layout/AppLayout';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui';

export default function AnalyticsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/analytics/dashboard')
      .then((res) => setData(res.data.data))
      .finally(() => setLoading(false));
  }, []);

  const p = data?.platform || {};

  return (
    <AppLayout title="Analytics Dashboard">
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900">Platform & Learning Analytics</h2>
          <p className="text-sm text-slate-500">Live MongoDB aggregations across users, skills, exchanges, and sessions.</p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Total Users', value: p.totalUsers ?? 0, sub: `${p.activeUsers ?? 0} active (7d)`, icon: Users },
            { label: 'Available Skills', value: p.availableSkills ?? 0, sub: 'Approved catalog', icon: BookOpen },
            { label: 'Total Exchanges', value: p.totalExchanges ?? 0, sub: `${p.completedExchanges ?? 0} completed`, icon: ArrowLeftRight },
            { label: 'Upcoming Sessions', value: p.upcomingSessions ?? 0, sub: `${p.pendingRequests ?? 0} pending requests`, icon: Calendar },
          ].map((k) => {
            const Icon = k.icon;
            return (
              <Card key={k.label} className="p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs font-medium text-slate-500">{k.label}</p>
                    <p className="mt-1 text-2xl font-extrabold text-slate-900">{loading ? '—' : k.value}</p>
                    <p className="text-[11px] text-indigo-600 mt-1">{k.sub}</p>
                  </div>
                  <div className="rounded-xl bg-indigo-50 p-2.5 text-indigo-600">
                    <Icon className="h-5 w-5" />
                  </div>
                </div>
              </Card>
            );
          })}
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Monthly Exchange & Session Activity</CardTitle>
            </CardHeader>
            <CardContent className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data?.monthlyActivity || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Area type="monotone" dataKey="sessions" stroke="#4f46e5" fill="#e0e7ff" name="Sessions" />
                  <Area type="monotone" dataKey="exchanges" stroke="#7c3aed" fill="#ede9fe" name="Exchanges" />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Popular Skills by Demand & Views</CardTitle>
            </CardHeader>
            <CardContent className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data?.popularSkills || []} layout="vertical" margin={{ left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12 }} />
                  <YAxis dataKey="name" type="category" width={130} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="views" fill="#6366f1" radius={[0, 6, 6, 0]} name="Views" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        <Card className="p-6">
          <h3 className="font-bold text-slate-900 mb-4">Your Personal Learning Statistics</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
            {[
              { label: 'Skills Listed', value: data?.personal?.mySkillsCount ?? 0, icon: BookOpen },
              { label: 'Completed Sessions', value: data?.personal?.completedSessions ?? 0, icon: CheckCircle2 },
              { label: 'Completed Exchanges', value: data?.personal?.completedExchanges ?? 0, icon: ArrowLeftRight },
              { label: 'Pending Incoming', value: data?.personal?.incomingRequests ?? 0, icon: Clock },
            ].map((s) => (
              <div key={s.label} className="rounded-xl bg-slate-50 p-4 border border-slate-100">
                <p className="text-2xl font-extrabold text-indigo-600">{s.value}</p>
                <p className="text-xs text-slate-500 mt-1">{s.label}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </AppLayout>
  );
}
