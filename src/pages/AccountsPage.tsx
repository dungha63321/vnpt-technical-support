import React, { useMemo, useState } from 'react';
import { Edit3, Lock, Plus, Search, Trash2, Unlock } from 'lucide-react';
import { Avatar } from '../components/common/Avatar';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { ColumnDef, DataTable } from '../components/common/DataTable';
import { Modal } from '../components/common/Modal';
import { AccountStatusBadge, RoleLabel } from '../components/common/StatusBadge';
import { useApp } from '../contexts/AppContext';
import { AccountStatus, UserAccount, UserRole } from '../types/telecom';
import { formatDateOnly } from '../utils/formatters';

export const AccountsPage: React.FC = () => {
  const {
    currentUser,
    accounts,
    addAccount,
    updateAccount,
    toggleAccountStatus,
    deleteAccount,
  } = useApp();

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('Tất cả');
  const [formOpen, setFormOpen] = useState(false);
  const [editingAcc, setEditingAcc] = useState<UserAccount | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<UserAccount | null>(null);

  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('123456');
  const [role, setRole] = useState<UserRole>('technician');
  const [status, setStatus] = useState<AccountStatus>('Hoạt động');
  const [formError, setFormError] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return accounts.filter((a) => {
      if (roleFilter !== 'Tất cả' && a.role !== roleFilter) return false;
      if (!q) return true;
      return (
        a.username.toLowerCase().includes(q) ||
        a.fullName.toLowerCase().includes(q) ||
        a.email.toLowerCase().includes(q)
      );
    });
  }, [accounts, search, roleFilter]);

  const openAdd = () => {
    setEditingAcc(null);
    setUsername('');
    setFullName('');
    setEmail('');
    setPassword('123456');
    setRole('technician');
    setStatus('Hoạt động');
    setFormError('');
    setFormOpen(true);
  };

  const openEdit = (acc: UserAccount) => {
    setEditingAcc(acc);
    setUsername(acc.username);
    setFullName(acc.fullName);
    setEmail(acc.email);
    setPassword(acc.password);
    setRole(acc.role);
    setStatus(acc.status);
    setFormError('');
    setFormOpen(true);
  };

    const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();

    if (
      !username.trim() ||
      !fullName.trim() ||
      !email.trim() ||
      (!editingAcc && !password.trim())
    ) {
      setFormError(
        'Vui lòng nhập đầy đủ tên đăng nhập, họ tên, email và mật khẩu.'
      );
      return;
    }

    if (editingAcc) {
      await updateAccount(editingAcc.id, {
        username: username.trim(),
        fullName: fullName.trim(),
        email: email.trim(),
        password: password.trim(),
        role,
        status,
      });
    } else {
      await addAccount({
        username: username.trim(),
        fullName: fullName.trim(),
        email: email.trim(),
        password: password.trim(),
        role,
        status,
      });
    }

    setFormOpen(false);
  };

  const columns: ColumnDef<UserAccount>[] = [
    {
      key: 'user',
      header: 'Người dùng',
      render: (a) => (
        <div className="flex items-center gap-3 min-w-[180px]">
          <Avatar name={a.fullName} src={a.avatarUrl} size="sm" />
          <div>
            <div className="text-xs font-semibold text-slate-900">{a.fullName}</div>
            <div className="text-[11px] font-mono text-slate-500">@{a.username}</div>
          </div>
        </div>
      ),
    },
    {
      key: 'email',
      header: 'Email',
      render: (a) => <span className="text-xs text-slate-700">{a.email}</span>,
    },
    {
      key: 'role',
      header: 'Vai trò',
      render: (a) => <RoleLabel role={a.role} />,
    },
    {
      key: 'status',
      header: 'Trạng thái',
      render: (a) => <AccountStatusBadge status={a.status} />,
    },
    {
      key: 'created',
      header: 'Ngày tạo',
      render: (a) => (
        <span className="text-xs text-slate-500 tabular-nums whitespace-nowrap">
          {formatDateOnly(a.createdAt)}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Thao tác',
      align: 'right',
      render: (a) => {
        const isSelf = currentUser?.id === a.id;
        return (
          <div className="inline-flex items-center justify-end gap-1">
            <button
              type="button"
              title="Chỉnh sửa tài khoản"
              onClick={() => openEdit(a)}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
            >
              <Edit3 className="w-4 h-4" />
            </button>

            {!isSelf && (
              <>
                <button
                  type="button"
                  title={a.status === 'Hoạt động' ? 'Khóa tài khoản' : 'Mở khóa tài khoản'}
                  onClick={async () =>
  await toggleAccountStatus(
    a.id,
    a.status === 'Hoạt động' ? 'Đã khóa' : 'Hoạt động'
  )
}
                  className={`p-1.5 rounded-lg transition-colors ${
                    a.status === 'Hoạt động'
                      ? 'text-amber-600 hover:bg-amber-50'
                      : 'text-emerald-600 hover:bg-emerald-50'
                  }`}
                >
                  {a.status === 'Hoạt động' ? (
                    <Lock className="w-4 h-4" />
                  ) : (
                    <Unlock className="w-4 h-4" />
                  )}
                </button>
                <button
                  type="button"
                  title="Xóa tài khoản"
                  onClick={() => setDeleteTarget(a)}
                  className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Quản lý tài khoản & Phân quyền</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Quản lý tài khoản đăng nhập cho Quản trị viên, Kỹ thuật viên và Khách hàng.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors self-start whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Thêm tài khoản
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative sm:col-span-2">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo tên người dùng, tên đăng nhập, email..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-800"
        >
          <option value="Tất cả">Vai trò: Tất cả</option>
          <option value="admin">Quản trị viên</option>
          <option value="technician">Kỹ thuật viên</option>
          <option value="customer">Khách hàng</option>
        </select>
      </div>

      <DataTable data={filtered} columns={columns} rowKey={(a) => a.id} pageSize={8} />

      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingAcc ? `Chỉnh sửa tài khoản @${editingAcc.username}` : 'Thêm tài khoản mới'}
        maxWidth="md"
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
              form="account-form"
              className="px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
            >
              {editingAcc ? 'Lưu thay đổi' : 'Tạo tài khoản'}
            </button>
          </>
        }
      >
        <form id="account-form" onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
              {formError}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Tên đăng nhập
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Họ và tên
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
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
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Mật khẩu</label>
              <input
                type="text"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Vai trò</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="admin">Quản trị viên</option>
                <option value="technician">Kỹ thuật viên</option>
                <option value="customer">Khách hàng</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Trạng thái
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as AccountStatus)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="Hoạt động">Hoạt động</option>
                <option value="Đã khóa">Đã khóa</option>
              </select>
            </div>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
       onConfirm={async () => {
  if (deleteTarget) {
    await deleteAccount(deleteTarget.id);
    setDeleteTarget(null);
  }
}}
        title="Xác nhận xóa tài khoản"
        message={`Bạn có chắc muốn xóa tài khoản @${deleteTarget?.username} (${deleteTarget?.fullName})?`}
      />
    </div>
  );
};
