import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  CheckCheck,
  ChevronDown,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
} from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { AppPage } from '../../types/telecom';
import { formatDateTime } from '../../utils/formatters';
import { Avatar } from '../common/Avatar';
import { RoleLabel } from '../common/StatusBadge';

interface HeaderProps {
  sidebarCollapsed: boolean;
  onToggleCollapse: () => void;
  onOpenMobileSidebar: () => void;
}

const PAGE_TITLES: Record<AppPage, string> = {
  dashboard: 'Tổng quan hệ thống',
  tickets: 'Quản lý yêu cầu hỗ trợ',
  assignment: 'Phân công kỹ thuật viên',
  customers: 'Quản lý khách hàng',
  technicians: 'Quản lý kỹ thuật viên',
  equipment: 'Quản lý thiết bị viễn thông',
  reports: 'Báo cáo & Thống kê',
  accounts: 'Quản lý tài khoản & Phân quyền',
  notifications: 'Trung tâm thông báo',
};

export const Header: React.FC<HeaderProps> = ({
  sidebarCollapsed,
  onToggleCollapse,
  onOpenMobileSidebar,
}) => {
  const {
    currentUser,
    activePage,
    setActivePage,
    setSelectedTicketId,
    userNotifications,
    unreadCount,
    markNotificationRead,
    markAllNotificationsRead,
    logout,
    resetDemoData,
  } = useApp();

  const [notifOpen, setNotifOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);

  const notifRef = useRef<HTMLDivElement>(null);
  const accountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) {
        setAccountOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (!currentUser) return null;

  return (
    <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 lg:px-6 flex items-center justify-between gap-4 shrink-0">
      {/* Left: Toggle + Breadcrumb */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileSidebar}
          aria-label="Mở menu điều hướng"
          className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors"
        >
          <Menu className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={sidebarCollapsed ? 'Mở rộng thanh bên' : 'Thu gọn thanh bên'}
          className="hidden lg:inline-flex p-2 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors"
        >
          {sidebarCollapsed ? (
            <PanelLeftOpen className="w-4 h-4" />
          ) : (
            <PanelLeftClose className="w-4 h-4" />
          )}
        </button>

        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs text-slate-500 whitespace-nowrap">
            <span>VNPT Kiến An</span>
            <span aria-hidden="true">/</span>
            <span className="text-slate-700 font-medium truncate">{PAGE_TITLES[activePage]}</span>
          </div>
        </div>
      </div>

      {/* Right: Notifications & Account */}
      <div className="flex items-center gap-3 shrink-0">
        {/* Notifications dropdown */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => {
              setNotifOpen((o) => !o);
              setAccountOpen(false);
            }}
            aria-label="Thông báo"
            className="relative p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden z-40">
              <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2 bg-slate-50/70">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">Thông báo</h3>
                  <p className="text-[11px] text-slate-500 tabular-nums">
                    {unreadCount} thông báo chưa đọc
                  </p>
                </div>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllNotificationsRead}
                    className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700 whitespace-nowrap"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    Đánh dấu đã đọc
                  </button>
                )}
              </div>

              <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                {userNotifications.length === 0 ? (
                  <div className="py-8 px-4 text-center text-xs text-slate-500">
                    Chưa có thông báo mới nào.
                  </div>
                ) : (
                  userNotifications.slice(0, 6).map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => {
                        markNotificationRead(n.id);
                        setNotifOpen(false);
                        if (n.ticketId) {
                          setActivePage('tickets');
                          setSelectedTicketId(n.ticketId);
                        }
                      }}
                      className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors flex items-start gap-3 ${
                        !n.isRead ? 'bg-blue-50/40' : ''
                      }`}
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-xs truncate ${
                              !n.isRead ? 'font-semibold text-slate-900' : 'font-medium text-slate-700'
                            }`}
                          >
                            {n.title}
                          </span>
                          {!n.isRead && (
                            <span className="text-[10px] font-semibold text-blue-700 shrink-0">
                              Mới
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">{n.message}</p>
                        <p className="text-[11px] text-slate-400 mt-1 tabular-nums">
                          {formatDateTime(n.createdAt)}
                        </p>
                      </div>
                    </button>
                  ))
                )}
              </div>

              <div className="px-4 py-2.5 border-t border-slate-200 bg-slate-50/70 text-center">
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen(false);
                    setActivePage('notifications');
                  }}
                  className="text-xs font-medium text-blue-600 hover:text-blue-700"
                >
                  Xem tất cả thông báo
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Account dropdown */}
        <div className="relative" ref={accountRef}>
          <button
            type="button"
            onClick={() => {
              setAccountOpen((o) => !o);
              setNotifOpen(false);
            }}
            className="flex items-center gap-2.5 pl-1.5 pr-2.5 py-1.5 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <Avatar name={currentUser.fullName} src={currentUser.avatarUrl} size="sm" />
            <div className="hidden sm:block text-left min-w-0">
              <div className="text-xs font-semibold text-slate-900 truncate max-w-[140px]">
                {currentUser.fullName}
              </div>
              <div className="text-[11px] text-slate-500">
                {currentUser.role === 'admin'
                  ? 'Quản trị viên'
                  : currentUser.role === 'technician'
                  ? 'Kỹ thuật viên'
                  : 'Khách hàng'}
              </div>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          </button>

          {accountOpen && (
            <div className="absolute right-0 mt-2 w-64 bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden z-40">
              <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70">
                <p className="text-sm font-semibold text-slate-900 truncate">
                  {currentUser.fullName}
                </p>
                <p className="text-xs text-slate-500 truncate mt-0.5">{currentUser.email}</p>
                <div className="mt-2">
                  <RoleLabel role={currentUser.role} />
                </div>
              </div>

              <div className="p-1.5 space-y-0.5">
                <button
                  type="button"
                  onClick={() => {
                    resetDemoData();
                    setAccountOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors text-left"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
                  Khôi phục dữ liệu mẫu
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAccountOpen(false);
                    logout();
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 rounded-lg transition-colors text-left"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Đăng xuất
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
