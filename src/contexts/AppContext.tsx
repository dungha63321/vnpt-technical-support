import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { storageService } from '../services/storageService';
import {
  AccountStatus,
  AppPage,
  Customer,
  Equipment,
  NotificationItem,
  Technician,
  Ticket,
  TicketPriority,
  TicketRating,
  TicketStatus,
  ToastMessage,
  UserAccount,
} from '../types/telecom';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

async function apiFetch(
  input: RequestInfo | URL,
  init: RequestInit = {}
): Promise<Response> {
  const token = storageService.getToken();
 const headers = new Headers(init.headers);

headers.set('ngrok-skip-browser-warning', 'true');

if (token) {
  headers.set('Authorization', `Bearer ${token}`);
}

  const url =
    typeof input === 'string'
      ? input.replace('http://localhost:5000', API_BASE_URL)
      : input instanceof URL
        ? input.toString().replace('http://localhost:5000', API_BASE_URL)
        : input;

  return fetch(url, {
    ...init,
    headers,
  });
}


interface AppContextValue {
  currentUser: UserAccount | null;
  activePage: AppPage;
  setActivePage: (page: AppPage) => void;
  selectedTicketId: string | null;
  setSelectedTicketId: (id: string | null) => void;

  tickets: Ticket[];
  customers: Customer[];
  technicians: Technician[];
  equipmentList: Equipment[];
  accounts: UserAccount[];
  notifications: NotificationItem[];
  toasts: ToastMessage[];

  login: (
  identifier: string,
  password: string,
  remember: boolean
) => Promise<{ ok: boolean; error?: string }>;
    registerCustomer: (payload: {
    fullName: string;
    phone: string;
    email: string;
    username: string;
    password: string;
    address: string;
    autoLogin?: boolean;
  }) => Promise<{
    ok: boolean;
    errorField?: 'username' | 'email';
    error?: string;
    account?: UserAccount;
  }>;
  logout: () => void;
  showToast: (type: ToastMessage['type'], title: string, message?: string) => void;
  dismissToast: (id: string) => void;

  // Ticket operations
  createTicket: (payload: {
    customerId: string;
    serviceType: Ticket['serviceType'];
    incidentType: Ticket['incidentType'];
    priority: TicketPriority;
    description: string;
    address?: string;
    technicianId?: string;
  }) => Promise<Ticket>;
updateTicketInfo: (
  ticketId: string,
  updates: Partial<
    Pick<
      Ticket,
      | 'priority'
      | 'incidentType'
      | 'serviceType'
      | 'description'
      | 'address'
      | 'staffNote'
      | 'rootCause'
      | 'resolutionPlan'
      | 'resultSummary'
    >
  >
) => Promise<void>;

receiveTicket: (ticketId: string) => Promise<void>;

assignTechnician: (
  ticketId: string,
  technicianId: string,
  note?: string
) => Promise<void>;

updateTicketProgress: (
  ticketId: string,
  payload: {
    status: TicketStatus;
    note: string;
    staffNote?: string;
    rootCause?: string;
    resolutionPlan?: string;
    resultSummary?: string;
  }
) => Promise<void>;
  cancelTicket: (ticketId: string, reason: string) => void;
  deleteTicket: (ticketId: string) => void;
  rateTicket: (ticketId: string, rating: Omit<TicketRating, 'ratedAt'>) => void;

  // Customer operations
  addCustomer: (customer: Omit<Customer, 'id' | 'code' | 'registeredAt'>) => void;
  updateCustomer: (id: string, updates: Partial<Customer>) => void;
  deleteCustomer: (id: string) => void;

  // Technician operations
 addTechnician: (tech: Omit<Technician, 'id' | 'employeeCode' | 'completedHistoricalCount'>) => Promise<void>;
updateTechnician: (id: string, updates: Partial<Technician>) => Promise<void>;
deleteTechnician: (id: string) => Promise<void>;
  // Equipment operations
  addEquipment: (eq: Omit<Equipment, 'id' | 'code'>) => Promise<void>;
updateEquipment: (id: string, updates: Partial<Equipment>) => Promise<void>;
  allocateEquipment: (equipmentId: string, customerId: string) => void;
  reclaimEquipment: (equipmentId: string) => void;
  deleteEquipment: (id: string) => Promise<void>;

  // Account operations
    addAccount: (acc: Omit<UserAccount, 'id' | 'createdAt'>) => Promise<void>;
  updateAccount: (id: string, updates: Partial<UserAccount>) => Promise<void>;
  toggleAccountStatus: (id: string, nextStatus: AccountStatus) => Promise<void>;
  deleteAccount: (id: string) => Promise<void>;
  // Notifications
  userNotifications: NotificationItem[];
  unreadCount: number;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;

