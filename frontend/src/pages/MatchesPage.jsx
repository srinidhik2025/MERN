import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles, ArrowLeftRight, MessageSquare, Bot, CheckCircle2, Star } from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import { AppLayout } from '../components/layout/AppLayout';
import { Avatar, Badge, Button, Card, Dialog, EmptyState, Input, Label, MarkdownLite, Textarea } from '../components/ui';

export default function MatchesPage() {
  const [matches, setMatches] = useState([]);
  const [mutualOnly, setMutualOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [aiAdvice, setAiAdvice] = useState('');
  const [loadingAdvice, setLoadingAdvice] = useState(false);

  const [selectedMatch, setSelectedMatch] = useState(null);
  const [offeredSkill, setOfferedSkill] = useState('');
  const [requestedSkill, setRequestedSkill] = useState('');
  const [message, setMessage] = useState('');

  const { toast } = useToast();
  const navigate = useNavigate();

  const loadMatches = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/matches?mutualOnly=${mutualOnly}`);
      setMatches(res.data.data.matches || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMatches();
  }, [mutualOnly]);

  const handleLoadAdvice = async () => {
    setLoadingAdvice(true);
    try {
      const res = await api.get('/matches/advice');
      setAiAdvice(res.data.data.aiAdvice);
    } catch (err) {
      toast({ title: 'AI Advice Error', description: err.message, type: 'error' });
    } finally {
      setLoadingAdvice(false);
    }
  };

  const openRequestModal = (match) => {
    setSelectedMatch(match);
    setOfferedSkill(match.iCanTeachThem[0] || match.partner.skillsToLearn?.[0]?.name || 'Python');
    setRequestedSkill(match.theyCanTeachMe[0] || match.partner.skillsToTeach?.[0]?.name || 'UI/UX Design');
    setMessage(`Hi ${match.partner.fullName.split(' ')[0]}! We have a ${match.compatibilityScore}% compatibility match on SkillSwap. Let's exchange skills!`);
  };

  const sendRequest = async (e) => {
    e.preventDefault();
    try {
      await api.post('/exchanges/requests', {
        recipientId: selectedMatch.partner._id,
        offeredSkill,
        requestedSkill,
        message,
      });
      toast({ title: 'Exchange request sent!', type: 'success' });
      setSelectedMatch(null);
    } catch (err) {
      toast({ title: 'Request failed', description: err.message, type: 'error' });
    }
  };

  const startChat = async (partnerId) => {
    try {
      await api.post('/chat/conversations', { partnerId });
      navigate('/messages');
    } catch (err) {
      toast({ title: 'Chat error', description: err.message, type: 'error' });
    }
  };

  return (
    <AppLayout title="My Matches">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900">Intelligent Skill Matches</h2>
            <p className="text-sm text-slate-500">
              Real algorithmic pairing comparing teaching skills, learning goals, availability, and campus proximity.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant={mutualOnly ? 'primary' : 'outline'}
              size="sm"
              onClick={() => setMutualOnly(!mutualOnly)}
            >
              {mutualOnly ? 'Showing Mutual Only' : 'Filter Mutual Matches'}
            </Button>
            <Button variant="secondary" size="sm" onClick={handleLoadAdvice} disabled={loadingAdvice}>
              <Bot className="h-4 w-4" />
              {loadingAdvice ? 'Analyzing...' : 'AI Partner Strategy'}
            </Button>
          </div>
        </div>

        {aiAdvice && (
          <Card className="p-5 border-indigo-200 bg-indigo-50/40">
            <div className="flex items-center gap-2 text-indigo-700 font-bold mb-2">
              <Sparkles className="h-4 w-4" /> AI Recommended Learning Strategy
            </div>
            <MarkdownLite content={aiAdvice} />
          </Card>
        )}

        {loading ? (
          <Card className="h-48 animate-pulse bg-slate-100" />
        ) : matches.length === 0 ? (
          <EmptyState
            icon={Sparkles}
            title="No matches found yet"
            description="Add your teaching skills and learning goals in My Skills or My Profile to discover compatible partners."
          />
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {matches.map((m) => (
              <Card key={m.partner._id} hover className="p-6 flex flex-col justify-between">
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3.5">
                      <Avatar name={m.partner.fullName} src={m.partner.avatar?.url} size="lg" />
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-lg font-bold text-slate-900">{m.partner.fullName}</h3>
                          {m.isMutualMatch && <Badge variant="emerald">Mutual Match</Badge>}
                        </div>
                        <p className="text-xs text-slate-500">{m.partner.college || m.partner.location || 'Community Peer'}</p>
                        <p className="text-xs text-amber-600 font-semibold mt-0.5 flex items-center gap-1">
                          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                          {m.partner.averageRating ? m.partner.averageRating.toFixed(1) : 'New'} ({m.partner.reviewCount || 0} reviews)
                        </p>
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="inline-flex items-center justify-center rounded-2xl bg-indigo-50 px-3 py-1.5 text-lg font-extrabold text-indigo-700">
                        {m.compatibilityScore}%
                      </span>
                      <p className="text-[10px] font-medium text-slate-400 uppercase mt-0.5">Match Score</p>
                    </div>
                  </div>

                  {/* Match Explanations */}
                  <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-100 space-y-1.5">
                    {m.explanations.map((exp, idx) => (
                      <div key={idx} className="flex items-start gap-2 text-xs text-slate-700">
                        <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                        <span>{exp}</span>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {(m.partner.skillsToTeach || []).slice(0, 3).map((s, i) => (
                      <Badge key={i} variant="indigo">Teaches: {s.name}</Badge>
                    ))}
                    {(m.partner.skillsToLearn || []).slice(0, 3).map((s, i) => (
                      <Badge key={i} variant="purple">Wants: {s.name}</Badge>
                    ))}
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 flex gap-2.5">
                  <Button className="flex-1" size="sm" onClick={() => openRequestModal(m)}>
                    <ArrowLeftRight className="h-4 w-4" /> Send Exchange Request
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => startChat(m.partner._id)}>
                    <MessageSquare className="h-4 w-4" /> Chat
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}

        <Dialog
          open={Boolean(selectedMatch)}
          onClose={() => setSelectedMatch(null)}
          title={`Propose Exchange with ${selectedMatch?.partner?.fullName}`}
        >
          <form onSubmit={sendRequest} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>You Will Teach</Label>
                <Input required value={offeredSkill} onChange={(e) => setOfferedSkill(e.target.value)} />
              </div>
              <div>
                <Label>You Want to Learn</Label>
                <Input required value={requestedSkill} onChange={(e) => setRequestedSkill(e.target.value)} />
              </div>
            </div>
            <div>
              <Label>Personal Message</Label>
              <Textarea rows={3} value={message} onChange={(e) => setMessage(e.target.value)} />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setSelectedMatch(null)}>Cancel</Button>
              <Button type="submit">Send Request</Button>
            </div>
          </form>
        </Dialog>
      </div>
    </AppLayout>
  );
}
