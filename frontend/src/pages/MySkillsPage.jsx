import React, { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Sparkles, BookOpen } from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { AppLayout } from '../components/layout/AppLayout';
import { Badge, Button, Card, Dialog, EmptyState, Input, Label, Select, Textarea } from '../components/ui';

const CATEGORIES = [
  'Programming & Tech',
  'UI/UX & Design',
  'Data Science & AI',
  'Web & Mobile Dev',
  'Business & Marketing',
  'Languages',
  'Music & Arts',
  'Academics & Science',
  'Career & Soft Skills',
  'Other',
];

const INITIAL_FORM = {
  title: '',
  category: 'Programming & Tech',
  type: 'teach',
  proficiency: 'Intermediate',
  description: '',
  location: '',
  mode: 'both',
};

export default function MySkillsPage() {
  const [skills, setSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [aiGenerating, setAiGenerating] = useState(false);
  const { toast } = useToast();
  const { refreshUser } = useAuth();

  const loadSkills = async () => {
    setLoading(true);
    try {
      const res = await api.get('/skills/mine');
      setSkills(res.data.data.skills || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSkills();
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setForm(INITIAL_FORM);
    setDialogOpen(true);
  };

  const openEdit = (skill) => {
    setEditingId(skill._id);
    setForm({
      title: skill.title,
      category: skill.category,
      type: skill.type,
      proficiency: skill.proficiency,
      description: skill.description,
      location: skill.location || '',
      mode: skill.mode || 'both',
    });
    setDialogOpen(true);
  };

  const handleGenerateDescription = async () => {
    if (!form.title.trim()) {
      return toast({ title: 'Enter a skill title first', type: 'error' });
    }
    setAiGenerating(true);
    try {
      const res = await api.post('/ai/skill-description', form);
      setForm((prev) => ({ ...prev, description: res.data.data.description }));
      toast({ title: 'AI description generated!', type: 'success' });
    } catch (err) {
      toast({ title: 'AI error', description: err.message, type: 'error' });
    } finally {
      setAiGenerating(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
        await api.put(`/skills/${editingId}`, form);
        toast({ title: 'Skill updated', type: 'success' });
      } else {
        await api.post('/skills', form);
        toast({ title: 'Skill added to your profile', type: 'success' });
      }
      setDialogOpen(false);
      loadSkills();
      refreshUser();
    } catch (err) {
      toast({ title: 'Save failed', description: err.message, type: 'error' });
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/skills/${id}`);
      toast({ title: 'Skill deleted', type: 'success' });
      loadSkills();
    } catch (err) {
      toast({ title: 'Delete failed', description: err.message, type: 'error' });
    }
  };

  return (
    <AppLayout title="My Skills">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900">Manage Teaching & Learning Skills</h2>
            <p className="text-sm text-slate-500">
              Keep your teaching offerings and learning interests up to date for accurate peer matching.
            </p>
          </div>
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" /> Add Skill
          </Button>
        </div>

        {loading ? (
          <Card className="h-40 animate-pulse bg-slate-100" />
        ) : skills.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="No skills listed yet"
            description="Add skills you can teach and skills you want to learn so SkillSwap can match you."
            action={<Button onClick={openCreate}>Add Your First Skill</Button>}
          />
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {skills.map((skill) => (
              <Card key={skill._id} className="p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant={skill.type === 'teach' ? 'indigo' : 'purple'}>
                      {skill.type === 'teach' ? 'Teaching' : 'Learning Interest'}
                    </Badge>
                    <Badge variant="slate">{skill.proficiency}</Badge>
                  </div>
                  <h3 className="mt-3 text-lg font-bold text-slate-900">{skill.title}</h3>
                  <p className="mt-1.5 text-sm text-slate-600 line-clamp-3">{skill.description}</p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-xs text-slate-500">{skill.category}</span>
                  <div className="flex gap-1.5">
                    <Button size="sm" variant="ghost" onClick={() => openEdit(skill)}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button size="sm" variant="ghost" className="text-rose-600 hover:bg-rose-50" onClick={() => handleDelete(skill._id)}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}

        <Dialog
          open={dialogOpen}
          onClose={() => setDialogOpen(false)}
          title={editingId ? 'Edit Skill' : 'Add New Skill'}
        >
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <Label>Skill Title</Label>
              <Input
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g., Python Data Structures, UI/UX Design"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Type</Label>
                <Select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                  <option value="teach">I Can Teach</option>
                  <option value="learn">I Want to Learn</option>
                </Select>
              </div>
              <div>
                <Label>Proficiency Level</Label>
                <Select
                  value={form.proficiency}
                  onChange={(e) => setForm({ ...form, proficiency: e.target.value })}
                >
                  <option value="Beginner">Beginner</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                  <option value="Expert">Expert</option>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Category</Label>
                <Select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </Select>
              </div>
              <div>
                <Label>Mode</Label>
                <Select value={form.mode} onChange={(e) => setForm({ ...form, mode: e.target.value })}>
                  <option value="both">Online & Offline</option>
                  <option value="online">Online Only</option>
                  <option value="offline">Offline / Campus</option>
                </Select>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <Label className="mb-0">Description</Label>
                <button
                  type="button"
                  onClick={handleGenerateDescription}
                  disabled={aiGenerating}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {aiGenerating ? 'Generating...' : 'AI Draft Description'}
                </button>
              </div>
              <Textarea
                required
                rows={4}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Describe topics, experience, or learning goals..."
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button type="submit">{editingId ? 'Save Changes' : 'Create Skill'}</Button>
            </div>
          </form>
        </Dialog>
      </div>
    </AppLayout>
  );
}
