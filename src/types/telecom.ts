export type UserRole = 'admin' | 'technician' | 'customer';

export type TicketStatus =
  | 'Chờ tiếp nhận'
  | 'Đã tiếp nhận'
  | 'Đã phân công'
  | 'Đang xử lý'
  | 'Chờ khách hàng'
  | 'Đã hoàn thành'
  | 'Đã hủy';

export type TicketPriority = 'Thấp' | 'Trung bình' | 'Cao' | 'Khẩn cấp';

export type IncidentCategory =
  | 'Mất kết nối Internet'
  | 'Wi-Fi yếu / chập chờn'
  | 'Hỏng Modem / ONT'
  | 'Lỗi Router / Mesh'
  | 'Đứt cáp quang'
  | 'Cấu hình mạng / IP tĩnh'
  | 'Sự cố truyền hình MyTV';

export type ServiceType =
  | 'FiberVNN Cá nhân'
  | 'FiberVNN Doanh nghiệp'
  | 'Home Mesh Wi-Fi'
  | 'Internet + MyTV'
  | 'Leased Line';

export type CustomerServiceStatus = 'Đang hoạt động' | 'Tạm ngưng' | 'Chờ lắp đặt';

export type TechnicianWorkStatus = 'Sẵn sàng' | 'Đang đi xử lý' | 'Nghỉ phép' | 'Tạm vắng';

export type EquipmentCategory =
  | 'Modem'
  | 'Router'
  | 'Bộ phát Wi-Fi'
  | 'Switch'
  | 'Dây cáp'
  | 'Thiết bị mạng khác';

export type EquipmentStatus = 'Sẵn sàng' | 'Đang sử dụng' | 'Đang bảo trì' | 'Hư hỏng';

export type AccountStatus = 'Hoạt động' | 'Đã khóa';

export type NotificationType =
  | 'new_ticket'
  | 'assigned'
  | 'progress'
  | 'completed'
  | 'overdue';

export interface TicketTimelineEntry {
  id: string;
  timestamp: string;
  status: TicketStatus;
  actorName: string;
  actorRole: string;
  note: string;
}

export interface TicketRating {
  score: number; // 1 to 5
  comment: string;
  ratedAt: string;
}

export interface Ticket {
  id: string;
  code: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  address: string;
  serviceType: ServiceType;
  incidentType: IncidentCategory;
  description: string;
  createdAt: string;
  slaDueAt: string;
  completedAt?: string;
  technicianId?: string;
  technicianName?: string;
  priority: TicketPriority;
  status: TicketStatus;
  staffNote?: string;
  rootCause?: string;
  resolutionPlan?: string;
  resultSummary?: string;
  rating?: TicketRating;
  timeline: TicketTimelineEntry[];
}

export interface Customer {
  id: string;
  code: string;
  fullName: string;
  phone: string;
  email: string;
  address: string;
  servicePackage: string;
  serviceStatus: CustomerServiceStatus;
  registeredAt: string;
}

export interface Technician {
  id: string;
  employeeCode: string;
  fullName: string;
  phone: string;
  email: string;
  area: string;
  avatarUrl?: string;
  status: TechnicianWorkStatus;
  completedHistoricalCount: number;
  avgResolutionHours: number;
}

export interface Equipment {
  id: string;
  code: string;
  name: string;
  category: EquipmentCategory;
  serialNumber: string;
  importedAt: string;
  status: EquipmentStatus;
  storageLocation: string;
  assignedCustomerId?: string;
  assignedCustomerName?: string;
  notes?: string;
}

export interface UserAccount {
  id: string;
  username: string;
  fullName: string;
  email: string;
  password: string;
  role: UserRole;
  status: AccountStatus;
  createdAt: string;
  linkedEntityId?: string; // technicianId or customerId
  avatarUrl?: string;
}

export interface NotificationItem {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  createdAt: string;
  isRead: boolean;
  ticketId?: string;
  targetRoles: UserRole[];
  targetEntityId?: string;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  title: string;
  message?: string;
}

export type AppPage =
  | 'dashboard'
  | 'tickets'
  | 'assignment'
  | 'customers'
  | 'technicians'
  | 'equipment'
  | 'reports'
  | 'accounts'
  | 'notifications';
