import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeftRight, Check, X, Ban, CheckCircle2, Calendar } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { AppLayout } from '../components/layout/AppLayout';
import { Avatar, Badge, Button, Card, EmptyState, Tabs } from '../components/ui';

export default function ExchangeRequestsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [tab, setTab] = useState('received');
  const [requests, setRequests] = useState([]);
  const [exchanges, setExchanges] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const [reqRes, exRes] = await Promise.all([
        api.get('/exchanges/requests'),
        api.get('/exchanges'),
      ]);
      setRequests(reqRes.data.data.requests || []);
      setExchanges(exRes.data.data.exchanges || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleRespond = async (id, action) => {
    try {
      await api.patch(`/exchanges/requests/${id}/respond`, { action });
      toast({
        title: action === 'accept' ? 'Exchange accepted! You can now book sessions.' : 'Request declined',
        type: 'success',
      });
      loadData();
    } catch (err) {
      toast({ title: 'Action failed', description: err.message, type: 'error' });
    }
  };

  const handleCancel = async (id) => {
    try {
      await api.patch(`/exchanges/requests/${id}/cancel`);
      toast({ title: 'Request cancelled', type: 'info' });
      loadData();
    } catch (err) {
      toast({ title: 'Error', description: err.message, type: 'error' });
    }
  };

  const handleCompleteExchange = async (exchangeId) => {
    try {
      await api.patch(`/exchanges/${exchangeId}/complete`);
      toast({ title: 'Exchange marked completed!', type: 'success' });
      loadData();
    } catch (err) {
      toast({ title: 'Error', description: err.message, type: 'error' });
    }
  };

  const received = requests.filter((r) => String(r.recipient?._id) === String(user?._id) && r.status === 'pending');
  const sent = requests.filter((r) => String(r.sender?._id) === String(user?._id) && r.status === 'pending');
  const history = requests.filter((r) => r.status !== 'pending');

  const statusBadge = (status) => {
    const map = {
      pending: 'amber',
      accepted: 'emerald',
      completed: 'indigo',
      rejected: 'rose',
      cancelled: 'slate',
      active: 'emerald',
    };
    return <Badge variant={map[status] || 'slate'}>{status}</Badge>;
  };

  const listToRender = tab === 'received' ? received : tab === 'sent' ? sent : history;

  return (
    <AppLayout title="Exchange Requests">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900">Skill Exchange Requests</h2>
            <p className="text-sm text-slate-500">Manage incoming proposals, sent invitations, and active exchanges.</p>
          </div>
          <Tabs
            tabs={[
              { id: 'received', label: `Received (${received.length})` },
              { id: 'sent', label: `Sent (${sent.length})` },
              { id: 'history', label: `History (${history.length})` },
              { id: 'exchanges', label: `Exchanges (${exchanges.length})` },
            ]}
            activeTab={tab}
            onChange={setTab}
          />
        </div>

        {loading ? (
          <Card className="h-40 animate-pulse bg-slate-100" />
        ) : tab === 'exchanges' ? (
          exchanges.length === 0 ? (
            <EmptyState
              icon={ArrowLeftRight}
              title="No active exchanges yet"
              description="Accept an exchange request or send one from My Matches."
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {exchanges.map((ex) => {
                const partner = String(ex.initiator?._id) === String(user?._id) ? ex.partner : ex.initiator;
                return (
                  <Card key={ex._id} className="p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Avatar name={partner?.fullName} src={partner?.avatar?.url} />
                        <div>
                          <h3 className="font-bold text-slate-900">{partner?.fullName}</h3>
                          <p className="text-xs text-slate-500">
                            {ex.initiatorTeaches} ↔ {ex.partnerTeaches}
                          </p>
                        </div>
                      </div>
                      {statusBadge(ex.status)}
                    </div>
                    <div className="flex gap-2">
                      <Link to="/sessions" className="flex-1">
                        <Button size="sm" variant="outline" className="w-full">
                          <Calendar className="h-4 w-4" /> Book Session
                        </Button>
                      </Link>
                      {ex.status === 'active' && (
                        <Button size="sm" variant="success" onClick={() => handleCompleteExchange(ex._id)}>
                          <CheckCircle2 className="h-4 w-4" /> Mark Completed
                        </Button>
                      )}
                    </div>
                  </Card>
                );
              })}
            </div>
          )
        ) : listToRender.length === 0 ? (
          <EmptyState
            icon={ArrowLeftRight}
            title={`No ${tab} requests`}
            description="Visit My Matches or Discover Skills to propose a new peer skill exchange."
          />
        ) : (
          <div className="space-y-3">
            {listToRender.map((req) => {
              const isIncoming = String(req.recipient?._id) === String(user?._id);
              const peer = isIncoming ? req.sender : req.recipient;
              return (
                <Card key={req._id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3.5">
                    <Avatar name={peer?.fullName} src={peer?.avatar?.url} />
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-bold text-slate-900">{peer?.fullName}</p>
                        {statusBadge(req.status)}
                      </div>
                      <p className="text-sm font-medium text-indigo-700 mt-0.5">
                        {isIncoming
                          ? `Offers ${req.offeredSkill} ↔ Wants ${req.requestedSkill}`
                          : `You offer ${req.offeredSkill} ↔ Want ${req.requestedSkill}`}
                      </p>
                      {req.message && <p className="text-xs text-slate-500 mt-1">{req.message}</p>}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {isIncoming && req.status === 'pending' && (
                      <>
                        <Button size="sm" variant="success" onClick={() => handleRespond(req._id, 'accept')}>
                          <Check className="h-4 w-4" /> Accept
                        </Button>
                        <Button size="sm" variant="danger" onClick={() => handleRespond(req._id, 'reject')}>
                          <X className="h-4 w-4" /> Reject
                        </Button>
                      </>
                    )}
                    {!isIncoming && req.status === 'pending' && (
                      <Button size="sm" variant="outline" onClick={() => handleCancel(req._id)}>
                        <Ban className="h-4 w-4" /> Cancel
                      </Button>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
