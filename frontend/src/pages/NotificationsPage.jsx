import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck } from 'lucide-react';
import api from '../services/api';
import { useSocket } from '../context/SocketContext';
import { AppLayout } from '../components/layout/AppLayout';
import { Badge, Button, Card, EmptyState } from '../components/ui';

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const socketCtx = useSocket();
  const navigate = useNavigate();

  const loadNotifications = async () => {
    setLoading(true);
    try {
      const res = await api.get('/notifications');
      setNotifications(res.data.data.notifications || []);
      socketCtx?.setUnreadNotifications(res.data.data.unreadCount || 0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const markRead = async (n) => {
    if (!n.isRead) {
      await api.patch(`/notifications/${n._id}/read`);
      loadNotifications();
    }
    if (n.link) navigate(n.link);
  };

  const markAllRead = async () => {
    await api.patch('/notifications/read-all');
    loadNotifications();
  };

  return (
    <AppLayout title="Notifications">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900">Activity & Alerts</h2>
            <p className="text-sm text-slate-500">Real-time updates on requests, messages, sessions, and reviews.</p>
          </div>
          <Button variant="outline" size="sm" onClick={markAllRead}>
            <CheckCheck className="h-4 w-4" /> Mark All Read
          </Button>
        </div>

        {loading ? (
          <Card className="h-40 animate-pulse bg-slate-100" />
        ) : notifications.length === 0 ? (
          <EmptyState
            icon={Bell}
            title="You're all caught up"
            description="New exchange requests, messages, and session reminders will appear here."
          />
        ) : (
          <div className="space-y-2.5">
            {notifications.map((n) => (
              <Card
                key={n._id}
                onClick={() => markRead(n)}
                className={`p-4 cursor-pointer transition hover:border-indigo-300 flex items-start justify-between gap-4 ${
                  !n.isRead ? 'bg-indigo-50/40 border-indigo-200' : ''
                }`}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-bold text-sm text-slate-900">{n.title}</p>
                    {!n.isRead && <Badge variant="indigo">New</Badge>}
                  </div>
                  <p className="text-sm text-slate-600 mt-0.5">{n.message}</p>
                  <p className="text-xs text-slate-400 mt-1">{new Date(n.createdAt).toLocaleString()}</p>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
