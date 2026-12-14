import React, { useEffect, useRef, useState } from 'react';
import { Send, MessageSquare } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { useToast } from '../context/ToastContext';
import { AppLayout } from '../components/layout/AppLayout';
import { Avatar, Button, Card, EmptyState, Input } from '../components/ui';

export default function MessagesPage() {
  const { user } = useAuth();
  const { socket, onlineUsers = [] } = useSocket() || {};
  const { toast } = useToast();

  const [conversations, setConversations] = useState([]);
  const [activeConvo, setActiveConvo] = useState(null);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [typingUser, setTypingUser] = useState('');
  const bottomRef = useRef(null);

  const loadConversations = async () => {
    try {
      const res = await api.get('/chat/conversations');
      const list = res.data.data.conversations || [];
      setConversations(list);
      if (list[0] && !activeConvo) {
        setActiveConvo(list[0]);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadConversations();
  }, []);

  useEffect(() => {
    if (!activeConvo) return;
    api.get(`/chat/conversations/${activeConvo._id}/messages`).then((res) => {
      setMessages(res.data.data.messages || []);
    });

    if (socket) {
      socket.emit('chat:join', activeConvo._id);
      return () => socket.emit('chat:leave', activeConvo._id);
    }
  }, [activeConvo?._id, socket]);

  useEffect(() => {
    if (!socket) return;

    const handleNewMessage = (msg) => {
      if (String(msg.conversation) === String(activeConvo?._id)) {
        setMessages((prev) => (prev.some((m) => m._id === msg._id) ? prev : [...prev, msg]));
      }
      loadConversations();
    };

    const handleTyping = ({ conversationId, userId, fullName, isTyping }) => {
      if (conversationId === activeConvo?._id && userId !== user?._id) {
        setTypingUser(isTyping ? `${fullName} is typing...` : '');
      }
    };

    socket.on('chat:message', handleNewMessage);
    socket.on('chat:typing', handleTyping);
    return () => {
      socket.off('chat:message', handleNewMessage);
      socket.off('chat:typing', handleTyping);
    };
  }, [socket, activeConvo?._id, user?._id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!draft.trim() || !activeConvo) return;
    const text = draft.trim();
    setDraft('');
    if (socket) socket.emit('chat:typing', { conversationId: activeConvo._id, isTyping: false });
    try {
      const res = await api.post(`/chat/conversations/${activeConvo._id}/messages`, { content: text });
      const msg = res.data.data.message;
      setMessages((prev) => (prev.some((m) => m._id === msg._id) ? prev : [...prev, msg]));
      loadConversations();
    } catch (err) {
      toast({ title: 'Message failed', description: err.message, type: 'error' });
    }
  };

  const handleTypingChange = (val) => {
    setDraft(val);
    if (socket && activeConvo) {
      socket.emit('chat:typing', { conversationId: activeConvo._id, isTyping: Boolean(val.trim()) });
    }
  };

  const getPartner = (convo) =>
    convo?.participants?.find((p) => String(p._id) !== String(user?._id)) || convo?.participants?.[0];

  return (
    <AppLayout title="Messages">
      {conversations.length === 0 ? (
        <EmptyState
          icon={MessageSquare}
          title="No conversations yet"
          description="Send a message from My Matches or Skill Details to start chatting in real time."
        />
      ) : (
        <div className="grid lg:grid-cols-12 gap-4 h-[74vh]">
          {/* Conversations Sidebar */}
          <Card className="lg:col-span-4 flex flex-col overflow-hidden">
            <div className="p-4 border-b border-slate-100 font-bold text-slate-900">
              Conversations ({conversations.length})
            </div>
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
              {conversations.map((c) => {
                const partner = getPartner(c);
                const isOnline = onlineUsers.includes(String(partner?._id));
                const unread = c.unreadCounts?.[String(user?._id)] || 0;
                const selected = activeConvo?._id === c._id;

                return (
                  <button
                    key={c._id}
                    onClick={() => setActiveConvo(c)}
                    className={`w-full flex items-center gap-3 p-4 text-left transition ${
                      selected ? 'bg-indigo-50/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <Avatar name={partner?.fullName} src={partner?.avatar?.url} online={isOnline} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between">
                        <p className="font-semibold text-sm text-slate-900 truncate">{partner?.fullName}</p>
                        {unread > 0 && (
                          <span className="rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-bold text-white">
                            {unread}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 truncate mt-0.5">
                        {c.lastMessageText || 'Start a conversation...'}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </Card>

          {/* Active Chat Window */}
          <Card className="lg:col-span-8 flex flex-col overflow-hidden">
            {activeConvo ? (
              <>
                <div className="flex items-center justify-between border-b border-slate-100 p-4">
                  <div className="flex items-center gap-3">
                    {(() => {
                      const p = getPartner(activeConvo);
                      const isOnline = onlineUsers.includes(String(p?._id));
                      return (
                        <>
                          <Avatar name={p?.fullName} src={p?.avatar?.url} online={isOnline} />
                          <div>
                            <p className="font-bold text-slate-900">{p?.fullName}</p>
                            <p className="text-xs text-slate-500">
                              {isOnline ? 'Online now' : 'Offline'}
                            </p>
                          </div>
                        </>
                      );
                    })()}
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/50">
                  {messages.map((m) => {
                    const isMine = String(m.sender?._id || m.sender) === String(user?._id);
                    return (
                      <div key={m._id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                        <div
                          className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-sm shadow-sm ${
                            isMine
                              ? 'bg-indigo-600 text-white rounded-br-sm'
                              : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm'
                          }`}
                        >
                          <p className="whitespace-pre-wrap">{m.content}</p>
                          <p className={`text-[10px] mt-1 ${isMine ? 'text-indigo-100' : 'text-slate-400'}`}>
                            {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                  <div ref={bottomRef} />
                </div>

                {typingUser && (
                  <p className="px-4 py-1 text-xs italic text-indigo-600 bg-slate-50">{typingUser}</p>
                )}

                <form onSubmit={handleSend} className="border-t border-slate-100 p-3 flex gap-2 bg-white">
                  <Input
                    value={draft}
                    onChange={(e) => handleTypingChange(e.target.value)}
                    placeholder="Type a message..."
                  />
                  <Button type="submit">
                    <Send className="h-4 w-4" />
                  </Button>
                </form>
              </>
            ) : null}
          </Card>
        </div>
      )}
    </AppLayout>
  );
}