  resetDemoData: () => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

function getNowIso(): string {
  const now = new Date();
  // Use current time for newly created records during live interaction
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(
    now.getHours()
  )}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(() =>
    storageService.getSavedSession()
  );
  const [activePage, setActivePage] = useState<AppPage>('dashboard');
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);

  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [technicians, setTechnicians] = useState<Technician[]>([]);
  const [equipmentList, setEquipmentList] = useState<Equipment[]>([]);
  const [accounts, setAccounts] = useState<UserAccount[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
    // Tải dữ liệu từ SQL Server sau khi đăng nhập
  useEffect(() => {
    if (!currentUser) {
      setCustomers([]);
      setTickets([]);
      setEquipmentList([]);
      setAccounts([]);
      setNotifications([]);
      return;
    }

    const loadCustomers = async () => {
      try {
        const response = await apiFetch('http://localhost:5000/api/customers');
        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || 'Không thể tải danh sách khách hàng');
        }

        setCustomers(result.data);
      } catch (error) {
        console.error('Lỗi tải danh sách khách hàng:', error);
      }
    };

    const loadTickets = async () => {
      try {
        const response = await apiFetch('http://localhost:5000/api/tickets');
        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || 'Không thể tải danh sách phiếu hỗ trợ');
        }

        setTickets(result.data);
      } catch (error) {
        console.error('Lỗi tải danh sách phiếu hỗ trợ:', error);
      }
    };

    const loadEquipment = async () => {
      try {
        const response = await apiFetch('http://localhost:5000/api/equipment');
        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || 'Không thể tải danh sách thiết bị');
        }

        setEquipmentList(result.data);
      } catch (error) {
        console.error('Lỗi tải danh sách thiết bị:', error);
      }
    };
        const loadTechnicians = async () => {
      try {
        const response = await apiFetch('http://localhost:5000/api/technicians');
        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || 'Không thể tải danh sách kỹ thuật viên');
        }

        setTechnicians(result.data);
      } catch (error) {
        console.error('Lỗi tải danh sách kỹ thuật viên:', error);
      }
    };
    const fetchAccounts = async () => {
      if (currentUser.role !== 'admin') {
        setAccounts([]);
        return;
      }

      try {
        const response = await apiFetch('http://localhost:5000/api/users');
        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || 'Không thể tải danh sách tài khoản');
        }

        setAccounts(result.data);
      } catch (error) {
        console.error('Lỗi tải danh sách tài khoản:', error);
      }
    };

    const loadNotifications = async () => {
      try {
        const response = await apiFetch('http://localhost:5000/api/notifications');
        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || 'Không thể tải thông báo');
        }

        setNotifications(result.data);
      } catch (error) {
        console.error('Lỗi tải thông báo:', error);
      }
    };

    loadCustomers();
    loadTechnicians();
    loadTickets();
    loadEquipment();
    fetchAccounts();
    loadNotifications();
  }, [currentUser]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (type: ToastMessage['type'], title: string, message?: string) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { id, type, title, message }]);
      setTimeout(() => {
        dismissToast(id);
      }, 4200);
    },
    [dismissToast]
  );

  const pushNotification = useCallback(
    async (notif: Omit<NotificationItem, 'id' | 'createdAt' | 'isRead'>) => {
      const newNotif: NotificationItem = {
        ...notif,
        id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        createdAt: getNowIso(),
        isRead: false,
      };

      const response = await apiFetch('http://localhost:5000/api/notifications', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(newNotif),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Không thể lưu thông báo');
      }

      setNotifications((prev) => [newNotif, ...prev]);
    },
    []
  );

  const login = useCallback(
  async (identifier: string, password: string, remember: boolean) => {
    try {
      const response = await apiFetch('http://localhost:5000/api/users/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          identifier: identifier.trim(),
          password,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        return {
          ok: false,
          error: result.message || 'Tên đăng nhập/Email hoặc mật khẩu không chính xác.',
        };
      }

      const matched: UserAccount = result.data;

if (!result.token) {
  return {
    ok: false,
    error: 'Máy chủ không trả về mã xác thực. Vui lòng thử lại.',
  };
}

storageService.saveRememberedCredentials(identifier.trim(), remember);
storageService.saveSession(matched);
storageService.saveToken(result.token);

      setCurrentUser(matched);
      setActivePage('dashboard');
      setSelectedTicketId(null);

      showToast(
        'success',
        'Đăng nhập thành công',
        `Chào mừng ${matched.fullName} quay trở lại.`
      );

      return { ok: true };
    } catch (error) {
      console.error('Lỗi đăng nhập:', error);

      return {
        ok: false,
        error: 'Không thể kết nối máy chủ. Vui lòng kiểm tra backend.',
      };
    }
  },
  [showToast]
);

      const registerCustomer = useCallback(
    async (payload: {
      fullName: string;
      phone: string;
      email: string;
      username: string;
      password: string;
      address: string;
      autoLogin?: boolean;
    }) => {
      try {
        const response = await apiFetch('http://localhost:5000/api/users/register', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            fullName: payload.fullName.trim(),
            phone: payload.phone.trim(),
            email: payload.email.trim(),
            username: payload.username.trim(),
            password: payload.password,
            address: payload.address.trim(),
          }),
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
          return {
            ok: false,
            errorField: result.errorField,
            error: result.message || 'Đăng ký tài khoản không thành công.',
          };
        }

        const newCustomer: Customer = result.data.customer;
        const newAccount: UserAccount = result.data.account;

        setCustomers((prev) => [newCustomer, ...prev]);
        setAccounts((prev) => [newAccount, ...prev]);

        if (payload.autoLogin) {
  const loginResult = await login(
    newAccount.username,
    payload.password,
    true
  );

  if (!loginResult.ok) {
    showToast(
      'success',
      'Đăng ký thành công',
      'Tài khoản đã được tạo. Vui lòng đăng nhập lại.'
    );
  }
} else {
          showToast(
            'success',
            'Đăng ký tài khoản thành công',
            `Tài khoản @${newAccount.username} đã sẵn sàng để đăng nhập.`
          );
        }

        return { ok: true, account: newAccount };
      } catch (error) {
        console.error('Lỗi đăng ký tài khoản:', error);

        return {
          ok: false,
          error: 'Không thể kết nối máy chủ. Vui lòng thử lại.',
        };
      }
    },
    [login, pushNotification, showToast]
  );
  const logout = useCallback(() => {
  storageService.saveSession(null);
  storageService.saveToken(null);
  setCurrentUser(null);
  setSelectedTicketId(null);
  setActivePage('dashboard');
}, []);

  const getActorMeta = useCallback(() => {
    if (!currentUser) return { name: 'Hệ thống', role: 'Hệ thống' };
    const roleLabel =
      currentUser.role === 'admin'
        ? 'Quản trị viên'
        : currentUser.role === 'technician'
        ? 'Kỹ thuật viên'
        : 'Khách hàng';
    return { name: currentUser.fullName, role: roleLabel };
  }, [currentUser]);

  const createTicket = useCallback(
  async (payload: {
    customerId: string;
    serviceType: Ticket['serviceType'];
    incidentType: Ticket['incidentType'];
    priority: TicketPriority;
    description: string;
    address?: string;
    technicianId?: string;
  }): Promise<Ticket> => {
    const customer = customers.find((c) => c.id === payload.customerId);

    if (!customer) {
      throw new Error('Không tìm thấy khách hàng được chọn.');
    }

    const tech = payload.technicianId
      ? technicians.find((t) => t.id === payload.technicianId)
      : undefined;

    const nowIso = getNowIso();

    const slaHours =
      payload.priority === 'Khẩn cấp'
        ? 6
        : payload.priority === 'Cao'
        ? 12
        : payload.priority === 'Trung bình'
        ? 24
        : 48;

    const dueDate = new Date(Date.now() + slaHours * 3600 * 1000);
    const pad = (n: number) => String(n).padStart(2, '0');

    const slaIso = `${dueDate.getFullYear()}-${pad(dueDate.getMonth() + 1)}-${pad(
      dueDate.getDate()
    )}T${pad(dueDate.getHours())}:${pad(dueDate.getMinutes())}:00`;

    const actor = getActorMeta();

    const initialStatus: TicketStatus = tech ? 'Đã phân công' : 'Chờ tiếp nhận';

    const timeline = [
      {
        id: `tl-${Date.now()}-1`,
        timestamp: nowIso,
        status: 'Chờ tiếp nhận' as TicketStatus,
        actorName: actor.name,
        actorRole: actor.role,
        note: 'Tạo yêu cầu hỗ trợ kỹ thuật mới.',
      },
    ];

    if (tech) {
      timeline.push({
        id: `tl-${Date.now()}-2`,
        timestamp: nowIso,
        status: 'Đã phân công',
        actorName: actor.name,
        actorRole: actor.role,
        note: `Phân công trực tiếp cho kỹ thuật viên ${tech.fullName}.`,
      });
    }

    const address =
      payload.address || customer.address || 'Quận Kiến An, Hải Phòng';

    const response = await apiFetch('http://localhost:5000/api/tickets', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        customerId: payload.customerId,
        serviceType: payload.serviceType,
        incidentType: payload.incidentType,
        priority: payload.priority,
        description: payload.description,
        address,
        technicianId: tech?.id,
        technicianName: tech?.fullName,
        status: initialStatus,
        createdAt: nowIso,
        slaDueAt: slaIso,
        timeline,
      }),
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(result.message || 'Không thể tạo yêu cầu hỗ trợ.');
    }

    const newTicket: Ticket = {
      id: result.data.id,
      code: result.data.code,
      customerId: payload.customerId,
      customerName: customer.fullName,
      customerPhone: customer.phone ?? '—',
      address,
      serviceType: payload.serviceType,
      incidentType: payload.incidentType,
      description: payload.description,
      createdAt: nowIso,
      slaDueAt: slaIso,
      technicianId: tech?.id,
      technicianName: tech?.fullName,
      priority: payload.priority,
      status: initialStatus,
      timeline,
    };

    setTickets((prev) => [newTicket, ...prev]);

    await pushNotification({
      type: tech ? 'assigned' : 'new_ticket',
      title: tech
        ? `Yêu cầu mới ${newTicket.code} đã phân công`
        : `Có yêu cầu hỗ trợ mới ${newTicket.code}`,
      message: `${newTicket.customerName} - ${newTicket.incidentType}`,
      ticketId: newTicket.id,
      targetRoles: tech ? ['admin', 'technician'] : ['admin'],
      targetEntityId: tech?.id,
    });

    showToast(
      'success',
      'Đã tạo yêu cầu hỗ trợ',
      `Mã yêu cầu ${newTicket.code} đã được ghi nhận.`
    );

    return newTicket;
  },
  [customers, technicians, getActorMeta, pushNotification, showToast]
);
const updateTicketInfo = useCallback(
  async (
    ticketId: string,
    updates: Partial<
      Pick<
        Ticket,
        | 'priority'
        | 'incidentType'
        | 'serviceType'
        | 'description'
        | 'address'
        | 'staffNote'
        | 'rootCause'
        | 'resolutionPlan'
        | 'resultSummary'
      >
    >
  ): Promise<void> => {
    try {
      const response = await apiFetch(`http://localhost:5000/api/tickets/${ticketId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ updates }),
      });
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Không thể cập nhật yêu cầu.');
      }

      setTickets((prev) =>
        prev.map((ticket) =>
          ticket.id === ticketId ? { ...ticket, ...updates } : ticket
        )
      );

      showToast('success', 'Đã cập nhật yêu cầu hỗ trợ');
    } catch (error) {
      showToast(
        'error',
        'Cập nhật thất bại',
        error instanceof Error ? error.message : 'Không thể kết nối máy chủ.'
      );
      throw error;
    }
  },
  [showToast]
);

const receiveTicket = useCallback(
  async (ticketId: string): Promise<void> => {
    try {
      const ticket = tickets.find((item) => item.id === ticketId);
      if (!ticket) throw new Error('Không tìm thấy yêu cầu hỗ trợ.');

      const actor = getActorMeta();
      const nowIso = getNowIso();

      const timelineEntry = {
        id: `tl-${Date.now()}`,
        timestamp: nowIso,
        status: 'Đã tiếp nhận' as TicketStatus,
        actorName: actor.name,
        actorRole: actor.role,
        note: 'Đã tiếp nhận yêu cầu và kiểm tra thông tin thuê bao.',
      };

      const response = await apiFetch(`http://localhost:5000/api/tickets/${ticketId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          updates: { status: 'Đã tiếp nhận' },
          timelineEntry,
        }),
      });
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Không thể tiếp nhận yêu cầu.');
      }

      setTickets((prev) =>
        prev.map((t) =>
          t.id === ticketId
            ? { ...t, status: 'Đã tiếp nhận', timeline: [...t.timeline, timelineEntry] }
            : t
        )
      );

      showToast('success', 'Đã tiếp nhận yêu cầu');
    } catch (error) {
      showToast(
        'error',
        'Tiếp nhận thất bại',
        error instanceof Error ? error.message : 'Không thể kết nối máy chủ.'
      );
      throw error;
    }
  },
  [tickets, getActorMeta, showToast]
);

