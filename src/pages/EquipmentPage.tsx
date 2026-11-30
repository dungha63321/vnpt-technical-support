import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Edit3,
  Eye,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { ColumnDef, DataTable } from '../components/common/DataTable';
import { Modal } from '../components/common/Modal';
import { EquipmentStatusBadge } from '../components/common/StatusBadge';
import { useApp } from '../contexts/AppContext';
import {
  Equipment,
  EquipmentCategory,
  EquipmentStatus,
} from '../types/telecom';
import { formatDateOnly } from '../utils/formatters';

const CATEGORIES: EquipmentCategory[] = [
  'Modem',
  'Router',
  'Bộ phát Wi-Fi',
  'Switch',
  'Dây cáp',
  'Thiết bị mạng khác',
];

export const EquipmentPage: React.FC = () => {
  const {
    currentUser,
    equipmentList,
    customers,
    addEquipment,
    updateEquipment,
    allocateEquipment,
    reclaimEquipment,
    deleteEquipment,
  } = useApp();

  const isAdmin = currentUser?.role === 'admin';

  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('Tất cả');
  const [statusFilter, setStatusFilter] = useState('Tất cả');

  const [formOpen, setFormOpen] = useState(false);
  const [editingEq, setEditingEq] = useState<Equipment | null>(null);
  const [detailEq, setDetailEq] = useState<Equipment | null>(null);
  const [allocateTarget, setAllocateTarget] = useState<Equipment | null>(null);
  const [allocateCustomerId, setAllocateCustomerId] = useState(customers[0]?.id || '');
  const [deleteTarget, setDeleteTarget] = useState<Equipment | null>(null);

  // Form states
  const [name, setName] = useState('');
  const [category, setCategory] = useState<EquipmentCategory>('Modem');
  const [serialNumber, setSerialNumber] = useState('');
  const [importedAt, setImportedAt] = useState('2026-11-30');
  const [status, setStatus] = useState<EquipmentStatus>('Sẵn sàng');
  const [storageLocation, setStorageLocation] = useState('Kho VNPT Kiến An - Kệ A1');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return equipmentList.filter((e) => {
      if (catFilter !== 'Tất cả' && e.category !== catFilter) return false;
      if (statusFilter !== 'Tất cả' && e.status !== statusFilter) return false;
      if (!q) return true;
      return (
        e.code.toLowerCase().includes(q) ||
        e.name.toLowerCase().includes(q) ||
        e.serialNumber.toLowerCase().includes(q) ||
        e.storageLocation.toLowerCase().includes(q) ||
        (e.assignedCustomerName || '').toLowerCase().includes(q)
      );
    });
  }, [equipmentList, search, catFilter, statusFilter]);

  const openAdd = () => {
    setEditingEq(null);
    setName('');
    setCategory('Modem');
    setSerialNumber('');
    setImportedAt('2026-11-30');
    setStatus('Sẵn sàng');
    setStorageLocation('Kho VNPT Kiến An - Kệ A1');
    setNotes('');
    setFormError('');
    setFormOpen(true);
  };

  const openEdit = (eq: Equipment) => {
    setEditingEq(eq);
    setName(eq.name);
    setCategory(eq.category);
    setSerialNumber(eq.serialNumber);
    setImportedAt(eq.importedAt);
    setStatus(eq.status);
    setStorageLocation(eq.storageLocation);
    setNotes(eq.notes || '');
    setFormError('');
    setFormOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !serialNumber.trim() || !storageLocation.trim()) {
      setFormError('Vui lòng nhập đầy đủ tên thiết bị, Serial Number và vị trí lưu trữ.');
      return;
    }
    if (editingEq) {
      updateEquipment(editingEq.id, {
        name: name.trim(),
        category,
        serialNumber: serialNumber.trim(),
        importedAt,
        status,
        storageLocation: storageLocation.trim(),
        notes: notes.trim(),
      });
    } else {
      addEquipment({
        name: name.trim(),
        category,
        serialNumber: serialNumber.trim(),
        importedAt,
        status,
        storageLocation: storageLocation.trim(),
        notes: notes.trim(),
      });
    }
    setFormOpen(false);
  };

  const handleAllocateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!allocateTarget || !allocateCustomerId) return;
    allocateEquipment(allocateTarget.id, allocateCustomerId);
    setAllocateTarget(null);
  };

  const columns: ColumnDef<Equipment>[] = [
    {
      key: 'code',
      header: 'Mã TB',
      render: (e) => (
        <span className="font-mono text-xs font-semibold text-blue-700 whitespace-nowrap">
          {e.code}
        </span>
      ),
    },
    {
      key: 'name',
      header: 'Tên thiết bị',
      render: (e) => (
        <div>
          <div className="text-xs font-semibold text-slate-900">{e.name}</div>
          <div className="text-[11px] font-mono text-slate-500">SN: {e.serialNumber}</div>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Loại thiết bị',
      render: (e) => (
        <span className="text-xs text-slate-700 whitespace-nowrap">{e.category}</span>
      ),
    },
    {
      key: 'imported',
      header: 'Ngày nhập',
      render: (e) => (
        <span className="text-xs text-slate-500 tabular-nums whitespace-nowrap">
          {formatDateOnly(e.importedAt)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      render: (e) => <EquipmentStatusBadge status={e.status} />,
    },
    {
      key: 'location',
      header: 'Vị trí / Khách hàng sử dụng',
      render: (e) => (
        <div className="text-xs">
          <div className="text-slate-700">{e.storageLocation}</div>
          {e.assignedCustomerName && (
            <div className="text-[11px] font-medium text-blue-700 mt-0.5">
              KH: {e.assignedCustomerName}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Thao tác',
      align: 'right',
      render: (e) => (
        <div
          className="inline-flex items-center justify-end gap-1"
          onClick={(ev) => ev.stopPropagation()}
        >
          <button
            type="button"
            title="Xem chi tiết"
            onClick={() => setDetailEq(e)}
            className="p-1.5 rounded-lg text-slate-500 hover:text-blue-700 hover:bg-blue-50 transition-colors"
          >
            <Eye className="w-4 h-4" />
          </button>

          {e.status === 'Sẵn sàng' && (
            <button
              type="button"
              title="Cấp phát cho khách hàng"
              onClick={() => {
                setAllocateTarget(e);
                setAllocateCustomerId(customers[0]?.id || '');
              }}
              className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 transition-colors"
            >
              <ArrowUpRight className="w-4 h-4" />
            </button>
          )}

          {e.status === 'Đang sử dụng' && (
            <button
              type="button"
              title="Thu hồi về kho"
              onClick={() => reclaimEquipment(e.id)}
              className="p-1.5 rounded-lg text-amber-600 hover:bg-amber-50 transition-colors"
            >
              <ArrowDownLeft className="w-4 h-4" />
            </button>
          )}

          {isAdmin && (
            <>
              <button
                type="button"
                title="Chỉnh sửa"
                onClick={() => openEdit(e)}
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
              >
                <Edit3 className="w-4 h-4" />
              </button>
              <button
                type="button"
                title="Xóa thiết bị"
                onClick={() => setDeleteTarget(e)}
                className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Quản lý thiết bị viễn thông</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Theo dõi tồn kho Modem ONT, Router, Bộ phát Wi-Fi Mesh, Switch và cấp phát cho khách hàng.
          </p>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors self-start whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Nhập thiết bị mới
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm mã TB, tên, Serial Number, khách hàng..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-800"
        >
          <option value="Tất cả">Loại thiết bị: Tất cả</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-800"
        >
          <option value="Tất cả">Trạng thái: Tất cả</option>
          <option value="Sẵn sàng">Sẵn sàng</option>
          <option value="Đang sử dụng">Đang sử dụng</option>
          <option value="Đang bảo trì">Đang bảo trì</option>
          <option value="Hư hỏng">Hư hỏng</option>
        </select>
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        rowKey={(e) => e.id}
        pageSize={8}
        onRowClick={(e) => setDetailEq(e)}
      />

      {/* Add / Edit Equipment Modal */}
      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingEq ? `Chỉnh sửa thiết bị ${editingEq.code}` : 'Nhập thiết bị viễn thông mới'}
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
              form="eq-form"
              className="px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
            >
              {editingEq ? 'Lưu thay đổi' : 'Nhập kho'}
            </button>
          </>
        }
      >
        <form id="eq-form" onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
              {formError}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Tên thiết bị
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Vd: Modem Quang ONT iGate GW040-H"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Loại thiết bị
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as EquipmentCategory)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Serial Number
              </label>
              <input
                type="text"
                value={serialNumber}
                onChange={(e) => setSerialNumber(e.target.value)}
                placeholder="Vd: VNPTGW040H992105"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Ngày nhập</label>
              <input
                type="date"
                value={importedAt}
                onChange={(e) => setImportedAt(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Trạng thái</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as EquipmentStatus)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="Sẵn sàng">Sẵn sàng</option>
                <option value="Đang sử dụng">Đang sử dụng</option>
                <option value="Đang bảo trì">Đang bảo trì</option>
                <option value="Hư hỏng">Hư hỏng</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Vị trí lưu trữ
              </label>
              <input
                type="text"
                value={storageLocation}
                onChange={(e) => setStorageLocation(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Ghi chú</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
        </form>
      </Modal>

      {/* Allocate Modal */}
      <Modal
        isOpen={Boolean(allocateTarget)}
        onClose={() => setAllocateTarget(null)}
        title={`Cấp phát thiết bị ${allocateTarget?.code || ''}`}
        subtitle={allocateTarget?.name}
        maxWidth="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setAllocateTarget(null)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              Hủy
            </button>
            <button
              type="submit"
              form="allocate-form"
              className="px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
            >
              Xác nhận cấp phát
            </button>
          </>
        }
      >
        <form id="allocate-form" onSubmit={handleAllocateSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Chọn khách hàng nhận thiết bị
            </label>
            <select
              value={allocateCustomerId}
              onChange={(e) => setAllocateCustomerId(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.fullName} ({c.code}) — {c.phone}
                </option>
              ))}
            </select>
          </div>
        </form>
      </Modal>

      {/* Detail Modal */}
      <Modal
        isOpen={Boolean(detailEq)}
        onClose={() => setDetailEq(null)}
        title={`Chi tiết thiết bị ${detailEq?.code || ''}`}
        maxWidth="md"
        footer={
          <button
            type="button"
            onClick={() => setDetailEq(null)}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
          >
            Đóng
          </button>
        }
      >
        {detailEq && (
          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <span className="font-semibold text-slate-900">{detailEq.name}</span>
              <EquipmentStatusBadge status={detailEq.status} />
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-slate-500">Loại thiết bị:</span>{' '}
                <strong className="text-slate-900">{detailEq.category}</strong>
              </div>
              <div>
                <span className="text-slate-500">Serial Number:</span>{' '}
                <strong className="font-mono text-slate-900">{detailEq.serialNumber}</strong>
              </div>
              <div>
                <span className="text-slate-500">Ngày nhập kho:</span>{' '}
                <strong className="text-slate-900 tabular-nums">
                  {formatDateOnly(detailEq.importedAt)}
                </strong>
              </div>
              <div>
                <span className="text-slate-500">Vị trí lưu trữ:</span>{' '}
                <strong className="text-slate-900">{detailEq.storageLocation}</strong>
              </div>
              <div className="col-span-2">
                <span className="text-slate-500">Khách hàng đang sử dụng:</span>{' '}
                <strong className="text-blue-700">
                  {detailEq.assignedCustomerName || 'Chưa cấp phát (Tại kho)'}
                </strong>
              </div>
              {detailEq.notes && (
                <div className="col-span-2">
                  <span className="text-slate-500">Ghi chú kỹ thuật:</span>{' '}
                  <span className="text-slate-700">{detailEq.notes}</span>
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteEquipment(deleteTarget.id);
        }}
        title="Xác nhận xóa thiết bị"
        message={`Bạn có chắc muốn xóa thiết bị ${deleteTarget?.name} (${deleteTarget?.code})?`}
      />
    </div>
  );
};
