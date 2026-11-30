import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Clock,
  Inbox,
  Wrench,
} from 'lucide-react';
import {
  IncidentCategoryChart,
  IncidentTrendChart,
} from '../components/charts/TicketCharts';
import { Avatar } from '../components/common/Avatar';
import {
  PriorityBadge,
  TechnicianStatusBadge,
  TicketStatusBadge,
} from '../components/common/StatusBadge';
import { useApp } from '../contexts/AppContext';
import { MONTHLY_STATS_2026, WEEKLY_STATS_CURRENT } from '../data/mockData';
import { formatDateTime, isTicketOverdue } from '../utils/formatters';

export const AdminDashboardPage: React.FC = () => {
  const { tickets, technicians, setActivePage, setSelectedTicketId } = useApp();
  const [trendMode, setTrendMode] = useState<'day' | 'month'>('day');

  const stats = useMemo(() => {
    const total = tickets.length;
    const newlyCreated = tickets.filter(
      (t) => t.status === 'Chờ tiếp nhận' || t.status === 'Đã tiếp nhận'
    ).length;
    const inProgress = tickets.filter(
      (t) =>
        t.status === 'Đã phân công' ||
        t.status === 'Đang xử lý' ||
        t.status === 'Chờ khách hàng'
    ).length;
    const completed = tickets.filter((t) => t.status === 'Đã hoàn thành').length;
    const overdue = tickets.filter((t) => isTicketOverdue(t)).length;

    const completionRate = total > 0 ? ((completed / total) * 100).toFixed(1) : '0.0';
    const rated = tickets.filter((t) => t.rating);
    const avgRating =
      rated.length > 0
        ? (rated.reduce((sum, t) => sum + (t.rating?.score || 0), 0) / rated.length).toFixed(1)
        : '5.0';

    return { total, newlyCreated, inProgress, completed, overdue, completionRate, avgRating };
  }, [tickets]);

  const trendData = useMemo(() => {
    if (trendMode === 'day') {
      return WEEKLY_STATS_CURRENT.map((w) => ({
        label: w.label,
        total: w.total,
        completed: w.completed,
      }));
    }
    return MONTHLY_STATS_2026.map((m) => ({
      label: m.month,
      total: m.total,
      completed: m.completed,
    }));
  }, [trendMode]);

  const categoryData = useMemo(() => {
    const counts = new Map<string, number>();
    tickets.forEach((t) => {
      counts.set(t.incidentType, (counts.get(t.incidentType) || 0) + 1);
    });
    return Array.from(counts.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [tickets]);

  const recentTickets = useMemo(() => {
    return [...tickets]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 6);
  }, [tickets]);

  const technicianWorkload = useMemo(() => {
    return technicians.map((tech) => {
      const activeCount = tickets.filter(
        (t) =>
          t.technicianId === tech.id &&
          t.status !== 'Đã hoàn thành' &&
          t.status !== 'Đã hủy'
      ).length;
      const doneCurrent = tickets.filter(
        (t) => t.technicianId === tech.id && t.status === 'Đã hoàn thành'
      ).length;
      return {
        ...tech,
        activeCount,
        totalCompleted: tech.completedHistoricalCount + doneCurrent,
      };
    });
  }, [technicians, tickets]);

  const kpiCards = [
    {
      label: 'Tổng yêu cầu hỗ trợ',
      value: stats.total,
      sub: 'Tất cả trạng thái',
      icon: <ClipboardList className="w-5 h-5 text-blue-600" />,
      bg: 'bg-blue-50',
    },
    {
      label: 'Yêu cầu mới',
      value: stats.newlyCreated,
      sub: 'Chờ tiếp nhận / Đã tiếp nhận',
      icon: <Inbox className="w-5 h-5 text-sky-600" />,
      bg: 'bg-sky-50',
    },
    {
      label: 'Đang xử lý',
      value: stats.inProgress,
      sub: 'Đã giao KTV & đang khắc phục',
      icon: <Wrench className="w-5 h-5 text-indigo-600" />,
      bg: 'bg-indigo-50',
    },
    {
      label: 'Đã hoàn thành',
      value: stats.completed,
      sub: `Tỷ lệ ${stats.completionRate}%`,
      icon: <CheckCircle2 className="w-5 h-5 text-emerald-600" />,
      bg: 'bg-emerald-50',
    },
    {
      label: 'Yêu cầu quá hạn',
      value: stats.overdue,
      sub: 'Cần ưu tiên xử lý gấp',
      icon: <AlertTriangle className="w-5 h-5 text-red-600" />,
      bg: 'bg-red-50',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page heading */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Dashboard điều hành hỗ trợ kỹ thuật
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Theo dõi tổng quan sự cố viễn thông, tiến độ SLA và năng suất kỹ thuật viên VNPT Kiến An.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setActivePage('tickets')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap"
          >
            Quản lý yêu cầu
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 5 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {kpiCards.map((card) => (
          <div
            key={card.label}
            className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between gap-3"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="text-xs font-medium text-slate-500">{card.label}</span>
              <div className={`w-9 h-9 rounded-lg ${card.bg} flex items-center justify-center shrink-0`}>
                {card.icon}
              </div>
            </div>
            <div>
              <div className="text-2xl font-bold text-slate-900 tabular-nums">{card.value}</div>
              <div className="text-xs text-slate-500 mt-0.5">{card.sub}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Biểu đồ số lượng sự cố theo thời gian
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                So sánh tổng yêu cầu tiếp nhận và số lượng đã hoàn thành
              </p>
            </div>
            <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg self-start">
              <button
                type="button"
                onClick={() => setTrendMode('day')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  trendMode === 'day'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Theo ngày (7 ngày)
              </button>
              <button
                type="button"
                onClick={() => setTrendMode('month')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  trendMode === 'month'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Theo tháng (2026)
              </button>
            </div>
          </div>
          <IncidentTrendChart data={trendData} height={280} />
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="mb-3">
            <h2 className="text-base font-semibold text-slate-900">Phân loại sự cố</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Tỷ trọng các nhóm sự cố tiếp nhận hiện tại
            </p>
          </div>
          <IncidentCategoryChart data={categoryData} height={290} />
        </div>
      </div>

      {/* Bottom Row: Recent Tickets + Technician List & Performance */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Recent tickets */}
        <div className="xl:col-span-2 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Yêu cầu hỗ trợ gần đây</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Nhấp vào một yêu cầu để xem chi tiết và xử lý nhanh
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActivePage('tickets')}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 whitespace-nowrap"
            >
              Xem tất cả
            </button>
          </div>

          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70">
                  <th className="px-4 py-2.5 text-xs font-semibold text-slate-600">Mã YC</th>
                  <th className="px-4 py-2.5 text-xs font-semibold text-slate-600">Khách hàng</th>
                  <th className="px-4 py-2.5 text-xs font-semibold text-slate-600">Loại sự cố</th>
                  <th className="px-4 py-2.5 text-xs font-semibold text-slate-600">Ưu tiên</th>
                  <th className="px-4 py-2.5 text-xs font-semibold text-slate-600">Trạng thái</th>
                  <th className="px-4 py-2.5 text-xs font-semibold text-slate-600 text-right">
                    Thời gian gửi
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {recentTickets.map((t) => (
                  <tr
                    key={t.id}
                    onClick={() => {
                      setSelectedTicketId(t.id);
                    }}
                    className="hover:bg-blue-50/40 cursor-pointer transition-colors"
                  >
                    <td className="px-4 py-3 font-mono font-semibold text-blue-700 whitespace-nowrap">
                      {t.code}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900 truncate max-w-[160px]">
                        {t.customerName}
                      </div>
                      <div className="text-slate-500 tabular-nums">{t.customerPhone}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-700 whitespace-nowrap">{t.incidentType}</td>
                    <td className="px-4 py-3">
                      <PriorityBadge priority={t.priority} />
                    </td>
                    <td className="px-4 py-3">
                      <TicketStatusBadge status={t.status} overdue={isTicketOverdue(t)} />
                    </td>
                    <td className="px-4 py-3 text-right text-slate-500 tabular-nums whitespace-nowrap">
                      {formatDateTime(t.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Technicians & Performance Summary */}
        <div className="bg-white border border-slate-200 rounded-xl flex flex-col">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Đội ngũ kỹ thuật viên</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Phân bổ công việc và hiệu suất xử lý
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActivePage('assignment')}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 whitespace-nowrap"
            >
              Phân công
            </button>
          </div>

          <div className="p-4 space-y-3 flex-1">
            {technicianWorkload.map((tech) => (
              <div
                key={tech.id}
                className="flex items-center justify-between gap-3 py-2 border-b border-slate-100 last:border-0"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar name={tech.fullName} src={tech.avatarUrl} size="md" />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 truncate">
                      {tech.fullName}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">{tech.area}</div>
                  </div>
                </div>
                <div className="text-right shrink-0 space-y-1">
                  <TechnicianStatusBadge status={tech.status} />
                  <div className="text-[11px] text-slate-500 tabular-nums">
                    Đang xử lý: <span className="font-semibold text-slate-800">{tech.activeCount}</span>{' '}
                    · Xong: <span className="font-semibold text-emerald-700">{tech.totalCompleted}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Performance summary footer */}
          <div className="px-5 py-3.5 bg-slate-50/80 border-t border-slate-200 rounded-b-xl grid grid-cols-2 gap-3 text-xs">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-blue-600 shrink-0" />
              <div>
                <div className="text-slate-500">Xử lý trung bình</div>
                <div className="font-semibold text-slate-900 tabular-nums">2,4 giờ / yêu cầu</div>
              </div>
            </div>
            <div>
              <div className="text-slate-500">Đánh giá khách hàng</div>
              <div className="font-semibold text-slate-900 tabular-nums">
                {stats.avgRating} / 5,0 sao
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