const assignTechnician = useCallback(
  async (ticketId: string, technicianId: string, note?: string): Promise<void> => {
    try {
      const ticket = tickets.find((item) => item.id === ticketId);
      if (!ticket) throw new Error('Không tìm thấy yêu cầu hỗ trợ.');

      const tech = technicians.find((item) => item.id === technicianId);
      if (!tech) throw new Error('Không tìm thấy kỹ thuật viên.');

      const actor = getActorMeta();
      const nowIso = getNowIso();

      const nextStatus: TicketStatus =
        ticket.status === 'Chờ tiếp nhận' || ticket.status === 'Đã tiếp nhận'
          ? 'Đã phân công'
          : ticket.status;

      const timelineEntry = {
        id: `tl-${Date.now()}`,
        timestamp: nowIso,
        status: nextStatus,
        actorName: actor.name,
        actorRole: actor.role,
        note: note?.trim() || `Phân công kỹ thuật viên ${tech.fullName} xử lý sự cố.`,
      };

      const response = await apiFetch(`http://localhost:5000/api/tickets/${ticketId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          updates: {
            technicianId: tech.id,
            technicianName: tech.fullName,
            status: nextStatus,
          },
          timelineEntry,
        }),
      });
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Không thể phân công kỹ thuật viên.');
      }

      setTickets((prev) =>
        prev.map((t) =>
          t.id === ticketId
            ? {
                ...t,
                technicianId: tech.id,
                technicianName: tech.fullName,
                status: nextStatus,
                timeline: [...t.timeline, timelineEntry],
              }
            : t
        )
      );

      await pushNotification({
        type: 'assigned',
        title: `Phân công xử lý ${ticket.code}`,
        message: `Kỹ thuật viên ${tech.fullName} được phân công phụ trách yêu cầu ${ticket.code}.`,
        ticketId,
        targetRoles: ['technician', 'customer', 'admin'],
        targetEntityId: tech.id,
      });

      await pushNotification({
        type: 'assigned',
        title: `Yêu cầu ${ticket.code} đã có kỹ thuật viên`,
        message: `KTV ${tech.fullName} (${tech.phone}) sẽ liên hệ hỗ trợ bạn.`,
        ticketId,
        targetRoles: ['customer'],
        targetEntityId: ticket.customerId,
      });

      showToast(
        'success',
        'Phân công kỹ thuật viên thành công',
        `Đã giao ${ticket.code} cho ${tech.fullName}.`
      );
    } catch (error) {
      showToast(
        'error',
        'Phân công thất bại',
        error instanceof Error ? error.message : 'Không thể kết nối máy chủ.'
      );
      throw error;
    }
  },
  [tickets, technicians, getActorMeta, pushNotification, showToast]
);

const updateTicketProgress = useCallback(
  async (
    ticketId: string,
    payload: {
      status: TicketStatus;
      note: string;
      staffNote?: string;
      rootCause?: string;
      resolutionPlan?: string;
      resultSummary?: string;
    }
  ): Promise<void> => {
    try {
      const ticket = tickets.find((item) => item.id === ticketId);
      if (!ticket) throw new Error('Không tìm thấy yêu cầu hỗ trợ.');

      const actor = getActorMeta();
      const nowIso = getNowIso();

      const updates: Record<string, unknown> = {
        status: payload.status,
        completedAt:
          payload.status === 'Đã hoàn thành' ? nowIso : ticket.completedAt ?? null,
      };

      if (payload.staffNote !== undefined) updates.staffNote = payload.staffNote;
      if (payload.rootCause !== undefined) updates.rootCause = payload.rootCause;
      if (payload.resolutionPlan !== undefined) updates.resolutionPlan = payload.resolutionPlan;
      if (payload.resultSummary !== undefined) updates.resultSummary = payload.resultSummary;

      const timelineEntry = {
        id: `tl-${Date.now()}`,
        timestamp: nowIso,
        status: payload.status,
        actorName: actor.name,
        actorRole: actor.role,
        note: payload.note || `Cập nhật trạng thái sang "${payload.status}".`,
      };

      const response = await apiFetch(`http://localhost:5000/api/tickets/${ticketId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ updates, timelineEntry }),
      });
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Không thể cập nhật tiến độ.');
      }

      setTickets((prev) =>
        prev.map((t) =>
          t.id === ticketId
            ? {
                ...t,
                status: payload.status,
                staffNote: payload.staffNote !== undefined ? payload.staffNote : t.staffNote,
                rootCause: payload.rootCause !== undefined ? payload.rootCause : t.rootCause,
                resolutionPlan:
                  payload.resolutionPlan !== undefined ? payload.resolutionPlan : t.resolutionPlan,
                resultSummary:
                  payload.resultSummary !== undefined ? payload.resultSummary : t.resultSummary,
                completedAt:
                  payload.status === 'Đã hoàn thành' ? nowIso : t.completedAt,
                timeline: [...t.timeline, timelineEntry],
              }
            : t
        )
      );

      await pushNotification({
        type: payload.status === 'Đã hoàn thành' ? 'completed' : 'progress',
        title:
          payload.status === 'Đã hoàn thành'
            ? `Yêu cầu ${ticket.code} đã hoàn thành`
            : `Cập nhật tiến độ ${ticket.code}: ${payload.status}`,
        message: payload.note || `${actor.name} đã cập nhật trạng thái xử lý.`,
        ticketId,
        targetRoles: ['admin', 'customer'],
        targetEntityId: ticket.customerId,
      });

      showToast('success', 'Cập nhật tiến độ thành công', `Trạng thái mới: ${payload.status}`);
    } catch (error) {
      showToast(
        'error',
        'Cập nhật tiến độ thất bại',
        error instanceof Error ? error.message : 'Không thể kết nối máy chủ.'
      );
      throw error;
    }
  },
  [tickets, getActorMeta, pushNotification, showToast]
);

