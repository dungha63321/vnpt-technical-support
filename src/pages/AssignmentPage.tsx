import React, { useMemo, useState } from 'react';
import { Phone, Search, UserCheck } from 'lucide-react';
import { Avatar } from '../components/common/Avatar';
import {
  PriorityBadge,
  TechnicianStatusBadge,
  TicketStatusBadge,
} from '../components/common/StatusBadge';
import { useApp } from '../contexts/AppContext';
import { formatDateTime, isTicketOverdue } from '../utils/formatters';

export const AssignmentPage: React.FC = () => {
  const { technicians, tickets, assignTechnician, setSelectedTicketId } = useApp();

  const [selectedTechId, setSelectedTechId] = useState<string>(technicians[0]?.id || '');
  const [ticketSearch, setTicketSearch] = useState('');
  const [filterMode, setFilterMode] = useState<'unassigned' | 'all_active'>('unassigned');

  const techStats = useMemo(() => {
    return technicians.map((tech) => {
      const assigned = tickets.filter(
        (t) =>
          t.technicianId === tech.id &&
          t.status !== 'Đã hoàn thành' &&
          t.status !== 'Đã hủy'
      );
      return {
        ...tech,
        activeTickets: assigned,
      };
    });
  }, [technicians, tickets]);

  const activeTech = techStats.find((t) => t.id === selectedTechId) || techStats[0];

  const assignableTickets = useMemo(() => {
    const q = ticketSearch.trim().toLowerCase();
    return tickets
      .filter((t) => {
        if (t.status === 'Đã hoàn thành' || t.status === 'Đã hủy') return false;
        if (filterMode === 'unassigned' && t.technicianId) return false;
        if (q) {
          return (
            t.code.toLowerCase().includes(q) ||
            t.customerName.toLowerCase().includes(q) ||
            t.address.toLowerCase().includes(q) ||
            t.incidentType.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [tickets, filterMode, ticketSearch]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Phân công kỹ thuật viên</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Theo dõi khối lượng công việc từng kỹ thuật viên và điều phối nhanh các yêu cầu sự cố.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Technician List + Assigned Jobs */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-4 py-3.5 border-b border-slate-200 bg-slate-50/70">
              <h2 className="text-sm font-semibold text-slate-900">
                Danh sách kỹ thuật viên ({techStats.length})
              </h2>
            </div>
            <div className="divide-y divide-slate-100">
              {techStats.map((tech) => {
                const isSelected = activeTech?.id === tech.id;
                return (
                  <button
                    key={tech.id}
                    type="button"
                    onClick={() => setSelectedTechId(tech.id)}
                    className={`w-full text-left p-4 flex items-center justify-between gap-3 transition-colors ${
                      isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar name={tech.fullName} src={tech.avatarUrl} size="md" />
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-slate-900 truncate">
                          {tech.fullName}
                        </div>
                        <div className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5 tabular-nums">
                          <Phone className="w-3 h-3 shrink-0" />
                          <span>{tech.phone}</span>
                        </div>
                        <div className="text-[11px] text-slate-400 truncate mt-0.5">
                          {tech.area}
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0 space-y-1.5">
                      <TechnicianStatusBadge status={tech.status} />
                      <div className="text-xs text-slate-600 tabular-nums">
                        Đang giữ:{' '}
                        <span className="font-bold text-slate-900">
                          {tech.activeTickets.length}
                        </span>{' '}
                        việc
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Assigned tickets of selected technician */}
          {activeTech && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-4 py-3.5 border-b border-slate-200 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900">
                  Công việc đang giao cho {activeTech.fullName}
                </h3>
                <span className="text-xs font-semibold text-blue-700 tabular-nums">
                  {activeTech.activeTickets.length} yêu cầu
                </span>
              </div>
              <div className="divide-y divide-slate-100">
                {activeTech.activeTickets.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-500">
                    Kỹ thuật viên này hiện chưa có công việc đang mở.
                  </div>
                ) : (
                  activeTech.activeTickets.map((t) => (
                    <div
                      key={t.id}
                      onClick={() => setSelectedTicketId(t.id)}
                      className="p-3.5 hover:bg-blue-50/40 cursor-pointer transition-colors space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold text-blue-700">
                          {t.code}
                        </span>
                        <TicketStatusBadge status={t.status} overdue={isTicketOverdue(t)} />
                      </div>
                      <div className="text-xs font-medium text-slate-900">
                        {t.customerName} — {t.incidentType}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">{t.address}</div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right: Ticket Queue for Assignment */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-4 border-b border-slate-200 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <h2 className="text-base font-semibold text-slate-900">
                Điều phối & Thay đổi người phụ trách
              </h2>
              <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg self-start">
                <button
                  type="button"
                  onClick={() => setFilterMode('unassigned')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    filterMode === 'unassigned'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Chưa phân công
                </button>
                <button
                  type="button"
                  onClick={() => setFilterMode('all_active')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    filterMode === 'all_active'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Tất cả đang mở
                </button>
              </div>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={ticketSearch}
                onChange={(e) => setTicketSearch(e.target.value)}
                placeholder="Tìm mã yêu cầu, tên khách hàng, địa chỉ..."
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
          </div>

          <div className="divide-y divide-slate-100">
            {assignableTickets.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-500">
                {filterMode === 'unassigned'
                  ? 'Tất cả các yêu cầu mới đều đã được phân công kỹ thuật viên.'
                  : 'Không tìm thấy yêu cầu phù hợp.'}
              </div>
            ) : (
              assignableTickets.map((t) => (
                <div key={t.id} className="p-4 space-y-3 hover:bg-slate-50/70 transition-colors">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedTicketId(t.id)}
                          className="font-mono text-xs font-semibold text-blue-700 hover:underline"
                        >
                          {t.code}
                        </button>
                        <PriorityBadge priority={t.priority} />
                        <TicketStatusBadge status={t.status} overdue={isTicketOverdue(t)} />
                      </div>
                      <div className="text-sm font-semibold text-slate-900">
                        {t.customerName} — {t.incidentType}
                      </div>
                      <div className="text-xs text-slate-500">{t.address}</div>
                      <div className="text-[11px] text-slate-400 tabular-nums">
                        Gửi lúc: {formatDateTime(t.createdAt)}
                      </div>
                    </div>
                  </div>

                  {/* Quick dropdown assignment */}
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2 pt-1">
                    <div className="flex-1 flex items-center gap-2">
                      <UserCheck className="w-4 h-4 text-slate-400 shrink-0" />
                      <select
                        value={t.technicianId || ''}
                        onChange={(e) => {
                          if (e.target.value) {
                            assignTechnician(t.id, e.target.value);
                          }
                        }}
                        aria-label={`Chọn kỹ thuật viên cho ${t.code}`}
                        className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                      >
                        <option value="">-- Chọn kỹ thuật viên phụ trách --</option>
                        {techStats.map((tech) => (
                          <option key={tech.id} value={tech.id}>
                            {tech.fullName} ({tech.status} · {tech.activeTickets.length} việc)
                          </option>
                        ))}
                      </select>
                    </div>
                    {activeTech && t.technicianId !== activeTech.id && (
                      <button
                        type="button"
                        onClick={() => assignTechnician(t.id, activeTech.id)}
                        className="px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg transition-colors whitespace-nowrap"
                      >
                        Giao cho {activeTech.fullName.split(' ').slice(-2).join(' ')}
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
