import React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Ban,
  CheckCircle2,
  Clock,
  Inbox,
  Lock,
  PauseCircle,
  ShieldCheck,
  UserCheck,
  Wrench,
} from 'lucide-react';
import {
  AccountStatus,
  CustomerServiceStatus,
  EquipmentStatus,
  TechnicianWorkStatus,
  TicketPriority,
  TicketStatus,
  UserRole,
} from '../../types/telecom';

export const TicketStatusBadge: React.FC<{ status: TicketStatus; overdue?: boolean }> = ({
  status,
  overdue,
}) => {
  const styles: Record<TicketStatus, { cls: string; icon: React.ReactNode }> = {
    'Chờ tiếp nhận': {
      cls: 'bg-slate-100 text-slate-700 border-slate-200',
      icon: <Inbox className="w-3.5 h-3.5 shrink-0" />,
    },
    'Đã tiếp nhận': {
      cls: 'bg-sky-50 text-sky-700 border-sky-200',
      icon: <Clock className="w-3.5 h-3.5 shrink-0" />,
    },
    'Đã phân công': {
      cls: 'bg-indigo-50 text-indigo-700 border-indigo-200',
      icon: <UserCheck className="w-3.5 h-3.5 shrink-0" />,
    },
    'Đang xử lý': {
      cls: 'bg-blue-50 text-blue-700 border-blue-200',
      icon: <Wrench className="w-3.5 h-3.5 shrink-0" />,
    },
    'Chờ khách hàng': {
      cls: 'bg-amber-50 text-amber-800 border-amber-200',
      icon: <PauseCircle className="w-3.5 h-3.5 shrink-0" />,
    },
    'Đã hoàn thành': {
      cls: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      icon: <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />,
    },
    'Đã hủy': {
      cls: 'bg-rose-50 text-rose-700 border-rose-200',
      icon: <Ban className="w-3.5 h-3.5 shrink-0" />,
    },
  };

  const current = styles[status] ?? {
  cls: 'bg-slate-100 text-slate-700 border-slate-200',
  icon: <AlertCircle className="w-3.5 h-3.5 shrink-0" />,
};

  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <span
        className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-xs font-medium rounded border ${current.cls}`}
      >
        {current.icon}
        <span>{status}</span>
      </span>
      {overdue && (
        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[11px] font-semibold rounded border bg-red-50 text-red-700 border-red-200">
          <AlertTriangle className="w-3 h-3 shrink-0" />
          Quá hạn
        </span>
      )}
    </span>
  );
};

export const PriorityBadge: React.FC<{ priority: TicketPriority }> = ({ priority }) => {
  const map: Record<TicketPriority, { cls: string; icon: React.ReactNode }> = {
    Thấp: {
      cls: 'text-slate-600 bg-slate-50 border-slate-200',
      icon: <Clock className="w-3 h-3 shrink-0" />,
    },
    'Trung bình': {
      cls: 'text-blue-700 bg-blue-50 border-blue-200',
      icon: <AlertCircle className="w-3 h-3 shrink-0" />,
    },
    Cao: {
      cls: 'text-orange-700 bg-orange-50 border-orange-200',
      icon: <AlertTriangle className="w-3 h-3 shrink-0" />,
    },
    'Khẩn cấp': {
      cls: 'text-red-700 bg-red-50 border-red-200 font-semibold',
      icon: <AlertTriangle className="w-3 h-3 shrink-0" />,
    },
  };
  const item = map[priority] ?? {
  cls: 'text-slate-600 bg-slate-50 border-slate-200',
  icon: <AlertCircle className="w-3 h-3 shrink-0" />,
};
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded border whitespace-nowrap ${item.cls}`}
    >
      {item.icon}
      <span>{priority}</span>
    </span>
  );
};

export const TechnicianStatusBadge: React.FC<{ status: TechnicianWorkStatus }> = ({ status }) => {
  const map: Record<TechnicianWorkStatus, string> = {
    'Sẵn sàng': 'bg-emerald-50 text-emerald-700 border-emerald-200',
    'Đang đi xử lý': 'bg-blue-50 text-blue-700 border-blue-200',
    'Tạm vắng': 'bg-amber-50 text-amber-800 border-amber-200',
    'Nghỉ phép': 'bg-slate-100 text-slate-600 border-slate-200',
  };
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 text-xs font-medium rounded border whitespace-nowrap ${map[status]}`}
    >
      {status}
    </span>
  );
};

export const CustomerStatusBadge: React.FC<{ status: CustomerServiceStatus }> = ({ status }) => {
  const map: Record<CustomerServiceStatus, string> = {
    'Đang hoạt động': 'bg-emerald-50 text-emerald-700 border-emerald-200',
    'Tạm ngưng': 'bg-amber-50 text-amber-800 border-amber-200',
    'Chờ lắp đặt': 'bg-sky-50 text-sky-700 border-sky-200',
  };
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 text-xs font-medium rounded border whitespace-nowrap ${map[status]}`}
    >
      {status}
    </span>
  );
};

export const EquipmentStatusBadge: React.FC<{ status: EquipmentStatus }> = ({ status }) => {
  const map: Record<EquipmentStatus, string> = {
    'Sẵn sàng': 'bg-emerald-50 text-emerald-700 border-emerald-200',
    'Đang sử dụng': 'bg-blue-50 text-blue-700 border-blue-200',
    'Đang bảo trì': 'bg-amber-50 text-amber-800 border-amber-200',
    'Hư hỏng': 'bg-red-50 text-red-700 border-red-200',
  };
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 text-xs font-medium rounded border whitespace-nowrap ${map[status]}`}
    >
      {status}
    </span>
  );
};

export const AccountStatusBadge: React.FC<{ status: AccountStatus }> = ({ status }) => {
  if (status === 'Hoạt động') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded border bg-emerald-50 text-emerald-700 border-emerald-200 whitespace-nowrap">
        <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
        Hoạt động
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded border bg-red-50 text-red-700 border-red-200 whitespace-nowrap">
      <Lock className="w-3.5 h-3.5 shrink-0" />
      Đã khóa
    </span>
  );
};

export const RoleLabel: React.FC<{ role: UserRole }> = ({ role }) => {
  const map: Record<UserRole, { label: string; cls: string }> = {
    admin: { label: 'Quản trị viên', cls: 'bg-blue-50 text-blue-700 border-blue-200' },
    technician: { label: 'Kỹ thuật viên', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
    customer: { label: 'Khách hàng', cls: 'bg-slate-100 text-slate-700 border-slate-200' },
  };
  const item = map[role];
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 text-xs font-medium rounded border whitespace-nowrap ${item.cls}`}
    >
      {item.label}
    </span>
  );
};
