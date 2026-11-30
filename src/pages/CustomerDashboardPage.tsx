import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  Clock,
  Plus,
  Star,
  Wifi,
} from 'lucide-react';
import { TicketStatusBadge } from '../components/common/StatusBadge';
import { TicketFormModal } from '../components/tickets/TicketFormModal';
import { useApp } from '../contexts/AppContext';
import { formatDateTime } from '../utils/formatters';

export const CustomerDashboardPage: React.FC = () => {
  const { currentUser, customers, tickets, setSelectedTicketId, setActivePage } = useApp();
  const [createOpen, setCreateOpen] = useState(false);

  const myCustomer = useMemo(
    () => customers.find((c) => c.id === currentUser?.linkedEntityId) || customers[0],
    [customers, currentUser]
  );

  const myTickets = useMemo(() => {
    if (!myCustomer) return [];
    return tickets
      .filter((t) => t.customerId === myCustomer.id)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [tickets, myCustomer]);

  const activeCount = myTickets.filter(
    (t) => t.status !== 'Đã hoàn thành' && t.status !== 'Đã hủy'
  ).length;
  const completedCount = myTickets.filter((t) => t.status === 'Đã hoàn thành').length;
  const pendingRatingCount = myTickets.filter(
    (t) => t.status === 'Đã hoàn thành' && !t.rating
  ).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Cổng hỗ trợ khách hàng VNPT Kiến An
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Xin chào <span className="font-semibold text-slate-800">{myCustomer?.fullName}</span> · Mã thuê bao:{' '}
            <span className="font-mono">{myCustomer?.code}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors self-start whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Tạo yêu cầu hỗ trợ
        </button>
      </div>

      {/* Service Info & Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Gói dịch vụ sử dụng</span>
            <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <Wifi className="w-5 h-5" />
            </div>
          </div>
          <div className="text-sm font-bold text-slate-900 mt-3 truncate">
            {myCustomer?.servicePackage}
          </div>
          <div className="text-xs text-emerald-700 mt-1">{myCustomer?.serviceStatus}</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Tổng yêu cầu đã gửi</span>
            <div className="w-9 h-9 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center">
              <ClipboardList className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-3 tabular-nums">
            {myTickets.length}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">Toàn bộ lịch sử</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Đang được xử lý</span>
            <div className="w-9 h-9 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-3 tabular-nums">{activeCount}</div>
          <div className="text-xs text-slate-500 mt-0.5">Đang theo dõi tiến độ</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Đã hoàn thành</span>
            <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-3 tabular-nums">
            {completedCount}
          </div>
          <div className="text-xs text-amber-700 mt-0.5">
            {pendingRatingCount > 0
              ? `${pendingRatingCount} yêu cầu chờ đánh giá`
              : 'Đã đánh giá đầy đủ'}
          </div>
        </div>
      </div>

      {/* My Tickets list */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Yêu cầu hỗ trợ của bạn</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Nhấp vào từng yêu cầu để xem chi tiết tiến độ hoặc gửi đánh giá chất lượng phục vụ
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActivePage('tickets')}
            className="text-xs font-semibold text-blue-600 hover:text-blue-700"
          >
            Xem danh sách đầy đủ
          </button>
        </div>

        <div className="divide-y divide-slate-100">
          {myTickets.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm text-slate-500">Bạn chưa gửi yêu cầu hỗ trợ nào.</p>
              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="mt-3 px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg"
              >
                Tạo yêu cầu đầu tiên
              </button>
            </div>
          ) : (
            myTickets.map((t) => (
              <div
                key={t.id}
                onClick={() => setSelectedTicketId(t.id)}
                className="p-4 sm:px-5 hover:bg-blue-50/40 cursor-pointer transition-colors flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-blue-700">
                      {t.code}
                    </span>
                    <span className="text-sm font-semibold text-slate-900">
                      {t.incidentType}
                    </span>
                    <span className="text-xs text-slate-400">·</span>
                    <span className="text-xs text-slate-600">{t.serviceType}</span>
                  </div>
                  <p className="text-xs text-slate-600 line-clamp-1">{t.description}</p>
                  <div className="text-xs text-slate-500 tabular-nums">
                    Gửi lúc: {formatDateTime(t.createdAt)}
                    {t.technicianName ? ` · KTV phụ trách: ${t.technicianName}` : ''}
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  {t.status === 'Đã hoàn thành' && !t.rating && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded">
                      <Star className="w-3.5 h-3.5" />
                      Đánh giá ngay
                    </span>
                  )}
                  <TicketStatusBadge status={t.status} />
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <TicketFormModal isOpen={createOpen} onClose={() => setCreateOpen(false)} />
    </div>
  );
};
