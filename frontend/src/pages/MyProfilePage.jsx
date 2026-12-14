import React, { useEffect, useState } from 'react';
import { Camera, Star, Plus, X, Save } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { AppLayout } from '../components/layout/AppLayout';
import { Avatar, Badge, Button, Card, Input, Label, Select, Textarea } from '../components/ui';

export default function MyProfilePage() {
  const { user, setUser, refreshUser } = useAuth();
  const { toast } = useToast();

  const [form, setForm] = useState({
    fullName: '',
    bio: '',
    college: '',
    location: '',
    experienceLevel: 'Intermediate',
    learningGoals: '',
    availabilityDays: [],
    timeSlot: 'Evening (6 PM - 9 PM)',
    mode: 'both',
    skillsToTeach: [],
    skillsToLearn: [],
  });
  const [newTeach, setNewTeach] = useState('');
  const [newLearn, setNewLearn] = useState('');
  const [reviews, setReviews] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setForm({
        fullName: user.fullName || '',
        bio: user.bio || '',
        college: user.college || '',
        location: user.location || '',
        experienceLevel: user.experienceLevel || 'Intermediate',
        learningGoals: user.learningGoals || '',
        availabilityDays: user.availability?.days || [],
        timeSlot: user.availability?.timeSlot || 'Evening (6 PM - 9 PM)',
        mode: user.availability?.mode || 'both',
        skillsToTeach: user.skillsToTeach || [],
        skillsToLearn: user.skillsToLearn || [],
      });
      api.get(`/reviews/user/${user._id}`).then((res) => setReviews(res.data.data.reviews || [])).catch(() => {});
    }
  }, [user]);

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('avatar', file);
    try {
      const res = await api.post('/users/avatar', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setUser(res.data.data.user);
      toast({ title: 'Profile picture updated!', type: 'success' });
    } catch (err) {
      toast({ title: 'Upload failed', description: err.message, type: 'error' });
    }
  };

  const toggleDay = (day) => {
    setForm((prev) => ({
      ...prev,
      availabilityDays: prev.availabilityDays.includes(day)
        ? prev.availabilityDays.filter((d) => d !== day)
        : [...prev.availabilityDays, day],
    }));
  };

  const addTeach = () => {
    if (!newTeach.trim()) return;
    setForm((p) => ({
      ...p,
      skillsToTeach: [...p.skillsToTeach, { name: newTeach.trim(), category: 'Programming & Tech', proficiency: p.experienceLevel }],
    }));
    setNewTeach('');
  };

  const addLearn = () => {
    if (!newLearn.trim()) return;
    setForm((p) => ({
      ...p,
      skillsToLearn: [...p.skillsToLearn, { name: newLearn.trim(), category: 'UI/UX & Design', targetLevel: 'Intermediate' }],
    }));
    setNewLearn('');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.put('/users/profile', {
        fullName: form.fullName,
        bio: form.bio,
        college: form.college,
        location: form.location,
        experienceLevel: form.experienceLevel,
        learningGoals: form.learningGoals,
        availability: {
          days: form.availabilityDays,
          timeSlot: form.timeSlot,
          mode: form.mode,
        },
        skillsToTeach: form.skillsToTeach,
        skillsToLearn: form.skillsToLearn,
      });
      setUser(res.data.data.user);
      await refreshUser();
      toast({ title: 'Profile saved!', type: 'success' });
    } catch (err) {
      toast({ title: 'Save failed', description: err.message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  return (
    <AppLayout title="My Profile">
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="space-y-6">
          <Card className="p-6 text-center">
            <div className="relative inline-block">
              <Avatar name={user?.fullName} src={user?.avatar?.url} size="xl" />
              <label className="absolute bottom-0 right-0 cursor-pointer rounded-full bg-indigo-600 p-2 text-white shadow hover:bg-indigo-700">
                <Camera className="h-4 w-4" />
                <input type="file" accept=".png,.jpg,.jpeg,.webp" className="hidden" onChange={handleAvatarUpload} />
              </label>
            </div>
            <h2 className="mt-4 text-xl font-bold text-slate-900">{user?.fullName}</h2>
            <p className="text-sm text-slate-500">{user?.email}</p>
            <div className="mt-3 flex justify-center gap-2">
              <Badge variant="indigo">{user?.experienceLevel}</Badge>
              <Badge variant="amber">
                <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                {user?.averageRating ? user.averageRating.toFixed(1) : '5.0'} ({user?.reviewCount || 0})
              </Badge>
            </div>
          </Card>

          <Card className="p-5">
            <h3 className="font-bold text-slate-900 mb-3">Received Reviews ({reviews.length})</h3>
            {reviews.length === 0 ? (
              <p className="text-xs text-slate-500">Complete sessions to earn peer reviews.</p>
            ) : (
              <div className="space-y-3">
                {reviews.map((r) => (
                  <div key={r._id} className="rounded-xl bg-slate-50 p-3 text-xs border border-slate-100">
                    <div className="flex items-center justify-between font-semibold text-slate-800">
                      <span>{r.reviewer?.fullName}</span>
                      <span className="text-amber-600">{r.rating}/5 ★</span>
                    </div>
                    <p className="mt-1 text-slate-600">{r.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        <Card className="lg:col-span-2 p-6">
          <form onSubmit={handleSave} className="space-y-5">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <Label>Full Name</Label>
                <Input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
              </div>
              <div>
                <Label>Experience Level</Label>
                <Select value={form.experienceLevel} onChange={(e) => setForm({ ...form, experienceLevel: e.target.value })}>
                  <option>Beginner</option>
                  <option>Intermediate</option>
                  <option>Advanced</option>
                  <option>Expert</option>
                </Select>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <Label>College / Institution</Label>
                <Input value={form.college} onChange={(e) => setForm({ ...form, college: e.target.value })} />
              </div>
              <div>
                <Label>Location</Label>
                <Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
              </div>
            </div>

            <div>
              <Label>Bio</Label>
              <Textarea rows={3} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} />
            </div>

            <div>
              <Label>Learning Goals</Label>
              <Textarea rows={2} value={form.learningGoals} onChange={(e) => setForm({ ...form, learningGoals: e.target.value })} />
            </div>

            {/* Teach & Learn Tags */}
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <Label>Skills to Teach</Label>
                <div className="flex gap-2 mb-2">
                  <Input value={newTeach} onChange={(e) => setNewTeach(e.target.value)} placeholder="Add skill..." />
                  <Button type="button" size="sm" onClick={addTeach}><Plus className="h-4 w-4" /></Button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {form.skillsToTeach.map((s, idx) => (
                    <Badge key={idx} variant="indigo">
                      {s.name}
                      <button
                        type="button"
                        onClick={() => setForm((p) => ({ ...p, skillsToTeach: p.skillsToTeach.filter((_, i) => i !== idx) }))}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              </div>

              <div>
                <Label>Skills to Learn</Label>
                <div className="flex gap-2 mb-2">
                  <Input value={newLearn} onChange={(e) => setNewLearn(e.target.value)} placeholder="Add skill..." />
                  <Button type="button" size="sm" onClick={addLearn}><Plus className="h-4 w-4" /></Button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {form.skillsToLearn.map((s, idx) => (
                    <Badge key={idx} variant="purple">
                      {s.name}
                      <button
                        type="button"
                        onClick={() => setForm((p) => ({ ...p, skillsToLearn: p.skillsToLearn.filter((_, i) => i !== idx) }))}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              </div>
            </div>

            {/* Availability */}
            <div>
              <Label>Weekly Availability</Label>
              <div className="flex flex-wrap gap-2 mb-3">
                {DAYS.map((day) => {
                  const active = form.availabilityDays.includes(day);
                  return (
                    <button
                      type="button"
                      key={day}
                      onClick={() => toggleDay(day)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-medium border transition ${
                        active
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {day.slice(0, 3)}
                    </button>
                  );
                })}
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <Input
                  value={form.timeSlot}
                  onChange={(e) => setForm({ ...form, timeSlot: e.target.value })}
                  placeholder="Preferred time slot"
                />
                <Select value={form.mode} onChange={(e) => setForm({ ...form, mode: e.target.value })}>
                  <option value="both">Online & Offline</option>
                  <option value="online">Online Only</option>
                  <option value="offline">Offline Only</option>
                </Select>
              </div>
            </div>

            <div className="flex justify-end">
              <Button type="submit" disabled={saving}>
                <Save className="h-4 w-4" />
                {saving ? 'Saving...' : 'Save Profile'}
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </AppLayout>
  );
}
