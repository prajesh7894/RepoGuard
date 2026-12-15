import { useState, useEffect, useRef, useCallback } from 'react';
import { Bell, Check, Info, ShieldAlert, CheckCircle2, AlertTriangle, Settings } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export default function NotificationCenter() {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const { token } = useAuth();
  const dropdownRef = useRef<HTMLDivElement>(null);

  const fetchNotifications = useCallback(async () => {
    if (!token || document.hidden) return;
    try {
      const res = await fetch('/api/notifications', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setNotifications(Array.isArray(data) ? data : []);
      }
    } catch {
      // Ignore transient network/cold-start errors
    }
  }, [token]);

  useEffect(() => {
    if (!token) return;
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000);
    const onScanUpdate = () => fetchNotifications();
    window.addEventListener('scan_update', onScanUpdate);
    return () => {
      clearInterval(interval);
      window.removeEventListener('scan_update', onScanUpdate);
    };
  }, [token, fetchNotifications]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const markAllAsRead = async () => {
    try {
      await fetch('/api/notifications/read', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      setNotifications(prev => prev.map(n => ({ ...n, unread: false })));
    } catch (error) {
      console.error("Failed to mark notifications as read", error);
    }
  };

  const unreadCount = notifications.filter(n => n.unread).length;

  const getIcon = (type: string) => {
    switch(type) {
      case 'success': return <div className="p-1.5 rounded-full bg-success/10 border border-success/20 shadow-inner"><CheckCircle2 className="text-success" size={16} /></div>;
      case 'warning': return <div className="p-1.5 rounded-full bg-warning/10 border border-warning/20 shadow-inner"><AlertTriangle className="text-warning" size={16} /></div>;
      case 'critical': return <div className="p-1.5 rounded-full bg-critical/10 border border-critical/20 shadow-inner"><ShieldAlert className="text-critical" size={16} /></div>;
      case 'system': return <div className="p-1.5 rounded-full bg-primary/10 border border-primary/20 shadow-inner"><Settings className="text-primary" size={16} /></div>;
      default: return <div className="p-1.5 rounded-full bg-info/10 border border-info/20 shadow-inner"><Info className="text-info" size={16} /></div>;
    }
  };

  const timeAgo = (dateStr: string) => {
    const seconds = Math.max(0, Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000));
    if (seconds < 60) return `${seconds}s ago`;
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    return `${Math.floor(hours / 24)}d ago`;
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-on-surface-variant hover:text-primary hover:bg-surface-variant/50 transition-colors cursor-pointer"
        title="Notifications"
      >
        <Bell className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
        {unreadCount > 0 && (
          <span className="absolute top-0.5 right-0.5 sm:top-1 sm:right-1 w-2 h-2 sm:w-2.5 sm:h-2.5 bg-error rounded-full border-2 border-surface animate-pulse shadow-critical-glow"></span>
        )}
      </button>

      {isOpen && (
        <div className="absolute -right-14 sm:right-0 mt-2 w-[min(320px,calc(100vw-24px))] max-h-96 bg-surface-container-highest border border-outline-variant/30 rounded-xl shadow-2xl overflow-hidden flex flex-col z-50 animate-view-in">
          <div className="p-4 border-b border-outline-variant/20 flex justify-between items-center bg-surface-container">
            <h3 className="font-title-md font-semibold text-on-surface">Notifications</h3>
            {unreadCount > 0 && (
              <button onClick={markAllAsRead} className="text-xs text-primary hover:underline flex items-center gap-1 cursor-pointer">
                <Check size={14} /> Mark all read
              </button>
            )}
          </div>

          <div className="overflow-y-auto flex-1 custom-scrollbar">
            {notifications.length === 0 ? (
              <div className="p-8 text-center text-on-surface-variant flex flex-col items-center">
                <Bell size={32} className="opacity-20 mb-3" />
                <p className="text-sm">You're all caught up!</p>
              </div>
            ) : (
              notifications.map((notif) => (
                <div key={notif.id} className={`p-4 border-b border-outline-variant/10 flex gap-3 hover:bg-surface-variant/20 transition-colors ${notif.unread ? 'bg-primary-container/5' : ''}`}>
                  <div className="mt-0.5 flex-shrink-0">
                    {getIcon(notif.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm ${notif.unread ? 'font-semibold text-on-surface' : 'font-medium text-on-surface-variant'}`}>
                      {notif.title}
                    </p>
                    <p className="text-xs text-on-surface-variant/80 mt-1 line-clamp-2 leading-relaxed">
                      {notif.message}
                    </p>
                    <p className="text-[10px] text-on-surface-variant/50 mt-2 font-mono">
                      {timeAgo(notif.createdAt)}
                    </p>
                  </div>
                  {notif.unread && (
                    <div className="w-2 h-2 rounded-full bg-primary mt-1.5 flex-shrink-0"></div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
