import React, { useEffect, useState } from 'react';
import { ShieldCheck, Users, BookOpen, Flag, ArrowLeftRight, FileText } from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import { AppLayout } from '../components/layout/AppLayout';
import { Badge, Button, Card, Tabs } from '../components/ui';

export default function AdminDashboardPage() {
  const { toast } = useToast();
  const [tab, setTab] = useState('users');
  const [overview, setOverview] = useState({});
  const [users, setUsers] = useState([]);
  const [skills, setSkills] = useState([]);
  const [reports, setReports] = useState([]);
  const [exchanges, setExchanges] = useState([]);
  const [logs, setLogs] = useState([]);

  const loadAll = async () => {
    try {
      const [ov, us, sk, rp, ex, lg] = await Promise.all([
        api.get('/admin/overview'),
        api.get('/admin/users'),
        api.get('/admin/skills'),
        api.get('/admin/reports'),
        api.get('/admin/exchanges'),
        api.get('/admin/logs'),
      ]);
      setOverview(ov.data.data.stats || {});
      setUsers(us.data.data.users || []);
      setSkills(sk.data.data.skills || []);
      setReports(rp.data.data.reports || []);
      setExchanges(ex.data.data.exchanges || []);
      setLogs(lg.data.data.logs || []);
    } catch (err) {
      toast({ title: 'Admin load error', description: err.message, type: 'error' });
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const toggleBan = async (u) => {
    try {
      await api.patch(`/admin/users/${u._id}`, { isBanned: !u.isBanned });
      toast({ title: `User ${u.isBanned ? 'unbanned' : 'suspended'}`, type: 'success' });
      loadAll();
    } catch (err) {
      toast({ title: 'Error', description: err.message, type: 'error' });
    }
  };

  const toggleRole = async (u) => {
    try {
      await api.patch(`/admin/users/${u._id}`, { role: u.role === 'admin' ? 'member' : 'admin' });
      toast({ title: 'User role updated', type: 'success' });
      loadAll();
    } catch (err) {
      toast({ title: 'Error', description: err.message, type: 'error' });
    }
  };

  const moderateSkill = async (s) => {
    await api.patch(`/admin/skills/${s._id}`, { isApproved: !s.isApproved });
    toast({ title: 'Skill visibility updated', type: 'success' });
    loadAll();
  };

  const resolveReport = async (r, status) => {
    await api.patch(`/admin/reports/${r._id}`, { status, resolutionNotes: `Marked ${status} by Admin` });
    toast({ title: `Report ${status}`, type: 'success' });
    loadAll();
  };

  return (
    <AppLayout title="Admin Dashboard">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="h-6 w-6 text-purple-600" /> Platform Administration & Audit
            </h2>
            <p className="text-sm text-slate-500">Server-enforced RBAC console for moderation, users, exchanges, and audit logs.</p>
          </div>
          <Tabs
            tabs={[
              { id: 'users', label: `Users (${users.length})` },
              { id: 'skills', label: `Skills (${skills.length})` },
              { id: 'reports', label: `Reports (${reports.length})` },
              { id: 'exchanges', label: `Exchanges (${exchanges.length})` },
              { id: 'logs', label: `Audit Logs (${logs.length})` },
            ]}
            activeTab={tab}
            onChange={setTab}
          />
        </div>

        {/* Overview KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          {[
            { label: 'Total Users', value: overview.totalUsers ?? 0, icon: Users },
            { label: 'Total Skills', value: overview.totalSkills ?? 0, icon: BookOpen },
            { label: 'Active Exchanges', value: overview.activeExchanges ?? 0, icon: ArrowLeftRight },
            { label: 'Open Reports', value: overview.openReports ?? 0, icon: Flag },
            { label: 'Resources', value: overview.totalResources ?? 0, icon: FileText },
          ].map((k) => {
            const Icon = k.icon;
            return (
              <Card key={k.label} className="p-4 flex items-center justify-between">
                <div>
                  <p className="text-xs text-slate-500">{k.label}</p>
                  <p className="text-xl font-extrabold text-slate-900">{k.value}</p>
                </div>
                <Icon className="h-5 w-5 text-indigo-600" />
              </Card>
            );
          })}
        </div>

        {/* Users Table */}
        {tab === 'users' && (
          <Card className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="p-4">User</th>
                  <th className="p-4">Role</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Exchanges</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u._id} className="hover:bg-slate-50/70">
                    <td className="p-4">
                      <p className="font-semibold text-slate-900">{u.fullName}</p>
                      <p className="text-xs text-slate-500">{u.email}</p>
                    </td>
                    <td className="p-4">
                      <Badge variant={u.role === 'admin' ? 'purple' : 'indigo'}>{u.role}</Badge>
                    </td>
                    <td className="p-4">
                      <Badge variant={u.isBanned ? 'rose' : 'emerald'}>{u.isBanned ? 'Suspended' : 'Active'}</Badge>
                    </td>
                    <td className="p-4 text-slate-600">{u.completedExchangesCount || 0}</td>
                    <td className="p-4 text-right space-x-2">
                      <Button size="sm" variant="outline" onClick={() => toggleRole(u)}>
                        Toggle Role
                      </Button>
                      <Button size="sm" variant={u.isBanned ? 'success' : 'danger'} onClick={() => toggleBan(u)}>
                        {u.isBanned ? 'Restore' : 'Suspend'}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )}

        {/* Skills Moderation */}
        {tab === 'skills' && (
          <Card className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="p-4">Skill Title</th>
                  <th className="p-4">Owner</th>
                  <th className="p-4">Category</th>
                  <th className="p-4">Moderation</th>
                  <th className="p-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {skills.map((s) => (
                  <tr key={s._id}>
                    <td className="p-4 font-semibold text-slate-900">{s.title}</td>
                    <td className="p-4 text-xs text-slate-600">{s.owner?.fullName}</td>
                    <td className="p-4 text-xs text-slate-600">{s.category}</td>
                    <td className="p-4">
                      <Badge variant={s.isApproved ? 'emerald' : 'rose'}>
                        {s.isApproved ? 'Approved' : 'Hidden'}
                      </Badge>
                    </td>
                    <td className="p-4 text-right">
                      <Button size="sm" variant="outline" onClick={() => moderateSkill(s)}>
                        {s.isApproved ? 'Hide' : 'Approve'}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )}

        {/* Reports */}
        {tab === 'reports' && (
          <div className="space-y-3">
            {reports.map((r) => (
              <Card key={r._id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge variant={r.status === 'open' ? 'rose' : 'emerald'}>{r.status}</Badge>
                    <span className="font-bold text-sm text-slate-900">{r.reason}</span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    Target: {r.targetType} ({r.targetId}) • Reporter: {r.reporter?.fullName}
                  </p>
                  {r.details && <p className="text-xs text-slate-600 mt-1">{r.details}</p>}
                </div>
                {r.status === 'open' && (
                  <div className="flex gap-2">
                    <Button size="sm" variant="success" onClick={() => resolveReport(r, 'resolved')}>Resolve</Button>
                    <Button size="sm" variant="outline" onClick={() => resolveReport(r, 'dismissed')}>Dismiss</Button>
                  </div>
                )}
              </Card>
            ))}
          </div>
        )}

        {/* Exchanges */}
        {tab === 'exchanges' && (
          <div className="space-y-3">
            {exchanges.map((ex) => (
              <Card key={ex._id} className="p-4 flex items-center justify-between">
                <div>
                  <p className="font-bold text-sm text-slate-900">
                    {ex.initiator?.fullName} ↔ {ex.partner?.fullName}
                  </p>
                  <p className="text-xs text-slate-500">
                    {ex.initiatorTeaches} ↔ {ex.partnerTeaches}
                  </p>
                </div>
                <Badge variant={ex.status === 'completed' ? 'indigo' : 'emerald'}>{ex.status}</Badge>
              </Card>
            ))}
          </div>
        )}

        {/* Audit Logs */}
        {tab === 'logs' && (
          <Card className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 uppercase text-slate-500">
                <tr>
                  <th className="p-3">Time</th>
                  <th className="p-3">Action</th>
                  <th className="p-3">Actor</th>
                  <th className="p-3">Description</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.map((l) => (
                  <tr key={l._id}>
                    <td className="p-3 text-slate-500 whitespace-nowrap">{new Date(l.createdAt).toLocaleString()}</td>
                    <td className="p-3 font-mono font-semibold text-indigo-700">{l.action}</td>
                    <td className="p-3">{l.user?.email || l.actorRole}</td>
                    <td className="p-3 text-slate-600">{l.description}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )}
      </div>
    </AppLayout>
  );
}