const cancelTicket = useCallback(
  async (ticketId: string, reason: string): Promise<void> => {
    try {
      const ticket = tickets.find((item) => item.id === ticketId);
      if (!ticket) throw new Error('Không tìm thấy yêu cầu hỗ trợ.');

      const actor = getActorMeta();
      const nowIso = getNowIso();

      const timelineEntry = {
        id: `tl-${Date.now()}`,
        timestamp: nowIso,
        status: 'Đã hủy' as TicketStatus,
        actorName: actor.name,
        actorRole: actor.role,
        note: reason || 'Hủy yêu cầu hỗ trợ.',
      };

      const response = await apiFetch(`http://localhost:5000/api/tickets/${ticketId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          updates: {
            status: 'Đã hủy',
            staffNote: reason || ticket.staffNote || '',
          },
          timelineEntry,
        }),
      });
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Không thể hủy yêu cầu.');
      }

      setTickets((prev) =>
        prev.map((t) =>
          t.id === ticketId
            ? {
                ...t,
                status: 'Đã hủy',
                staffNote: reason || t.staffNote,
                timeline: [...t.timeline, timelineEntry],
              }
            : t
        )
      );

      showToast('info', 'Đã hủy yêu cầu hỗ trợ');
    } catch (error) {
      showToast(
        'error',
        'Hủy yêu cầu thất bại',
        error instanceof Error ? error.message : 'Không thể kết nối máy chủ.'
      );
      throw error;
    }
  },
  [tickets, getActorMeta, showToast]
);

const deleteTicket = useCallback(
  async (ticketId: string): Promise<void> => {
    try {
      const response = await apiFetch(`http://localhost:5000/api/tickets/${ticketId}`, {
        method: 'DELETE',
      });
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Không thể xóa yêu cầu.');
      }

      setTickets((prev) => prev.filter((t) => t.id !== ticketId));

      if (selectedTicketId === ticketId) {
        setSelectedTicketId(null);
      }

      showToast('success', 'Đã xóa yêu cầu khỏi hệ thống');
    } catch (error) {
      showToast(
        'error',
        'Xóa yêu cầu thất bại',
        error instanceof Error ? error.message : 'Không thể kết nối máy chủ.'
      );
      throw error;
    }
  },
  [selectedTicketId, showToast]
);

