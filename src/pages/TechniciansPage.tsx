import React, { useMemo, useState } from 'react';
import { Edit3, Eye, Plus, Search, Trash2 } from 'lucide-react';
import { Avatar } from '../components/common/Avatar';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { ColumnDef, DataTable } from '../components/common/DataTable';
import { Modal } from '../components/common/Modal';
import { TechnicianStatusBadge, TicketStatusBadge } from '../components/common/StatusBadge';
import { useApp } from '../contexts/AppContext';
import { Technician, TechnicianWorkStatus } from '../types/telecom';
import { formatDateTime, isTicketOverdue } from '../utils/formatters';

interface TechnicianRow extends Technician {
  assignedActiveCount: number;
  completedTotal: number;
}

export const TechniciansPage: React.FC = () => {
  const {
    technicians,
    tickets,
    addTechnician,
    updateTechnician,
    deleteTechnician,
    setSelectedTicketId,
  } = useApp();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('Tất cả');
  const [formOpen, setFormOpen] = useState(false);
  const [editingTech, setEditingTech] = useState<Technician | null>(null);
  const [detailTech, setDetailTech] = useState<TechnicianRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Technician | null>(null);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [area, setArea] = useState('');
  const [status, setStatus] = useState<TechnicianWorkStatus>('Sẵn sàng');
  const [avgResolutionHours, setAvgResolutionHours] = useState('2.5');
  const [formError, setFormError] = useState('');

  const enrichedRows: TechnicianRow[] = useMemo(() => {
    const q = search.trim().toLowerCase();
    return technicians
      .map((tech) => {
        const assignedActiveCount = tickets.filter(
          (t) =>
            t.technicianId === tech.id &&
            t.status !== 'Đã hoàn thành' &&
            t.status !== 'Đã hủy'
        ).length;
        const doneInTickets = tickets.filter(
          (t) => t.technicianId === tech.id && t.status === 'Đã hoàn thành'
        ).length;
        return {
          ...tech,
          assignedActiveCount,
          completedTotal: tech.completedHistoricalCount + doneInTickets,
        };
      })
      .filter((t) => {
        if (statusFilter !== 'Tất cả' && t.status !== statusFilter) return false;
        if (!q) return true;
        return (
          t.employeeCode.toLowerCase().includes(q) ||
          t.fullName.toLowerCase().includes(q) ||
          t.phone.toLowerCase().includes(q) ||
          t.email.toLowerCase().includes(q) ||
          t.area.toLowerCase().includes(q)
        );
      });
  }, [technicians, tickets, search, statusFilter]);

  const openAdd = () => {
    setEditingTech(null);
    setFullName('');
    setPhone('');
    setEmail('');
    setArea('Quận Kiến An');
    setStatus('Sẵn sàng');
    setAvgResolutionHours('2.5');
    setFormError('');
    setFormOpen(true);
  };

  const openEdit = (tech: Technician) => {
    setEditingTech(tech);
    setFullName(tech.fullName);
    setPhone(tech.phone);
    setEmail(tech.email);
    setArea(tech.area);
    setStatus(tech.status);
    setAvgResolutionHours(String(tech.avgResolutionHours));
    setFormError('');
    setFormOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !phone.trim() || !area.trim()) {
      setFormError('Vui lòng nhập đầy đủ họ tên, số điện thoại và khu vực phụ trách.');
      return;
    }
    const hrs = Number(avgResolutionHours) || 2.5;
    if (editingTech) {
      updateTechnician(editingTech.id, {
        fullName: fullName.trim(),
        phone: phone.trim(),
        email: email.trim(),
        area: area.trim(),
        status,
        avgResolutionHours: hrs,
      });
    } else {
      addTechnician({
        fullName: fullName.trim(),
        phone: phone.trim(),
        email: email.trim(),
        area: area.trim(),
        status,
        avgResolutionHours: hrs,
      });
    }
    setFormOpen(false);
  };

  const columns: ColumnDef<TechnicianRow>[] = [
    {
      key: 'code',
      header: 'Mã NV',
      render: (t) => (
        <span className="font-mono text-xs font-semibold text-blue-700 whitespace-nowrap">
          {t.employeeCode}
        </span>
      ),
    },
    {
      key: 'name',
      header: 'Kỹ thuật viên',
      render: (t) => (
        <div className="flex items-center gap-3 min-w-[170px]">
          <Avatar name={t.fullName} src={t.avatarUrl} size="md" />
          <div>
            <div className="text-xs font-semibold text-slate-900">{t.fullName}</div>
            <div className="text-[11px] text-slate-500">{t.email}</div>
          </div>
        </div>
      ),
    },
    {
      key: 'phone',
      header: 'Số điện thoại',
      render: (t) => (
        <span className="text-xs text-slate-700 tabular-nums whitespace-nowrap">{t.phone}</span>
      ),
    },
    {
      key: 'area',
      header: 'Khu vực phụ trách',
      render: (t) => <span className="text-xs text-slate-600">{t.area}</span>,
    },
    {
      key: 'assigned',
      header: 'Đang phụ trách',
      align: 'right',
      render: (t) => (
        <span className="text-xs font-semibold text-slate-900 tabular-nums">
          {t.assignedActiveCount}
        </span>
      ),
    },
    {
      key: 'completed',
      header: 'Đã hoàn thành',
      align: 'right',
      render: (t) => (
        <span className="text-xs font-semibold text-emerald-700 tabular-nums">
          {t.completedTotal}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      render: (t) => <TechnicianStatusBadge status={t.status} />,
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
            onClick={() => setDetailTech(t)}
            className="p-1.5 rounded-lg text-slate-500 hover:text-blue-700 hover:bg-blue-50 transition-colors"
          >
            <Eye className="w-4 h-4" />
          </button>
          <button
            type="button"
            title="Chỉnh sửa"
            onClick={() => openEdit(t)}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
          >
            <Edit3 className="w-4 h-4" />
          </button>
          <button
            type="button"
            title="Xóa kỹ thuật viên"
            onClick={() => setDeleteTarget(t)}
            className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  const detailTickets = useMemo(() => {
    if (!detailTech) return [];
    return tickets.filter((t) => t.technicianId === detailTech.id);
  }, [detailTech, tickets]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Quản lý kỹ thuật viên</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Quản lý đội ngũ kỹ thuật hiện trường, địa bàn phụ trách và năng suất xử lý sự cố.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors self-start whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Thêm kỹ thuật viên
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative sm:col-span-2">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo mã NV, tên, SĐT, khu vực phụ trách..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-800"
        >
          <option value="Tất cả">Trạng thái: Tất cả</option>
          <option value="Sẵn sàng">Sẵn sàng</option>
          <option value="Đang đi xử lý">Đang đi xử lý</option>
          <option value="Tạm vắng">Tạm vắng</option>
          <option value="Nghỉ phép">Nghỉ phép</option>
        </select>
      </div>

      <DataTable
        data={enrichedRows}
        columns={columns}
        rowKey={(t) => t.id}
        pageSize={8}
        onRowClick={(t) => setDetailTech(t)}
      />

      {/* Add / Edit Modal */}
      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingTech ? `Cập nhật KTV ${editingTech.employeeCode}` : 'Thêm kỹ thuật viên mới'}
        maxWidth="lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              Hủy
            </button>
            <button
              type="submit"
              form="tech-form"
              className="px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
            >
              {editingTech ? 'Lưu thay đổi' : 'Thêm kỹ thuật viên'}
            </button>
          </>
        }
      >
        <form id="tech-form" onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
              {formError}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Họ và tên</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Số điện thoại
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Trạng thái hoạt động
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as TechnicianWorkStatus)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="Sẵn sàng">Sẵn sàng</option>
                <option value="Đang đi xử lý">Đang đi xử lý</option>
                <option value="Tạm vắng">Tạm vắng</option>
                <option value="Nghỉ phép">Nghỉ phép</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Khu vực phụ trách
              </label>
              <input
                type="text"
                value={area}
                onChange={(e) => setArea(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Thời gian TB (giờ)
              </label>
              <input
                type="number"
                step="0.1"
                min="0.5"
                value={avgResolutionHours}
                onChange={(e) => setAvgResolutionHours(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>
        </form>
      </Modal>

      {/* Technician Detail Modal */}
      <Modal
        isOpen={Boolean(detailTech)}
        onClose={() => setDetailTech(null)}
        title={`Hồ sơ kỹ thuật viên ${detailTech?.employeeCode || ''}`}
        maxWidth="2xl"
        footer={
          <button
            type="button"
            onClick={() => setDetailTech(null)}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
          >
            Đóng
          </button>
        }
      >
        {detailTech && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="flex items-center gap-3.5">
                <Avatar name={detailTech.fullName} src={detailTech.avatarUrl} size="xl" />
                <div>
                  <div className="text-base font-bold text-slate-900">{detailTech.fullName}</div>
                  <div className="text-xs text-slate-600 mt-0.5">
                    {detailTech.phone} · {detailTech.email}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">Khu vực: {detailTech.area}</div>
                </div>
              </div>
              <TechnicianStatusBadge status={detailTech.status} />
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-3 rounded-xl border border-slate-200 bg-white">
                <div className="text-xs text-slate-500">Đang phụ trách</div>
                <div className="text-xl font-bold text-blue-700 mt-1 tabular-nums">
                  {detailTech.assignedActiveCount}
                </div>
              </div>
              <div className="p-3 rounded-xl border border-slate-200 bg-white">
                <div className="text-xs text-slate-500">Đã hoàn thành</div>
                <div className="text-xl font-bold text-emerald-700 mt-1 tabular-nums">
                  {detailTech.completedTotal}
                </div>
              </div>
              <div className="p-3 rounded-xl border border-slate-200 bg-white">
                <div className="text-xs text-slate-500">Thời gian TB</div>
                <div className="text-xl font-bold text-slate-900 mt-1 tabular-nums">
                  {detailTech.avgResolutionHours}h
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-slate-900 mb-3">
                Danh sách yêu cầu liên quan ({detailTickets.length})
              </h3>
              <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 max-h-64 overflow-y-auto">
                {detailTickets.length === 0 ? (
                  <p className="p-6 text-center text-xs text-slate-500">
                    Chưa có yêu cầu nào được giao.
                  </p>
                ) : (
                  detailTickets.map((t) => (
                    <div
                      key={t.id}
                      onClick={() => {
                        setDetailTech(null);
                        setSelectedTicketId(t.id);
                      }}
                      className="p-3.5 hover:bg-blue-50/40 cursor-pointer flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-blue-700">
                            {t.code}
                          </span>
                          <span className="text-xs font-semibold text-slate-900 truncate">
                            {t.customerName} — {t.incidentType}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                          {formatDateTime(t.createdAt)}
                        </div>
                      </div>
                      <TicketStatusBadge status={t.status} overdue={isTicketOverdue(t)} />
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteTechnician(deleteTarget.id);
        }}
        title="Xác nhận xóa kỹ thuật viên"
        message={`Bạn có chắc muốn xóa hồ sơ kỹ thuật viên ${deleteTarget?.fullName}?`}
      />
    </div>
  );
};
