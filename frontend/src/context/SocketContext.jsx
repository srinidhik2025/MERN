import React, { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';
import api from '../services/api';

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const { user, isAuthenticated } = useAuth();
  const { toast } = useToast();
  const [socket, setSocket] = useState(null);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  const refreshUnreadCount = async () => {
    if (!isAuthenticated) {
      setUnreadNotifications(0);
      return;
    }
    try {
      const res = await api.get('/notifications');
      setUnreadNotifications(res.data.data.unreadCount || 0);
    } catch {
      // Ignore
    }
  };

  useEffect(() => {
    if (!isAuthenticated || !user) {
      if (socket) socket.disconnect();
      setSocket(null);
      setOnlineUsers([]);
      setUnreadNotifications(0);
      return;
    }

    refreshUnreadCount();

    const socketUrl = import.meta.env.VITE_SOCKET_URL || window.location.origin;
    const s = io(socketUrl, {
      withCredentials: true,
      transports: ['websocket', 'polling'],
    });

    s.on('presence:online_users', (userIds) => {
      setOnlineUsers(userIds || []);
    });

    s.on('notification:new', (notif) => {
      setUnreadNotifications((c) => c + 1);
      toast({
        title: notif.title || 'New Notification',
        description: notif.message,
        type: 'info',
      });
    });

    setSocket(s);

    return () => {
      s.disconnect();
    };
  }, [isAuthenticated, user?._id]);

  return (
    <SocketContext.Provider
      value={{
        socket,
        onlineUsers,
        unreadNotifications,
        setUnreadNotifications,
        refreshUnreadCount,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  return useContext(SocketContext);
}