const rateTicket = useCallback(
  async (
    ticketId: string,
    rating: Omit<TicketRating, 'ratedAt'>
  ): Promise<void> => {
    try {
      const nowIso = getNowIso();

      const savedRating = {
        ...rating,
        ratedAt: nowIso,
      };

      const response = await apiFetch(`http://localhost:5000/api/tickets/${ticketId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rating: savedRating }),
      });
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Không thể gửi đánh giá.');
      }

      setTickets((prev) =>
        prev.map((t) =>
          t.id === ticketId ? { ...t, rating: savedRating } : t
        )
      );

      showToast('success', 'Cảm ơn đánh giá của bạn!', 'Phản hồi đã được ghi nhận.');
    } catch (error) {
      showToast(
        'error',
        'Gửi đánh giá thất bại',
        error instanceof Error ? error.message : 'Không thể kết nối máy chủ.'
      );
      throw error;
    }
  },
  [showToast]
);

 // Customer CRUD
const addCustomer = useCallback(
  async (customer: Omit<Customer, 'id' | 'code' | 'registeredAt'>) => {
    try {
      const response = await apiFetch('http://localhost:5000/api/customers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(customer),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Không thể thêm khách hàng');
      }

      setCustomers((prev) => [result.data, ...prev]);
      showToast(
        'success',
        'Thêm khách hàng thành công',
        `${result.data.fullName} (${result.data.code})`
      );
    } catch (error) {
      console.error('Lỗi thêm khách hàng:', error);
      showToast('error', 'Thêm khách hàng thất bại', 'Vui lòng kiểm tra kết nối backend.');
    }
  },
  [showToast]
);

const updateCustomer = useCallback(
  async (id: string, updates: Partial<Customer>) => {
    try {
      const response = await apiFetch(`http://localhost:5000/api/customers/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Không thể cập nhật khách hàng');
      }

      setCustomers((prev) =>
        prev.map((c) => (c.id === id ? result.data : c))
      );
      showToast('success', 'Đã cập nhật thông tin khách hàng');
    } catch (error) {
      console.error('Lỗi cập nhật khách hàng:', error);
      showToast('error', 'Cập nhật thất bại', 'Vui lòng kiểm tra kết nối backend.');
    }
  },
  [showToast]
);

