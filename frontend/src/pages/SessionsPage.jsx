import React, { useEffect, useState } from 'react';
import { Calendar, Clock, Video, MapPin, Plus, RefreshCw, CheckCircle2, XCircle, Star } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { AppLayout } from '../components/layout/AppLayout';
import { Badge, Button, Card, Dialog, EmptyState, Input, Label, Select, Tabs, Textarea } from '../components/ui';

export default function SessionsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [tab, setTab] = useState('upcoming');
  const [sessions, setSessions] = useState([]);
  const [exchanges, setExchanges] = useState([]);
  const [loading, setLoading] = useState(true);

  const [bookOpen, setBookOpen] = useState(false);
  const [bookForm, setBookForm] = useState({
    exchangeId: '',
    title: '',
    skillTopic: '',
    scheduledAt: '',
    durationMinutes: 60,
    mode: 'online',
    meetingLinkOrLocation: 'https://meet.google.com/',
    notes: '',
  });

  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [newDate, setNewDate] = useState('');
  const [rescheduleReason, setRescheduleReason] = useState('');

  const [reviewTarget, setReviewTarget] = useState(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const [sessRes, exRes] = await Promise.all([
        api.get(`/sessions?scope=${tab}`),
        api.get('/exchanges'),
      ]);
      setSessions(sessRes.data.data.sessions || []);
      const activeEx = (exRes.data.data.exchanges || []).filter((e) => e.status === 'active');
      setExchanges(activeEx);
      if (activeEx[0] && !bookForm.exchangeId) {
        setBookForm((p) => ({ ...p, exchangeId: activeEx[0]._id }));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [tab]);

  const handleBook = async (e) => {
    e.preventDefault();
    try {
      await api.post('/sessions', bookForm);
      toast({ title: 'Session booked!', type: 'success' });
      setBookOpen(false);
      loadData();
    } catch (err) {
      toast({ title: 'Booking failed', description: err.message, type: 'error' });
    }
  };

  const handleReschedule = async (e) => {
    e.preventDefault();
    try {
      await api.patch(`/sessions/${rescheduleTarget._id}/reschedule`, {
        scheduledAt: newDate,
        reason: rescheduleReason,
      });
      toast({ title: 'Session rescheduled', type: 'success' });
      setRescheduleTarget(null);
      loadData();
    } catch (err) {
      toast({ title: 'Reschedule failed', description: err.message, type: 'error' });
    }
  };

  const handleStatusChange = async (sessionId, status) => {
    try {
      await api.patch(`/sessions/${sessionId}/status`, { status });
      toast({ title: `Session marked as ${status}`, type: 'success' });
      loadData();
    } catch (err) {
      toast({ title: 'Error', description: err.message, type: 'error' });
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/reviews', {
        sessionId: reviewTarget._id,
        rating: Number(rating),
        comment,
        skillPracticed: reviewTarget.skillTopic,
      });
      toast({ title: 'Review submitted! Thank you.', type: 'success' });
      setReviewTarget(null);
      setComment('');
    } catch (err) {
      toast({ title: 'Review failed', description: err.message, type: 'error' });
    }
  };

  return (
    <AppLayout title="Learning Sessions">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900">Session Scheduler</h2>
            <p className="text-sm text-slate-500">
              Schedule 1-on-1 online or campus sessions with automatic conflict detection.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Tabs
              tabs={[
                { id: 'upcoming', label: 'Upcoming' },
                { id: 'history', label: 'History' },
                { id: 'all', label: 'All' },
              ]}
              activeTab={tab}
              onChange={setTab}
            />
            <Button onClick={() => setBookOpen(true)} disabled={exchanges.length === 0}>
              <Plus className="h-4 w-4" /> Book Session
            </Button>
          </div>
        </div>

        {loading ? (
          <Card className="h-40 animate-pulse bg-slate-100" />
        ) : sessions.length === 0 ? (
          <EmptyState
            icon={Calendar}
            title={`No ${tab} sessions`}
            description={
              exchanges.length === 0
                ? 'Accept a skill exchange request first to schedule sessions with your partner.'
                : 'Click Book Session to schedule your next peer learning meetup.'
            }
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {sessions.map((s) => {
              const partner =
                String(s.organizer?._id) === String(user?._id) ? s.participant : s.organizer;
              const statusColor =
                s.status === 'completed'
                  ? 'emerald'
                  : s.status === 'cancelled'
                  ? 'rose'
                  : s.status === 'rescheduled'
                  ? 'amber'
                  : 'indigo';

              return (
                <Card key={s._id} className="p-5 space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <Badge variant={statusColor}>{s.status}</Badge>
                        <Badge variant="violet">{s.mode}</Badge>
                      </div>
                      <h3 className="mt-2 text-lg font-bold text-slate-900">{s.title}</h3>
                      <p className="text-xs text-slate-500">
                        Topic: {s.skillTopic} • With <strong>{partner?.fullName}</strong>
                      </p>
                    </div>
                  </div>

                  <div className="space-y-1.5 text-sm text-slate-600 bg-slate-50 rounded-xl p-3">
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-indigo-500" />
                      <span>{new Date(s.scheduledAt).toLocaleString()} ({s.durationMinutes} min)</span>
                    </div>
                    {s.meetingLinkOrLocation && (
                      <div className="flex items-center gap-2">
                        {s.mode === 'online' ? (
                          <Video className="h-4 w-4 text-indigo-500" />
                        ) : (
                          <MapPin className="h-4 w-4 text-indigo-500" />
                        )}
                        <span className="truncate">{s.meetingLinkOrLocation}</span>
                      </div>
                    )}
                    {s.notes && <p className="text-xs text-slate-500 pt-1">{s.notes}</p>}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {['scheduled', 'rescheduled'].includes(s.status) && (
                      <>
                        <Button size="sm" variant="success" onClick={() => handleStatusChange(s._id, 'completed')}>
                          <CheckCircle2 className="h-3.5 w-3.5" /> Complete
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setRescheduleTarget(s);
                            setNewDate('');
                          }}
                        >
                          <RefreshCw className="h-3.5 w-3.5" /> Reschedule
                        </Button>
                        <Button size="sm" variant="ghost" className="text-rose-600" onClick={() => handleStatusChange(s._id, 'cancelled')}>
                          <XCircle className="h-3.5 w-3.5" /> Cancel
                        </Button>
                      </>
                    )}
                    {s.status === 'completed' && (
                      <Button size="sm" variant="secondary" onClick={() => setReviewTarget(s)}>
                        <Star className="h-3.5 w-3.5" /> Leave Review
                      </Button>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        )}

        {/* Book Session Dialog */}
        <Dialog open={bookOpen} onClose={() => setBookOpen(false)} title="Book Learning Session">
          <form onSubmit={handleBook} className="space-y-4">
            <div>
              <Label>Active Skill Exchange</Label>
              <Select
                value={bookForm.exchangeId}
                onChange={(e) => setBookForm({ ...bookForm, exchangeId: e.target.value })}
              >
                {exchanges.map((ex) => {
                  const p = String(ex.initiator?._id) === String(user?._id) ? ex.partner : ex.initiator;
                  return (
                    <option key={ex._id} value={ex._id}>
                      {p?.fullName} ({ex.initiatorTeaches} ↔ {ex.partnerTeaches})
                    </option>
                  );
                })}
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Session Title</Label>
                <Input
                  required
                  value={bookForm.title}
                  onChange={(e) => setBookForm({ ...bookForm, title: e.target.value })}
                  placeholder="Figma Wireframes Walkthrough"
                />
              </div>
              <div>
                <Label>Skill Topic</Label>
                <Input
                  required
                  value={bookForm.skillTopic}
                  onChange={(e) => setBookForm({ ...bookForm, skillTopic: e.target.value })}
                  placeholder="UI/UX Design"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Date & Time</Label>
                <Input
                  type="datetime-local"
                  required
                  value={bookForm.scheduledAt}
                  onChange={(e) => setBookForm({ ...bookForm, scheduledAt: e.target.value })}
                />
              </div>
              <div>
                <Label>Duration (minutes)</Label>
                <Select
                  value={bookForm.durationMinutes}
                  onChange={(e) => setBookForm({ ...bookForm, durationMinutes: Number(e.target.value) })}
                >
                  <option value={30}>30 minutes</option>
                  <option value={45}>45 minutes</option>
                  <option value={60}>60 minutes</option>
                  <option value={90}>90 minutes</option>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Mode</Label>
                <Select
                  value={bookForm.mode}
                  onChange={(e) => setBookForm({ ...bookForm, mode: e.target.value })}
                >
                  <option value="online">Online</option>
                  <option value="offline">Offline / Campus</option>
                </Select>
              </div>
              <div>
                <Label>{bookForm.mode === 'online' ? 'Meeting Link (Allowlisted)' : 'Campus Location'}</Label>
                <Input
                  value={bookForm.meetingLinkOrLocation}
                  onChange={(e) => setBookForm({ ...bookForm, meetingLinkOrLocation: e.target.value })}
                  placeholder="https://meet.google.com/..."
                />
              </div>
            </div>
            <div>
              <Label>Agenda / Notes</Label>
              <Textarea
                rows={2}
                value={bookForm.notes}
                onChange={(e) => setBookForm({ ...bookForm, notes: e.target.value })}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setBookOpen(false)}>Cancel</Button>
              <Button type="submit">Confirm Booking</Button>
            </div>
          </form>
        </Dialog>

        {/* Reschedule Dialog */}
        <Dialog open={Boolean(rescheduleTarget)} onClose={() => setRescheduleTarget(null)} title="Reschedule Session">
          <form onSubmit={handleReschedule} className="space-y-4">
            <div>
              <Label>New Date & Time</Label>
              <Input type="datetime-local" required value={newDate} onChange={(e) => setNewDate(e.target.value)} />
            </div>
            <div>
              <Label>Reason</Label>
              <Input value={rescheduleReason} onChange={(e) => setRescheduleReason(e.target.value)} placeholder="Schedule conflict" />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setRescheduleTarget(null)}>Cancel</Button>
              <Button type="submit">Save New Time</Button>
            </div>
          </form>
        </Dialog>

        {/* Review Dialog */}
        <Dialog open={Boolean(reviewTarget)} onClose={() => setReviewTarget(null)} title="Rate & Review Session">
          <form onSubmit={handleReviewSubmit} className="space-y-4">
            <div>
              <Label>Rating (1 - 5 Stars)</Label>
              <Select value={rating} onChange={(e) => setRating(e.target.value)}>
                <option value={5}>5 - Excellent</option>
                <option value={4}>4 - Very Good</option>
                <option value={3}>3 - Good</option>
                <option value={2}>2 - Fair</option>
                <option value={1}>1 - Needs Improvement</option>
              </Select>
            </div>
            <div>
              <Label>Feedback Comment</Label>
              <Textarea
                required
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share what went well during this peer learning session..."
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setReviewTarget(null)}>Cancel</Button>
              <Button type="submit">Submit Review</Button>
            </div>
          </form>
        </Dialog>
      </div>
    </AppLayout>
  );
}
