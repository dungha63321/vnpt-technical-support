import React from 'react';
import {
  BarChart3,
  Bell,
  ClipboardList,
  HardDrive,
  LayoutDashboard,
  Radio,
  Shield,
  UserCheck,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { AppPage, UserRole } from '../../types/telecom';

interface SidebarProps {
  collapsed: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

interface NavItem {
  id: AppPage;
  label: string;
  icon: React.ReactNode;
  roles: UserRole[];
}

export const Sidebar: React.FC<SidebarProps> = ({
  collapsed,
  mobileOpen,
  onCloseMobile,
}) => {
  const { currentUser, activePage, setActivePage, setSelectedTicketId, unreadCount, tickets } =
    useApp();

  if (!currentUser) return null;

  const pendingTicketsCount = tickets.filter((t) => t.status === 'Chờ tiếp nhận').length;

  const navItems: NavItem[] = [
    {
      id: 'dashboard',
      label:
        currentUser.role === 'admin'
          ? 'Dashboard tổng quan'
          : currentUser.role === 'technician'
          ? 'Công việc của tôi'
          : 'Tổng quan cá nhân',
      icon: <LayoutDashboard className="w-4 h-4 shrink-0" />,
      roles: ['admin', 'technician', 'customer'],
    },
    {
      id: 'tickets',
      label:
        currentUser.role === 'admin'
          ? 'Quản lý yêu cầu'
          : currentUser.role === 'technician'
          ? 'Yêu cầu được giao'
          : 'Yêu cầu của tôi',
      icon: <ClipboardList className="w-4 h-4 shrink-0" />,
      roles: ['admin', 'technician', 'customer'],
    },
    {
      id: 'assignment',
      label: 'Phân công kỹ thuật',
      icon: <UserCheck className="w-4 h-4 shrink-0" />,
      roles: ['admin'],
    },
    {
      id: 'customers',
      label: 'Quản lý khách hàng',
      icon: <Users className="w-4 h-4 shrink-0" />,
      roles: ['admin'],
    },
    {
      id: 'technicians',
      label: 'Quản lý kỹ thuật viên',
      icon: <Wrench className="w-4 h-4 shrink-0" />,
      roles: ['admin'],
    },
    {
      id: 'equipment',
      label: 'Thiết bị viễn thông',
      icon: <HardDrive className="w-4 h-4 shrink-0" />,
      roles: ['admin', 'technician'],
    },
    {
      id: 'reports',
      label: 'Báo cáo & Thống kê',
      icon: <BarChart3 className="w-4 h-4 shrink-0" />,
      roles: ['admin'],
    },
    {
      id: 'accounts',
      label: 'Tài khoản & Phân quyền',
      icon: <Shield className="w-4 h-4 shrink-0" />,
      roles: ['admin'],
    },
    {
      id: 'notifications',
      label: 'Thông báo',
      icon: <Bell className="w-4 h-4 shrink-0" />,
      roles: ['admin', 'technician', 'customer'],
    },
  ];

  const visibleItems = navItems.filter((item) => item.roles.includes(currentUser.role));

  const handleNavigate = (page: AppPage) => {
    setActivePage(page);
    setSelectedTicketId(null);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
      {/* Brand header */}
      <div className="h-16 px-4 border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
        <button
          type="button"
          onClick={() => handleNavigate('dashboard')}
          className="flex items-center gap-2.5 min-w-0 text-left"
        >
          <div className="w-9 h-9 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
            <Radio className="w-5 h-5" />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <div className="text-sm font-bold text-slate-900 truncate tracking-tight">
                VNPT Kiến An
              </div>
              <div className="text-[11px] text-slate-500 truncate">
                Hỗ trợ kỹ thuật viễn thông
              </div>
            </div>
          )}
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Đóng thanh điều hướng"
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Navigation items */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Điều hướng chính">
        {visibleItems.map((item) => {
          const isActive = activePage === item.id;
          const badgeValue =
            item.id === 'notifications' && unreadCount > 0
              ? unreadCount
              : item.id === 'tickets' && currentUser.role === 'admin' && pendingTicketsCount > 0
              ? pendingTicketsCount
              : null;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavigate(item.id)}
              title={collapsed ? item.label : undefined}
              className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <span className={isActive ? 'text-blue-600' : 'text-slate-400'}>{item.icon}</span>
                {!collapsed && <span className="truncate">{item.label}</span>}
              </span>
              {!collapsed && badgeValue !== null && (
                <span
                  className={`px-1.5 py-0.5 text-[11px] font-semibold rounded tabular-nums ${
                    item.id === 'notifications'
                      ? 'bg-red-50 text-red-700 border border-red-200'
                      : 'bg-blue-100 text-blue-700'
                  }`}
                >
                  {badgeValue}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom unit info */}
      {!collapsed && (
        <div className="p-4 border-t border-slate-200 bg-slate-50/70 shrink-0">
          <p className="text-xs font-semibold text-slate-800 truncate">
            Trung tâm Viễn thông Kiến An
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Tổng đài kỹ thuật: 1800 1166
          </p>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside
        className={`hidden lg:block shrink-0 transition-all duration-200 ${
          collapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative w-64 max-w-[80vw] h-full z-10">{sidebarContent}</div>
        </div>
      )}
    </>
  );
};
