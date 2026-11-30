import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  CheckCheck,
  CheckCircle2,
  Inbox,
  UserCheck,
  Wrench,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { NotificationType } from '../types/telecom';
import { formatDateTime } from '../utils/formatters';

export const NotificationsPage: React.FC = () => {
  const {
    userNotifications,
    unreadCount,
    markNotificationRead,
    markAllNotificationsRead,
    setActivePage,
    setSelectedTicketId,
  } = useApp();

  const [tab, setTab] = useState<'all' | 'unread'>('all');

  const items = useMemo(() => {
    if (tab === 'unread') {
      return userNotifications.filter((n) => !n.isRead);
    }
    return userNotifications;
  }, [userNotifications, tab]);

  const iconForType = (type: NotificationType) => {
    switch (type) {
      case 'new_ticket':
        return (
          <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <Inbox className="w-4 h-4" />
          </div>
        );
      case 'assigned':
        return (
          <div className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <UserCheck className="w-4 h-4" />
          </div>
        );
      case 'progress':
        return (
          <div className="w-9 h-9 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
            <Wrench className="w-4 h-4" />
          </div>
        );
      case 'completed':
        return (
          <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-4 h-4" />
          </div>
        );
      case 'overdue':
        return (
          <div className="w-9 h-9 rounded-lg bg-red-50 text-red-600 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-4 h-4" />
          </div>
        );
    }
  };

  return (
    <div className="space-y-5 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Trung tâm thông báo</h1>
          <p className="text-sm text-slate-500 mt-0.5 tabular-nums">
            Bạn có {unreadCount} thông báo chưa đọc trong hệ thống.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setTab('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                tab === 'all'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Tất cả ({userNotifications.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('unread')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                tab === 'unread'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Chưa đọc ({unreadCount})
            </button>
          </div>

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllNotificationsRead}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg transition-colors whitespace-nowrap"
            >
              <CheckCheck className="w-4 h-4" />
              Đánh dấu tất cả đã đọc
            </button>
          )}
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100 overflow-hidden">
        {items.length === 0 ? (
          <div className="py-14 px-6 text-center">
            <div className="w-11 h-11 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
              <Bell className="w-5 h-5" />
            </div>
            <p className="text-sm font-semibold text-slate-900">Không có thông báo</p>
            <p className="text-xs text-slate-500 mt-1">
              Mọi cập nhật về yêu cầu hỗ trợ sẽ xuất hiện tại đây.
            </p>
          </div>
        ) : (
          items.map((n) => (
            <div
              key={n.id}
              onClick={() => {
                markNotificationRead(n.id);
                if (n.ticketId) {
                  setActivePage('tickets');
                  setSelectedTicketId(n.ticketId);
                }
              }}
              className={`p-4 sm:px-5 flex items-start gap-3.5 cursor-pointer hover:bg-slate-50 transition-colors ${
                !n.isRead ? 'bg-blue-50/35' : ''
              }`}
            >
              {iconForType(n.type)}
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3
                    className={`text-sm ${
                      !n.isRead ? 'font-semibold text-slate-900' : 'font-medium text-slate-700'
                    }`}
                  >
                    {n.title}
                  </h3>
                  <span className="text-xs text-slate-400 tabular-nums whitespace-nowrap">
                    {formatDateTime(n.createdAt)}
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">{n.message}</p>
              </div>
              {!n.isRead && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    markNotificationRead(n.id);
                  }}
                  className="text-[11px] font-semibold text-blue-700 hover:underline shrink-0"
                >
                  Đã đọc
                </button>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};
