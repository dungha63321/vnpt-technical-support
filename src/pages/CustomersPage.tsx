import React, { useMemo, useState } from 'react';
import { Edit3, Eye, Plus, Search, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { ColumnDef, DataTable } from '../components/common/DataTable';
import { Modal } from '../components/common/Modal';
import { CustomerStatusBadge, TicketStatusBadge } from '../components/common/StatusBadge';
import { useApp } from '../contexts/AppContext';
import { Customer, CustomerServiceStatus } from '../types/telecom';
import { formatDateOnly, formatDateTime, isTicketOverdue } from '../utils/formatters';

export const CustomersPage: React.FC = () => {
  const {
    customers,
    tickets,
    addCustomer,
    updateCustomer,
    deleteCustomer,
    setSelectedTicketId,
  } = useApp();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('Tất cả');
  const [formOpen, setFormOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [detailCustomer, setDetailCustomer] = useState<Customer | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Customer | null>(null);

  // Form state
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [servicePackage, setServicePackage] = useState('Home Mesh 2 (150Mbps)');
  const [serviceStatus, setServiceStatus] = useState<CustomerServiceStatus>('Đang hoạt động');
  const [formError, setFormError] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      if (statusFilter !== 'Tất cả' && c.serviceStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        c.code.toLowerCase().includes(q) ||
        c.fullName.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.address.toLowerCase().includes(q)
      );
    });
  }, [customers, search, statusFilter]);

  const openAdd = () => {
    setEditingCustomer(null);
    setFullName('');
    setPhone('');
    setEmail('');
    setAddress('');
    setServicePackage('Home Mesh 2 (150Mbps)');
    setServiceStatus('Đang hoạt động');
    setFormError('');
    setFormOpen(true);
  };

  const openEdit = (c: Customer) => {
    setEditingCustomer(c);
    setFullName(c.fullName);
    setPhone(c.phone);
    setEmail(c.email);
    setAddress(c.address);
    setServicePackage(c.servicePackage);
    setServiceStatus(c.serviceStatus);
    setFormError('');
    setFormOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !phone.trim() || !address.trim()) {
      setFormError('Vui lòng nhập đầy đủ họ tên, số điện thoại và địa chỉ.');
      return;
    }
    if (editingCustomer) {
      updateCustomer(editingCustomer.id, {
        fullName: fullName.trim(),
        phone: phone.trim(),
        email: email.trim(),
        address: address.trim(),
        servicePackage: servicePackage.trim(),
        serviceStatus,
      });
    } else {
      addCustomer({
        fullName: fullName.trim(),
        phone: phone.trim(),
        email: email.trim(),
        address: address.trim(),
        servicePackage: servicePackage.trim(),
        serviceStatus,
      });
    }
    setFormOpen(false);
  };

  const detailHistory = useMemo(() => {
    if (!detailCustomer) return [];
    return tickets.filter((t) => t.customerId === detailCustomer.id);
  }, [detailCustomer, tickets]);

  const columns: ColumnDef<Customer>[] = [
    {
      key: 'code',
      header: 'Mã KH',
      render: (c) => (
        <span className="font-mono text-xs font-semibold text-blue-700 whitespace-nowrap">
          {c.code}
        </span>
      ),
    },
    {
      key: 'fullName',
      header: 'Họ và tên',
      render: (c) => (
        <div>
          <div className="text-xs font-semibold text-slate-900">{c.fullName}</div>
          <div className="text-[11px] text-slate-500">{c.email}</div>
        </div>
      ),
    },
    {
      key: 'phone',
      header: 'Số điện thoại',
      render: (c) => (
        <span className="text-xs text-slate-700 tabular-nums whitespace-nowrap">{c.phone}</span>
      ),
    },
    {
      key: 'address',
      header: 'Địa chỉ',
      render: (c) => (
        <span className="text-xs text-slate-600 line-clamp-2 max-w-[220px]">{c.address}</span>
      ),
    },
    {
      key: 'package',
      header: 'Gói dịch vụ',
      render: (c) => (
        <span className="text-xs font-medium text-slate-800 whitespace-nowrap">
          {c.servicePackage}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      render: (c) => <CustomerStatusBadge status={c.serviceStatus} />,
    },
    {
      key: 'registered',
      header: 'Ngày đăng ký',
      render: (c) => (
        <span className="text-xs text-slate-500 tabular-nums whitespace-nowrap">
          {formatDateOnly(c.registeredAt)}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Thao tác',
      align: 'right',
      render: (c) => (
        <div
          className="inline-flex items-center justify-end gap-1"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            title="Xem chi tiết & lịch sử"
            onClick={() => setDetailCustomer(c)}
            className="p-1.5 rounded-lg text-slate-500 hover:text-blue-700 hover:bg-blue-50 transition-colors"
          >
            <Eye className="w-4 h-4" />
          </button>
          <button
            type="button"
            title="Chỉnh sửa"
            onClick={() => openEdit(c)}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
          >
            <Edit3 className="w-4 h-4" />
          </button>
          <button
            type="button"
            title="Xóa khách hàng"
            onClick={() => setDeleteTarget(c)}
            className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Quản lý khách hàng</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Danh bạ thuê bao Internet, truyền hình MyTV và khách hàng doanh nghiệp tại Kiến An.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors self-start whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Thêm khách hàng
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative sm:col-span-2">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo mã KH, tên khách hàng, SĐT, email, địa chỉ..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Lọc theo trạng thái dịch vụ"
          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
        >
          <option value="Tất cả">Trạng thái: Tất cả</option>
          <option value="Đang hoạt động">Đang hoạt động</option>
          <option value="Tạm ngưng">Tạm ngưng</option>
          <option value="Chờ lắp đặt">Chờ lắp đặt</option>
        </select>
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        rowKey={(c) => c.id}
        pageSize={8}
        onRowClick={(c) => setDetailCustomer(c)}
      />

      {/* Add / Edit Modal */}
      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingCustomer ? `Cập nhật khách hàng ${editingCustomer.code}` : 'Thêm khách hàng mới'}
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
              form="customer-form"
              className="px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
            >
              {editingCustomer ? 'Lưu thay đổi' : 'Thêm khách hàng'}
            </button>
          </>
        }
      >
        <form id="customer-form" onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
              {formError}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Họ và tên / Tên đơn vị
              </label>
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
                Gói dịch vụ đang sử dụng
              </label>
              <input
                type="text"
                value={servicePackage}
                onChange={(e) => setServicePackage(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Địa chỉ lắp đặt
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Trạng thái dịch vụ
            </label>
            <select
              value={serviceStatus}
              onChange={(e) => setServiceStatus(e.target.value as CustomerServiceStatus)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="Đang hoạt động">Đang hoạt động</option>
              <option value="Tạm ngưng">Tạm ngưng</option>
              <option value="Chờ lắp đặt">Chờ lắp đặt</option>
            </select>
          </div>
        </form>
      </Modal>

      {/* Customer Detail + Support History Modal */}
      <Modal
        isOpen={Boolean(detailCustomer)}
        onClose={() => setDetailCustomer(null)}
        title={`Hồ sơ khách hàng ${detailCustomer?.code || ''}`}
        subtitle={detailCustomer?.fullName}
        maxWidth="2xl"
        footer={
          <button
            type="button"
            onClick={() => setDetailCustomer(null)}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
          >
            Đóng
          </button>
        }
      >
        {detailCustomer && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs">
              <div>
                <span className="text-slate-500">Số điện thoại:</span>{' '}
                <strong className="text-slate-900 tabular-nums">{detailCustomer.phone}</strong>
              </div>
              <div>
                <span className="text-slate-500">Email:</span>{' '}
                <strong className="text-slate-900">{detailCustomer.email || '—'}</strong>
              </div>
              <div>
                <span className="text-slate-500">Gói dịch vụ:</span>{' '}
                <strong className="text-slate-900">{detailCustomer.servicePackage}</strong>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-slate-500">Trạng thái:</span>
                <CustomerStatusBadge status={detailCustomer.serviceStatus} />
              </div>
              <div className="sm:col-span-2">
                <span className="text-slate-500">Địa chỉ:</span>{' '}
                <strong className="text-slate-900">{detailCustomer.address}</strong>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-slate-900 mb-3">
                Lịch sử yêu cầu hỗ trợ ({detailHistory.length})
              </h3>
              {detailHistory.length === 0 ? (
                <p className="text-xs text-slate-500 py-4 text-center border border-slate-200 rounded-xl">
                  Khách hàng chưa có yêu cầu hỗ trợ kỹ thuật nào.
                </p>
              ) : (
                <div className="border border-slate-200 rounded-xl divide-y divide-slate-100">
                  {detailHistory.map((t) => (
                    <div
                      key={t.id}
                      onClick={() => {
                        setDetailCustomer(null);
                        setSelectedTicketId(t.id);
                      }}
                      className="p-3.5 hover:bg-blue-50/40 cursor-pointer flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-blue-700">
                            {t.code}
                          </span>
                          <span className="text-xs font-semibold text-slate-900">
                            {t.incidentType}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                          {formatDateTime(t.createdAt)} · KTV: {t.technicianName || 'Chưa phân công'}
                        </div>
                      </div>
                      <TicketStatusBadge status={t.status} overdue={isTicketOverdue(t)} />
                    </div>
                  ))}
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
          if (deleteTarget) deleteCustomer(deleteTarget.id);
        }}
        title="Xác nhận xóa khách hàng"
        message={`Bạn có chắc muốn xóa khách hàng ${deleteTarget?.fullName} (${deleteTarget?.code})?`}
      />
    </div>
  );
};
