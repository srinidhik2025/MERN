import React, { useState } from 'react';
import { Bot, Sparkles, Compass, Target, MessageCircleQuestion } from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import { AppLayout } from '../components/layout/AppLayout';
import { Badge, Button, Card, Input, Label, MarkdownLite, Select, Tabs, Textarea } from '../components/ui';

export default function AIAssistantPage() {
  const { toast } = useToast();
  const [tab, setTab] = useState('path');
  const [loading, setLoading] = useState(false);
  const [output, setOutput] = useState('');
  const [provider, setProvider] = useState('');

  // Path & Objectives state
  const [skill, setSkill] = useState('UI/UX Design');
  const [level, setLevel] = useState('Beginner');
  const [weeks, setWeeks] = useState(4);
  const [goal, setGoal] = useState('');

  // Q&A state
  const [question, setQuestion] = useState('');

  const runAction = async (fn) => {
    setLoading(true);
    try {
      const res = await fn();
      setProvider(res.data.data.provider || 'skillswap-engine');
      return res.data.data;
    } catch (err) {
      toast({ title: 'AI request failed', description: err.message, type: 'error' });
      return null;
    } finally {
      setLoading(false);
    }
  };

  const handleGeneratePath = async (e) => {
    e.preventDefault();
    const data = await runAction(() => api.post('/ai/learning-path', { skill, level, weeks, goal }));
    if (data) setOutput(data.learningPath);
  };

  const handleGenerateObjectives = async () => {
    const data = await runAction(() => api.post('/ai/learning-objectives', { skill, level }));
    if (data) setOutput(data.objectives);
  };

  const handleRecommendSkills = async () => {
    const data = await runAction(() => api.get('/ai/recommend-skills'));
    if (data) setOutput(data.recommendations);
  };

  const handleAskTutor = async (e) => {
    e.preventDefault();
    if (!question.trim()) return;
    const data = await runAction(() => api.post('/ai/ask', { question }));
    if (data) setOutput(data.answer);
  };

  return (
    <AppLayout title="AI Learning Assistant">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900">AI Learning Copilot</h2>
            <p className="text-sm text-slate-500">
              All prompts are routed securely through our rate-limited backend AI proxy.
            </p>
          </div>
          <Tabs
            tabs={[
              { id: 'path', label: 'Learning Path' },
              { id: 'recommend', label: 'Skill Recommendations' },
              { id: 'tutor', label: 'Ask AI Tutor' },
            ]}
            activeTab={tab}
            onChange={(t) => {
              setTab(t);
              setOutput('');
            }}
          />
        </div>

        <div className="grid lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-5 p-6 h-fit">
            {tab === 'path' && (
              <form onSubmit={handleGeneratePath} className="space-y-4">
                <div>
                  <Label>Target Skill</Label>
                  <Input required value={skill} onChange={(e) => setSkill(e.target.value)} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Current Level</Label>
                    <Select value={level} onChange={(e) => setLevel(e.target.value)}>
                      <option>Beginner</option>
                      <option>Intermediate</option>
                      <option>Advanced</option>
                    </Select>
                  </div>
                  <div>
                    <Label>Duration (Weeks)</Label>
                    <Input type="number" min={2} max={12} value={weeks} onChange={(e) => setWeeks(e.target.value)} />
                  </div>
                </div>
                <div>
                  <Label>Personal Learning Goal</Label>
                  <Textarea rows={2} value={goal} onChange={(e) => setGoal(e.target.value)} placeholder="Build a SaaS portfolio..." />
                </div>
                <div className="flex flex-col gap-2">
                  <Button type="submit" disabled={loading}>
                    <Compass className="h-4 w-4" />
                    {loading ? 'Generating...' : 'Generate Learning Path'}
                  </Button>
                  <Button type="button" variant="outline" disabled={loading} onClick={handleGenerateObjectives}>
                    <Target className="h-4 w-4" /> Generate SMART Objectives
                  </Button>
                </div>
              </form>
            )}

            {tab === 'recommend' && (
              <div className="space-y-4">
                <p className="text-sm text-slate-600">
                  Analyze your current teaching skills, learning goals, and active SkillSwap catalog to discover high-leverage complementary skills.
                </p>
                <Button className="w-full" onClick={handleRecommendSkills} disabled={loading}>
                  <Sparkles className="h-4 w-4" />
                  {loading ? 'Analyzing profile...' : 'Generate Personalized Skill Recommendations'}
                </Button>
              </div>
            )}

            {tab === 'tutor' && (
              <form onSubmit={handleAskTutor} className="space-y-4">
                <div>
                  <Label>Ask Any Technical or Learning Question</Label>
                  <Textarea
                    required
                    rows={4}
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    placeholder="e.g., How does Pinecone namespace tenant isolation prevent cross-user data leaks?"
                  />
                </div>
                <Button type="submit" className="w-full" disabled={loading}>
                  <MessageCircleQuestion className="h-4 w-4" />
                  {loading ? 'Thinking...' : 'Ask AI Tutor'}
                </Button>
              </form>
            )}
          </Card>

          <Card className="lg:col-span-7 p-6 min-h-[360px]">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2 font-bold text-slate-900">
                <Bot className="h-5 w-5 text-indigo-600" /> AI Output
              </div>
              {provider && <Badge variant="violet">Engine: {provider}</Badge>}
            </div>

            {output ? (
              <MarkdownLite content={output} />
            ) : (
              <div className="h-56 flex items-center justify-center text-sm text-slate-400 text-center">
                Run an AI workflow on the left to generate structured learning paths, objectives, or explanations.
              </div>
            )}
          </Card>
        </div>
      </div>
    </AppLayout>
  );
}