const deleteCustomer = useCallback(
  async (id: string) => {
    try {
      const response = await apiFetch(`http://localhost:5000/api/customers/${id}`, {
        method: 'DELETE',
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Không thể xóa khách hàng');
      }

      setCustomers((prev) => prev.filter((c) => c.id !== id));
      showToast('success', 'Đã xóa khách hàng');
    } catch (error) {
      console.error('Lỗi xóa khách hàng:', error);
      showToast('error', 'Xóa khách hàng thất bại', 'Khách hàng có thể đang có yêu cầu hỗ trợ liên quan.');
    }
  },
  [showToast]
);
  // Technician CRUD
  // Technician CRUD - kết nối SQL Server
  const addTechnician = useCallback(
    async (tech: Omit<Technician, 'id' | 'employeeCode' | 'completedHistoricalCount'>) => {
      try {
        const response = await apiFetch('http://localhost:5000/api/technicians', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(tech),
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || 'Không thể thêm kỹ thuật viên');
        }

        setTechnicians((prev) => [result.data, ...prev]);
        showToast('success', 'Thêm kỹ thuật viên thành công', result.data.fullName);
      } catch (error) {
        console.error('Lỗi thêm kỹ thuật viên:', error);
        showToast('error', 'Thêm kỹ thuật viên thất bại');
      }
    },
    [showToast]
  );

  const updateTechnician = useCallback(
    async (id: string, updates: Partial<Technician>) => {
      try {
        const currentTech = technicians.find((t) => t.id === id);

        if (!currentTech) {
          throw new Error('Không tìm thấy kỹ thuật viên');
        }

        const updatedTech = { ...currentTech, ...updates };

        const response = await apiFetch(`http://localhost:5000/api/technicians/${id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(updatedTech),
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || 'Không thể cập nhật kỹ thuật viên');
        }

        setTechnicians((prev) =>
          prev.map((t) => (t.id === id ? result.data : t))
        );

        showToast('success', 'Đã cập nhật hồ sơ kỹ thuật viên');
      } catch (error) {
        console.error('Lỗi cập nhật kỹ thuật viên:', error);
        showToast('error', 'Cập nhật kỹ thuật viên thất bại');
      }
    },
    [technicians, showToast]
  );

  const deleteTechnician = useCallback(
    async (id: string) => {
      try {
        const response = await apiFetch(`http://localhost:5000/api/technicians/${id}`, {
          method: 'DELETE',
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || 'Không thể xóa kỹ thuật viên');
        }

        setTechnicians((prev) => prev.filter((t) => t.id !== id));
        showToast('success', 'Đã xóa kỹ thuật viên');
      } catch (error) {
        console.error('Lỗi xóa kỹ thuật viên:', error);
        showToast('error', 'Không thể xóa kỹ thuật viên. Có thể đang được gán yêu cầu hỗ trợ.');
      }
    },
    [showToast]
  );

  
  // Equipment CRUD - kết nối SQL Server
  const addEquipment = useCallback(
    async (eq: Omit<Equipment, 'id' | 'code'>) => {
      try {
        const response = await apiFetch('http://localhost:5000/api/equipment', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(eq),
        });
        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || 'Không thể thêm thiết bị');
        }

        setEquipmentList((prev) => [result.data, ...prev]);
        showToast('success', 'Nhập thiết bị vào kho thành công', `${result.data.name} (${result.data.code})`);
      } catch (error) {
        console.error('Lỗi thêm thiết bị:', error);
        showToast('error', 'Thêm thiết bị thất bại');
      }
    },
    [showToast]
  );

  const updateEquipment = useCallback(
    async (id: string, updates: Partial<Equipment>) => {
      try {
        const current = equipmentList.find((e) => e.id === id);
        if (!current) throw new Error('Không tìm thấy thiết bị');

        const response = await apiFetch(`http://localhost:5000/api/equipment/${id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...current, ...updates }),
        });
        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || 'Không thể cập nhật thiết bị');
        }

        setEquipmentList((prev) => prev.map((e) => e.id === id ? result.data : e));
        showToast('success', 'Đã cập nhật thông tin thiết bị');
      } catch (error) {
        console.error('Lỗi cập nhật thiết bị:', error);
        showToast('error', 'Cập nhật thiết bị thất bại');
      }
    },
    [equipmentList, showToast]
  );

  const allocateEquipment = useCallback(
    async (equipmentId: string, customerId: string) => {
      try {
        const cust = customers.find((c) => c.id === customerId);
        const current = equipmentList.find((e) => e.id === equipmentId);
        if (!cust || !current) throw new Error('Không tìm thấy khách hàng hoặc thiết bị');

        const response = await apiFetch(`http://localhost:5000/api/equipment/${equipmentId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...current,
            status: 'Đang sử dụng',
            storageLocation: `Tại địa chỉ khách hàng (${cust.fullName})`,
            assignedCustomerId: cust.id,
            assignedCustomerName: cust.fullName,
          }),
        });
        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || 'Không thể cấp phát thiết bị');
        }

        setEquipmentList((prev) => prev.map((e) => e.id === equipmentId ? result.data : e));
        showToast('success', 'Đã cấp phát thiết bị', `Bàn giao cho khách hàng ${cust.fullName}`);
      } catch (error) {
        console.error('Lỗi cấp phát thiết bị:', error);
        showToast('error', 'Cấp phát thiết bị thất bại');
      }
    },
    [customers, equipmentList, showToast]
  );

  const reclaimEquipment = useCallback(
    async (equipmentId: string) => {
      try {
        const current = equipmentList.find((e) => e.id === equipmentId);
        if (!current) throw new Error('Không tìm thấy thiết bị');

        const response = await apiFetch(`http://localhost:5000/api/equipment/${equipmentId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...current,
            status: 'Sẵn sàng',
            storageLocation: 'Kho VNPT Kiến An - Chờ kiểm kê',
            assignedCustomerId: null,
            assignedCustomerName: undefined,
          }),
        });
        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || 'Không thể thu hồi thiết bị');
        }

        setEquipmentList((prev) => prev.map((e) => e.id === equipmentId ? result.data : e));
        showToast('info', 'Đã thu hồi thiết bị về kho');
      } catch (error) {
        console.error('Lỗi thu hồi thiết bị:', error);
        showToast('error', 'Thu hồi thiết bị thất bại');
      }
    },
    [equipmentList, showToast]
  );

  const deleteEquipment = useCallback(
    async (id: string) => {
      try {
        const response = await apiFetch(`http://localhost:5000/api/equipment/${id}`, {
          method: 'DELETE',
        });
        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || 'Không thể xóa thiết bị');
        }

        setEquipmentList((prev) => prev.filter((e) => e.id !== id));
        showToast('success', 'Đã xóa thiết bị khỏi danh sách');
      } catch (error) {
        console.error('Lỗi xóa thiết bị:', error);
        showToast('error', 'Không thể xóa thiết bị. Kiểm tra xem thiết bị có đang được sử dụng không.');
      }
    },
    [showToast]
  );


  // Account CRUD
    // Thêm tài khoản vào SQL Server
  const addAccount = useCallback(
    async (acc: Omit<UserAccount, 'id' | 'createdAt'>) => {
      try {
        const response = await apiFetch('http://localhost:5000/api/users', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(acc),
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || 'Không thể tạo tài khoản.');
        }

        const newAccount: UserAccount = result.data;

        setAccounts((prev) => [newAccount, ...prev]);

        showToast(
          'success',
          'Tạo tài khoản thành công',
          `${newAccount.username} (${newAccount.email})`
        );
      } catch (error) {
        console.error('Lỗi thêm tài khoản:', error);
        showToast(
          'error',
          'Không thể tạo tài khoản',
          error instanceof Error ? error.message : 'Vui lòng thử lại.'
        );
      }
    },
    [showToast]
  );

  // Cập nhật tài khoản trong SQL Server
  const updateAccount = useCallback(
    async (id: string, updates: Partial<UserAccount>) => {
      try {
        const currentAccount = accounts.find((account) => account.id === id);

        if (!currentAccount) {
          throw new Error('Không tìm thấy tài khoản.');
        }

        const updatedData = {
          ...currentAccount,
          ...updates,
          password: updates.password?.trim() ? updates.password : undefined,
        };

        const response = await apiFetch(`http://localhost:5000/api/users/${id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(updatedData),
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || 'Không thể cập nhật tài khoản.');
        }

        const updatedAccount: UserAccount = result.data;

        setAccounts((prev) =>
          prev.map((account) =>
            account.id === id ? updatedAccount : account
          )
        );

        showToast('success', 'Đã cập nhật tài khoản');
      } catch (error) {
        console.error('Lỗi cập nhật tài khoản:', error);
        showToast(
          'error',
          'Không thể cập nhật tài khoản',
          error instanceof Error ? error.message : 'Vui lòng thử lại.'
        );
      }
    },
    [accounts, showToast]
  );

  // Khóa hoặc mở khóa tài khoản trong SQL Server
  const toggleAccountStatus = useCallback(
    async (id: string, nextStatus: AccountStatus) => {
      try {
        const currentAccount = accounts.find((account) => account.id === id);

        if (!currentAccount) {
          throw new Error('Không tìm thấy tài khoản.');
        }

        const response = await apiFetch(`http://localhost:5000/api/users/${id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            ...currentAccount,
            status: nextStatus,
            password: undefined,
          }),
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || 'Không thể thay đổi trạng thái tài khoản.');
        }

        const updatedAccount: UserAccount = result.data;

        setAccounts((prev) =>
          prev.map((account) =>
            account.id === id ? updatedAccount : account
          )
        );

        showToast(
          nextStatus === 'Hoạt động' ? 'success' : 'warning',
          nextStatus === 'Hoạt động'
            ? 'Đã mở khóa tài khoản'
            : 'Đã khóa tài khoản'
        );
      } catch (error) {
        console.error('Lỗi thay đổi trạng thái tài khoản:', error);
        showToast(
          'error',
          'Không thể thay đổi trạng thái',
          error instanceof Error ? error.message : 'Vui lòng thử lại.'
        );
      }
    },
    [accounts, showToast]
  );

  // Xóa tài khoản khỏi SQL Server
  const deleteAccount = useCallback(
    async (id: string) => {
      try {
        const response = await apiFetch(`http://localhost:5000/api/users/${id}`, {
          method: 'DELETE',
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || 'Không thể xóa tài khoản.');
        }

        setAccounts((prev) =>
          prev.filter((account) => account.id !== id)
        );

        showToast('success', 'Đã xóa tài khoản');
      } catch (error) {
        console.error('Lỗi xóa tài khoản:', error);
        showToast(
          'error',
          'Không thể xóa tài khoản',
          error instanceof Error ? error.message : 'Vui lòng thử lại.'
        );
      }
    },
    [showToast]
  );

  // Notifications filtered by role & user
  const userNotifications = useMemo(() => {
    if (!currentUser) return [];
    return notifications.filter((n) => {
      if (!n.targetRoles.includes(currentUser.role)) return false;
      if (currentUser.role === 'admin') return true;
      if (n.targetEntityId && currentUser.linkedEntityId) {
        return n.targetEntityId === currentUser.linkedEntityId;
      }
      return true;
    });
  }, [currentUser, notifications]);

  const unreadCount = useMemo(
    () => userNotifications.filter((n) => !n.isRead).length,
    [userNotifications]
  );

  const markNotificationRead = useCallback(async (id: string): Promise<void> => {
    try {
      const response = await apiFetch(
        `http://localhost:5000/api/notifications/${encodeURIComponent(id)}/read`,
        { method: 'PUT' }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Không thể đánh dấu thông báo đã đọc');
      }

      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
      );
    } catch (error) {
      console.error('Lỗi đánh dấu thông báo:', error);
      showToast(
        'error',
        'Cập nhật thông báo thất bại',
        error instanceof Error ? error.message : 'Không thể kết nối máy chủ.'
      );
    }
  }, [showToast]);

  const markAllNotificationsRead = useCallback(async (): Promise<void> => {
    if (!currentUser) return;

    try {
      const response = await apiFetch(
        'http://localhost:5000/api/notifications/read-all',
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            targetRoles: [currentUser.role],
            targetEntityId:
              currentUser.role === 'admin'
                ? null
                : currentUser.linkedEntityId || null,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Không thể đánh dấu tất cả thông báo');
      }

      const visibleIds = new Set(userNotifications.map((n) => n.id));

      setNotifications((prev) =>
        prev.map((n) =>
          visibleIds.has(n.id) ? { ...n, isRead: true } : n
        )
      );

      showToast('info', 'Đã đánh dấu tất cả thông báo là đã đọc');
    } catch (error) {
      console.error('Lỗi đánh dấu tất cả thông báo:', error);
      showToast(
        'error',
        'Cập nhật thông báo thất bại',
        error instanceof Error ? error.message : 'Không thể kết nối máy chủ.'
      );
    }
  }, [currentUser, userNotifications, showToast]);

  const resetDemoData = useCallback(() => {
    storageService.resetAllDemoData();
    setTickets(storageService.getTickets());
    setCustomers(storageService.getCustomers());
    setTechnicians(storageService.getTechnicians());
    setEquipmentList(storageService.getEquipment());
    setAccounts(storageService.getAccounts());
    showToast('info', 'Đã khôi phục dữ liệu mẫu ban đầu');
  }, [showToast]);

  return (
    <AppContext.Provider
      value={{
        currentUser,
        activePage,
        setActivePage,
        selectedTicketId,
        setSelectedTicketId,
        tickets,
        customers,
        technicians,
        equipmentList,
        accounts,
        notifications,
        toasts,
        login,
        registerCustomer,
        logout,
        showToast,
        dismissToast,
        createTicket,
        updateTicketInfo,
        receiveTicket,
        assignTechnician,
        updateTicketProgress,
        cancelTicket,
        deleteTicket,
        rateTicket,
        addCustomer,
        updateCustomer,
        deleteCustomer,
        addTechnician,
        updateTechnician,
        deleteTechnician,
        addEquipment,
        updateEquipment,
        allocateEquipment,
        reclaimEquipment,
        deleteEquipment,
        addAccount,
        updateAccount,
        toggleAccountStatus,
        deleteAccount,
        userNotifications,
        unreadCount,
        markNotificationRead,
        markAllNotificationsRead,
        resetDemoData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}


