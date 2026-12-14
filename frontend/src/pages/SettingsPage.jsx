import React, { useState } from 'react';
import { Shield, KeyRound, Bell } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { AppLayout } from '../components/layout/AppLayout';
import { Badge, Button, Card, Input, Label } from '../components/ui';

export default function SettingsPage() {
  const { user, setUser } = useAuth();
  const { toast } = useToast();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [prefs, setPrefs] = useState({
    emailAlerts: user?.notificationPreferences?.emailAlerts ?? true,
    sessionReminders: user?.notificationPreferences?.sessionReminders ?? true,
    matchSuggestions: user?.notificationPreferences?.matchSuggestions ?? true,
  });

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    try {
      await api.post('/auth/change-password', { currentPassword, newPassword });
      toast({ title: 'Password updated successfully', type: 'success' });
      setCurrentPassword('');
      setNewPassword('');
    } catch (err) {
      toast({ title: 'Password update failed', description: err.message, type: 'error' });
    }
  };

  const handleSavePrefs = async () => {
    try {
      const res = await api.put('/users/profile', { notificationPreferences: prefs });
      setUser(res.data.data.user);
      toast({ title: 'Notification preferences saved', type: 'success' });
    } catch (err) {
      toast({ title: 'Save failed', description: err.message, type: 'error' });
    }
  };

  return (
    <AppLayout title="Settings">
      <div className="max-w-3xl space-y-6">
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-slate-900 flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-indigo-600" /> Security & Password
            </h3>
            <Badge variant="emerald">HttpOnly JWT Active</Badge>
          </div>
          <form onSubmit={handlePasswordChange} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <Label>Current Password</Label>
                <Input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                />
              </div>
              <div>
                <Label>New Password (8+ chars)</Label>
                <Input
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>
            </div>
            <Button type="submit">Update Password</Button>
          </form>
        </Card>

        <Card className="p-6 space-y-4">
          <h3 className="font-bold text-slate-900 flex items-center gap-2">
            <Bell className="h-4 w-4 text-indigo-600" /> Notification Preferences
          </h3>
          {[
            { key: 'emailAlerts', label: 'Exchange request & acceptance alerts' },
            { key: 'sessionReminders', label: 'Upcoming session reminders' },
            { key: 'matchSuggestions', label: 'AI-powered weekly match suggestions' },
          ].map((item) => (
            <label key={item.key} className="flex items-center justify-between rounded-xl border border-slate-100 p-3.5 cursor-pointer">
              <span className="text-sm font-medium text-slate-700">{item.label}</span>
              <input
                type="checkbox"
                checked={prefs[item.key]}
                onChange={(e) => setPrefs({ ...prefs, [item.key]: e.target.checked })}
                className="h-4 w-4 accent-indigo-600"
              />
            </label>
          ))}
          <Button onClick={handleSavePrefs}>Save Preferences</Button>
        </Card>

        <Card className="p-6">
          <h3 className="font-bold text-slate-900 flex items-center gap-2 mb-2">
            <Shield className="h-4 w-4 text-indigo-600" /> Session & Privacy Hardening
          </h3>
          <p className="text-sm text-slate-600">
            Your session is authenticated using signed JWT tokens stored in HttpOnly cookies,
            protected by Helmet security headers, rate limiting, NoSQL injection filtering, and tenant-isolated RAG namespaces.
          </p>
        </Card>
      </div>
    </AppLayout>
  );
}
