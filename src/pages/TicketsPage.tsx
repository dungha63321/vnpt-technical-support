import React, { useMemo, useState } from 'react';
import {
  Ban,
  Check,
  Edit3,
  Eye,
  Filter,
  Plus,
  Search,
  UserCheck,
} from 'lucide-react';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { ColumnDef, DataTable } from '../components/common/DataTable';
import { Modal } from '../components/common/Modal';
import { PriorityBadge, TicketStatusBadge } from '../components/common/StatusBadge';
import { TicketFormModal } from '../components/tickets/TicketFormModal';
import { useApp } from '../contexts/AppContext';
import {
  IncidentCategory,
  Ticket,
  TicketPriority,
  TicketStatus,
} from '../types/telecom';
import { formatDateTime, isTicketOverdue } from '../utils/formatters';

const STATUS_OPTIONS: (TicketStatus | 'Tất cả' | 'Quá hạn')[] = [
  'Tất cả',
  'Chờ tiếp nhận',
  'Đã tiếp nhận',
  'Đã phân công',
  'Đang xử lý',
  'Chờ khách hàng',
  'Đã hoàn thành',
  'Đã hủy',
  'Quá hạn',
];

const INCIDENT_OPTIONS: (IncidentCategory | 'Tất cả')[] = [
  'Tất cả',
  'Mất kết nối Internet',
  'Wi-Fi yếu / chập chờn',
  'Hỏng Modem / ONT',
  'Lỗi Router / Mesh',
  'Đứt cáp quang',
  'Cấu hình mạng / IP tĩnh',
  'Sự cố truyền hình MyTV',
];

const PRIORITY_OPTIONS: (TicketPriority | 'Tất cả')[] = [
  'Tất cả',
  'Khẩn cấp',
  'Cao',
  'Trung bình',
  'Thấp',
];

