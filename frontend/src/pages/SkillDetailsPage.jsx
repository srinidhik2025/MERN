import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { MapPin, Star, ArrowLeftRight, MessageSquare, Flag, Clock, ArrowLeft } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { AppLayout } from '../components/layout/AppLayout';
import { PublicNavbar } from '../components/layout/PublicNavbar';
import { Avatar, Badge, Button, Card, Dialog, Input, Label, Textarea } from '../components/ui';

export default function SkillDetailsPage() {
  const { id } = useParams();
  const { isAuthenticated, user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const [requestOpen, setRequestOpen] = useState(false);
  const [offeredSkill, setOfferedSkill] = useState('');
  const [message, setMessage] = useState('');

  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reportDetails, setReportDetails] = useState('');

  useEffect(() => {
    api
      .get(`/skills/${id}`)
      .then((res) => {
        setData(res.data.data);
        if (user?.skillsToTeach?.[0]?.name) {
          setOfferedSkill(user.skillsToTeach[0].name);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id, user]);

  const handleSendRequest = async (e) => {
    e.preventDefault();
    try {
      await api.post('/exchanges/requests', {
        recipientId: data.skill.owner._id,
        offeredSkill: offeredSkill || 'General Peer Mentoring',
        requestedSkill: data.skill.title,
        requestedSkillRef: data.skill._id,
        message,
      });
      toast({ title: 'Exchange request sent!', type: 'success' });
      setRequestOpen(false);
    } catch (err) {
      toast({ title: 'Could not send request', description: err.message, type: 'error' });
    }
  };

  const handleStartChat = async () => {
    if (!isAuthenticated) return navigate('/login');
    try {
      await api.post('/chat/conversations', { partnerId: data.skill.owner._id });
      navigate('/messages');
    } catch (err) {
      toast({ title: 'Error', description: err.message, type: 'error' });
    }
  };

  const handleReport = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/reports', {
        targetType: 'skill',
        targetId: data.skill._id,
        reason: reportReason,
        details: reportDetails,
      });
      toast({ title: 'Report submitted to moderators', type: 'success' });
      setReportOpen(false);
    } catch (err) {
      toast({ title: 'Report failed', description: err.message, type: 'error' });
    }
  };

  const inner = loading ? (
    <Card className="p-8 animate-pulse h-64 bg-slate-100" />
  ) : !data?.skill ? (
    <Card className="p-8 text-center">Skill not found.</Card>
  ) : (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" onClick={() => navigate(-1)}>
        <ArrowLeft className="h-4 w-4" /> Back
      </Button>

      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Badge variant={data.skill.type === 'teach' ? 'indigo' : 'purple'}>
                {data.skill.type === 'teach' ? 'Available to Teach' : 'Looking to Learn'}
              </Badge>
              <Badge variant="violet">{data.skill.category}</Badge>
              <Badge variant="slate">{data.skill.proficiency}</Badge>
            </div>
            {isAuthenticated && (
              <button
                onClick={() => setReportOpen(true)}
                className="text-xs text-slate-400 hover:text-rose-600 flex items-center gap-1"
              >
                <Flag className="h-3.5 w-3.5" /> Report
              </button>
            )}
          </div>

          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">{data.skill.title}</h2>
            <p className="mt-3 text-slate-600 leading-relaxed whitespace-pre-line">
              {data.skill.description}
            </p>
          </div>

          <div className="flex flex-wrap gap-4 pt-3 border-t border-slate-100 text-sm text-slate-600">
            <span className="flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-indigo-500" /> {data.skill.location || 'Remote'}
            </span>
            <span className="flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-indigo-500" /> Mode: {data.skill.mode}
            </span>
          </div>

          {data.reviews?.length > 0 && (
            <div className="pt-5 border-t border-slate-100">
              <h3 className="font-bold text-slate-900 mb-3">Partner Feedback & Reviews</h3>
              <div className="space-y-3">
                {data.reviews.map((rev) => (
                  <div key={rev._id} className="rounded-xl bg-slate-50 p-4 border border-slate-100">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-sm text-slate-800">{rev.reviewer?.fullName}</span>
                      <span className="text-xs font-bold text-amber-600 flex items-center gap-1">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> {rev.rating}/5
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm text-slate-600">{rev.comment}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>

        <Card className="p-6 space-y-5 h-fit">
          <div className="flex items-center gap-3.5">
            <Avatar name={data.skill.owner?.fullName} src={data.skill.owner?.avatar?.url} size="lg" />
            <div>
              <h3 className="font-bold text-slate-900">{data.skill.owner?.fullName}</h3>
              <p className="text-xs text-slate-500">{data.skill.owner?.college || data.skill.owner?.location}</p>
              <p className="text-xs text-amber-600 font-semibold mt-1 flex items-center gap-1">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                {data.skill.owner?.averageRating ? data.skill.owner.averageRating.toFixed(1) : '5.0'} ({data.skill.owner?.reviewCount || 0} reviews)
              </p>
            </div>
          </div>

          <p className="text-sm text-slate-600">{data.skill.owner?.bio}</p>

          {String(user?._id) !== String(data.skill.owner?._id) && (
            <div className="space-y-2.5 pt-2">
              <Button
                className="w-full"
                onClick={() => (isAuthenticated ? setRequestOpen(true) : navigate('/login'))}
              >
                <ArrowLeftRight className="h-4 w-4" /> Send Exchange Request
              </Button>
              <Button variant="outline" className="w-full" onClick={handleStartChat}>
                <MessageSquare className="h-4 w-4" /> Message Provider
              </Button>
            </div>
          )}
        </Card>
      </div>

      <Dialog open={requestOpen} onClose={() => setRequestOpen(false)} title="Send Skill Exchange Request">
        <form onSubmit={handleSendRequest} className="space-y-4">
          <div>
            <Label>Skill You Will Teach in Return</Label>
            <Input
              required
              value={offeredSkill}
              onChange={(e) => setOfferedSkill(e.target.value)}
              placeholder="e.g., Python, React, Public Speaking"
            />
          </div>
          <div>
            <Label>Message to {data.skill.owner?.fullName}</Label>
            <Textarea
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Introduce yourself and suggest preferred session times..."
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setRequestOpen(false)}>Cancel</Button>
            <Button type="submit">Send Request</Button>
          </div>
        </form>
      </Dialog>

      <Dialog open={reportOpen} onClose={() => setReportOpen(false)} title="Report Listing">
        <form onSubmit={handleReport} className="space-y-4">
          <div>
            <Label>Reason</Label>
            <Input required value={reportReason} onChange={(e) => setReportReason(e.target.value)} placeholder="Spam, misleading info..." />
          </div>
          <div>
            <Label>Details</Label>
            <Textarea rows={3} value={reportDetails} onChange={(e) => setReportDetails(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setReportOpen(false)}>Cancel</Button>
            <Button type="submit" variant="danger">Submit Report</Button>
          </div>
        </form>
      </Dialog>
    </div>
  );

  return isAuthenticated ? (
    <AppLayout title="Skill Details">{inner}</AppLayout>
  ) : (
    <div className="min-h-screen bg-slate-50">
      <PublicNavbar />
      <main className="mx-auto max-w-6xl px-4 py-8">{inner}</main>
    </div>
  );
}
