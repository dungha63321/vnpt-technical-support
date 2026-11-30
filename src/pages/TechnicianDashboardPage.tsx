import React, { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Clock,
  Wrench,
} from 'lucide-react';
import { PriorityBadge, TicketStatusBadge } from '../components/common/StatusBadge';
import { useApp } from '../contexts/AppContext';
import { formatDateTime, isTicketOverdue } from '../utils/formatters';

export const TechnicianDashboardPage: React.FC = () => {
  const { currentUser, tickets, technicians, setActivePage, setSelectedTicketId } = useApp();

  const myTech = useMemo(
    () => technicians.find((t) => t.id === currentUser?.linkedEntityId) || technicians[0],
    [technicians, currentUser]
  );

  const myTickets = useMemo(() => {
    if (!myTech) return [];
    return tickets.filter((t) => t.technicianId === myTech.id);
  }, [tickets, myTech]);

  const activeTickets = useMemo(
    () =>
      myTickets.filter(
        (t) => t.status !== 'Đã hoàn thành' && t.status !== 'Đã hủy'
      ),
    [myTickets]
  );

  const completedTickets = useMemo(
    () => myTickets.filter((t) => t.status === 'Đã hoàn thành'),
    [myTickets]
  );

  const overdueCount = useMemo(
    () => activeTickets.filter((t) => isTicketOverdue(t)).length,
    [activeTickets]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Bảng điều khiển Kỹ thuật viên
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Khu vực phụ trách: <span className="font-medium text-slate-700">{myTech?.area}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={() => setActivePage('tickets')}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors self-start whitespace-nowrap"
        >
          Xem toàn bộ công việc
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Tổng việc được giao</span>
            <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <ClipboardList className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-3 tabular-nums">
            {myTickets.length}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">Trong hệ thống hiện tại</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Cần xử lý hiện tại</span>
            <div className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Wrench className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-3 tabular-nums">
            {activeTickets.length}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">Đang mở / Đang xử lý</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Quá hạn SLA</span>
            <div className="w-9 h-9 rounded-lg bg-red-50 text-red-600 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-3 tabular-nums">{overdueCount}</div>
          <div className="text-xs text-slate-500 mt-0.5">Cần xử lý ưu tiên</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Đã hoàn thành</span>
            <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-3 tabular-nums">
            {(myTech?.completedHistoricalCount || 0) + completedTickets.length}
          </div>
          <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-1">
            <Clock className="w-3 h-3" />
            TB {myTech?.avgResolutionHours || 2.4} giờ / ca
          </div>
        </div>
      </div>

      {/* Active Queue */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Danh sách yêu cầu đang phụ trách
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Chọn một yêu cầu để ghi nhận nguyên nhân sự cố, phương án khắc phục và cập nhật trạng thái
            </p>
          </div>
        </div>

        <div className="divide-y divide-slate-100">
          {activeTickets.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              Bạn hiện không có yêu cầu nào đang chờ xử lý.
            </div>
          ) : (
            activeTickets.map((t) => (
              <div
                key={t.id}
                onClick={() => setSelectedTicketId(t.id)}
                className="p-4 sm:px-5 hover:bg-blue-50/40 cursor-pointer transition-colors flex flex-col md:flex-row md:items-center md:justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-blue-700">
                      {t.code}
                    </span>
                    <span className="text-sm font-semibold text-slate-900">
                      {t.incidentType}
                    </span>
                    <PriorityBadge priority={t.priority} />
                  </div>
                  <p className="text-xs text-slate-600 line-clamp-1">{t.description}</p>
                  <div className="text-xs text-slate-500">
                    {t.customerName} · {t.customerPhone} · {t.address}
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-right hidden sm:block">
                    <div className="text-[11px] text-slate-400">Hạn SLA</div>
                    <div className="text-xs font-medium text-slate-700 tabular-nums">
                      {formatDateTime(t.slaDueAt)}
                    </div>
                  </div>
                  <TicketStatusBadge status={t.status} overdue={isTicketOverdue(t)} />
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Personal work history */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">Lịch sử công việc đã hoàn thành</h2>
        </div>
        <div className="divide-y divide-slate-100">
          {completedTickets.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              Chưa có yêu cầu hoàn thành gần đây.
            </div>
          ) : (
            completedTickets.map((t) => (
              <div
                key={t.id}
                onClick={() => setSelectedTicketId(t.id)}
                className="p-4 sm:px-5 hover:bg-slate-50 cursor-pointer flex items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-slate-700">{t.code}</span>
                    <span className="text-sm font-medium text-slate-900 truncate">
                      {t.customerName} — {t.incidentType}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5 truncate">
                    Kết quả: {t.resultSummary || 'Đã nghiệm thu hoàn tất'}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <TicketStatusBadge status={t.status} />
                  <div className="text-[11px] text-slate-400 mt-1 tabular-nums">
                    {formatDateTime(t.completedAt || t.createdAt)}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