export const TicketsPage: React.FC = () => {
  const {
    currentUser,
    tickets,
    technicians,
    setSelectedTicketId,
    receiveTicket,
    assignTechnician,
    cancelTicket,
  } = useApp();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('Tất cả');
  const [incidentFilter, setIncidentFilter] = useState<string>('Tất cả');
  const [priorityFilter, setPriorityFilter] = useState<string>('Tất cả');

  const [formOpen, setFormOpen] = useState(false);
  const [editingTicket, setEditingTicket] = useState<Ticket | null>(null);
  const [assignModalTicket, setAssignModalTicket] = useState<Ticket | null>(null);
  const [assignTechId, setAssignTechId] = useState('');
  const [assignNote, setAssignNote] = useState('');
  const [cancelTarget, setCancelTarget] = useState<Ticket | null>(null);

  const isAdmin = currentUser?.role === 'admin';
  const isTech = currentUser?.role === 'technician';
  const isCustomer = currentUser?.role === 'customer';

  const roleScopedTickets = useMemo(() => {
    if (!currentUser) return [];
    if (isAdmin) return tickets;
    if (isTech) {
      return tickets.filter((t) => t.technicianId === currentUser.linkedEntityId);
    }
    if (isCustomer) {
      return tickets.filter((t) => t.customerId === currentUser.linkedEntityId);
    }
    return tickets;
  }, [tickets, currentUser, isAdmin, isTech, isCustomer]);

  const filteredTickets = useMemo(() => {
    const q = search.trim().toLowerCase();
    return roleScopedTickets
      .filter((t) => {
        if (q) {
          const hit =
            t.code.toLowerCase().includes(q) ||
            t.customerName.toLowerCase().includes(q) ||
            t.customerPhone.toLowerCase().includes(q) ||
            t.address.toLowerCase().includes(q) ||
            t.incidentType.toLowerCase().includes(q);
          if (!hit) return false;
        }
        if (statusFilter === 'Quá hạn') {
          if (!isTicketOverdue(t)) return false;
        } else if (statusFilter !== 'Tất cả' && t.status !== statusFilter) {
          return false;
        }
        if (incidentFilter !== 'Tất cả' && t.incidentType !== incidentFilter) {
          return false;
        }
        if (priorityFilter !== 'Tất cả' && t.priority !== priorityFilter) {
          return false;
        }
        return true;
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [roleScopedTickets, search, statusFilter, incidentFilter, priorityFilter]);

  const columns: ColumnDef<Ticket>[] = [
    {
      key: 'code',
      header: 'Mã yêu cầu',
      render: (t) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setSelectedTicketId(t.id);
          }}
          className="font-mono text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap"
        >
          {t.code}
        </button>
      ),
    },
    {
      key: 'customer',
      header: 'Khách hàng',
      render: (t) => (
        <div className="min-w-[140px]">
          <div className="text-xs font-semibold text-slate-900">{t.customerName}</div>
          <div className="text-[11px] text-slate-500 tabular-nums">{t.customerPhone}</div>
        </div>
      ),
    },
    {
      key: 'incident',
      header: 'Loại sự cố',
      render: (t) => (
        <div className="min-w-[140px]">
          <div className="text-xs font-medium text-slate-800">{t.incidentType}</div>
          <div className="text-[11px] text-slate-500">{t.serviceType}</div>
        </div>
      ),
    },
    {
      key: 'address',
      header: 'Địa chỉ',
      render: (t) => (
        <span className="text-xs text-slate-600 line-clamp-2 max-w-[210px]">{t.address}</span>
      ),
    },
    {
      key: 'createdAt',
      header: 'Ngày gửi',
      render: (t) => (
        <span className="text-xs text-slate-600 tabular-nums whitespace-nowrap">
          {formatDateTime(t.createdAt)}
        </span>
      ),
    },
    {
      key: 'tech',
      header: 'Kỹ thuật viên',
      render: (t) => (
        <span className="text-xs text-slate-700 whitespace-nowrap">
          {t.technicianName || <span className="text-slate-400 italic">Chưa phân công</span>}
        </span>
      ),
    },
    {
      key: 'priority',
      header: 'Ưu tiên',
      render: (t) => <PriorityBadge priority={t.priority} />,
    },
    {
      key: 'status',
      header: 'Trạng thái',
      render: (t) => <TicketStatusBadge status={t.status} overdue={isTicketOverdue(t)} />,
    },
    {
      key: 'actions',
      header: 'Thao tác',
      align: 'right',
      render: (t) => (
        <div
          className="inline-flex items-center justify-end gap-1"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            title="Xem chi tiết"
            onClick={() => setSelectedTicketId(t.id)}
            className="p-1.5 rounded-lg text-slate-500 hover:text-blue-700 hover:bg-blue-50 transition-colors"
          >
            <Eye className="w-4 h-4" />
          </button>

          {isAdmin && t.status === 'Chờ tiếp nhận' && (
            <button
              type="button"
              title="Tiếp nhận yêu cầu"
              onClick={() => receiveTicket(t.id)}
              className="p-1.5 rounded-lg text-sky-600 hover:bg-sky-50 transition-colors"
            >
              <Check className="w-4 h-4" />
            </button>
          )}

          {isAdmin && t.status !== 'Đã hoàn thành' && t.status !== 'Đã hủy' && (
            <button
              type="button"
              title="Phân công kỹ thuật viên"
              onClick={() => {
                setAssignModalTicket(t);
                setAssignTechId(t.technicianId || technicians[0]?.id || '');
                setAssignNote('');
              }}
              className="p-1.5 rounded-lg text-indigo-600 hover:bg-indigo-50 transition-colors"
            >
              <UserCheck className="w-4 h-4" />
            </button>
          )}

          {isAdmin && (
            <button
              type="button"
              title="Chỉnh sửa thông tin"
              onClick={() => {
                setEditingTicket(t);
                setFormOpen(true);
              }}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
            >
              <Edit3 className="w-4 h-4" />
            </button>
          )}

          {isAdmin && t.status !== 'Đã hoàn thành' && t.status !== 'Đã hủy' && (
            <button
              type="button"
              title="Hủy yêu cầu"
              onClick={() => setCancelTarget(t)}
              className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 transition-colors"
            >
              <Ban className="w-4 h-4" />
            </button>
          )}
        </div>
      ),
    },
  ];

  const handleConfirmAssign = (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignModalTicket || !assignTechId) return;
    assignTechnician(assignModalTicket.id, assignTechId, assignNote);
    setAssignModalTicket(null);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            {isAdmin
              ? 'Quản lý yêu cầu hỗ trợ kỹ thuật'
              : isTech
              ? 'Danh sách yêu cầu được giao'
              : 'Danh sách yêu cầu hỗ trợ của tôi'}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {isAdmin
              ? 'Tiếp nhận, phân công kỹ thuật viên và theo dõi trạng thái xử lý sự cố.'
              : isTech
              ? 'Theo dõi chi tiết sự cố, cập nhật nguyên nhân và kết quả khắc phục.'
              : 'Gửi yêu cầu hỗ trợ mới và theo dõi tiến độ xử lý theo thời gian thực.'}
          </p>
        </div>

        {(isAdmin || isCustomer) && (
          <button
            type="button"
            onClick={() => {
              setEditingTicket(null);
              setFormOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors self-start whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Tạo yêu cầu mới
          </button>
        )}
      </div>

      {/* Filters Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm mã YC, khách hàng, SĐT, địa chỉ..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
            />
          </div>

          <div className="relative">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Lọc theo trạng thái"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  Trạng thái: {opt}
                </option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={incidentFilter}
              onChange={(e) => setIncidentFilter(e.target.value)}
              aria-label="Lọc theo loại sự cố"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              {INCIDENT_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  Sự cố: {opt}
                </option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              aria-label="Lọc theo mức độ ưu tiên"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              {PRIORITY_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  Ưu tiên: {opt}
                </option>
              ))}
            </select>
          </div>
        </div>

        {(search ||
          statusFilter !== 'Tất cả' ||
          incidentFilter !== 'Tất cả' ||
          priorityFilter !== 'Tất cả') && (
          <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
            <span className="inline-flex items-center gap-1.5">
              <Filter className="w-3.5 h-3.5" />
              Tìm thấy <strong className="text-slate-800">{filteredTickets.length}</strong> yêu cầu
              phù hợp
            </span>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setStatusFilter('Tất cả');
                setIncidentFilter('Tất cả');
                setPriorityFilter('Tất cả');
              }}
              className="text-blue-600 hover:text-blue-700 font-medium"
            >
              Xóa bộ lọc
            </button>
          </div>
        )}
      </div>

      {/* Table */}
      <DataTable
        data={filteredTickets}
        columns={columns}
        rowKey={(t) => t.id}
        pageSize={8}
        onRowClick={(t) => setSelectedTicketId(t.id)}
        emptyTitle="Chưa tìm thấy yêu cầu hỗ trợ"
        emptyDescription="Không có yêu cầu nào khớp với điều kiện lọc hiện tại."
      />

      {/* Create / Edit Modal */}
      <TicketFormModal
        isOpen={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingTicket(null);
        }}
        editingTicket={editingTicket}
      />

      {/* Assign Technician Modal */}
      <Modal
        isOpen={Boolean(assignModalTicket)}
        onClose={() => setAssignModalTicket(null)}
        title={`Phân công kỹ thuật viên - ${assignModalTicket?.code || ''}`}
        subtitle={
          assignModalTicket
            ? `${assignModalTicket.customerName} · ${assignModalTicket.incidentType}`
            : ''
        }
        maxWidth="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setAssignModalTicket(null)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              Hủy
            </button>
            <button
              type="submit"
              form="assign-tech-form"
              className="px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
            >
              Xác nhận phân công
            </button>
          </>
        }
      >
        <form id="assign-tech-form" onSubmit={handleConfirmAssign} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Chọn kỹ thuật viên phụ trách
            </label>
            <select
              value={assignTechId}
              onChange={(e) => setAssignTechId(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              {technicians.map((tech) => {
                const activeCount = tickets.filter(
                  (tk) =>
                    tk.technicianId === tech.id &&
                    tk.status !== 'Đã hoàn thành' &&
                    tk.status !== 'Đã hủy'
                ).length;
                return (
                  <option key={tech.id} value={tech.id}>
                    {tech.fullName} — {tech.status} (Đang giữ {activeCount} việc)
                  </option>
                );
              })}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Ghi chú điều phối (Tùy chọn)
            </label>
            <textarea
              rows={2}
              value={assignNote}
              onChange={(e) => setAssignNote(e.target.value)}
              placeholder="Vd: Mang theo modem dự phòng iGate GW040-H..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>
        </form>
      </Modal>

      {/* Cancel Confirm */}
      <ConfirmDialog
        isOpen={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={() => {
          if (cancelTarget) {
            cancelTicket(cancelTarget.id, 'Hủy yêu cầu từ danh sách quản lý.');
          }
        }}
        title="Xác nhận hủy yêu cầu hỗ trợ"
        message={`Bạn có chắc muốn hủy yêu cầu ${cancelTarget?.code} của khách hàng ${cancelTarget?.customerName}?`}
        confirmLabel="Hủy yêu cầu"
        variant="danger"
      />
    </div>
  );
};
