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

  login: (identifier: string, password: string, remember: boolean) => { ok: boolean; error?: string };
  registerCustomer: (payload: {
    fullName: string;
    phone: string;
    email: string;
    username: string;
    password: string;
    address: string;
    autoLogin?: boolean;
  }) => { ok: boolean; errorField?: 'username' | 'email'; error?: string; account?: UserAccount };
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
  }) => Ticket;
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
  ) => void;
  receiveTicket: (ticketId: string) => void;
  assignTechnician: (ticketId: string, technicianId: string, note?: string) => void;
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
  ) => void;
  cancelTicket: (ticketId: string, reason: string) => void;
  deleteTicket: (ticketId: string) => void;
  rateTicket: (ticketId: string, rating: Omit<TicketRating, 'ratedAt'>) => void;

  // Customer operations
  addCustomer: (customer: Omit<Customer, 'id' | 'code' | 'registeredAt'>) => void;
  updateCustomer: (id: string, updates: Partial<Customer>) => void;
  deleteCustomer: (id: string) => void;

  // Technician operations
  addTechnician: (tech: Omit<Technician, 'id' | 'employeeCode' | 'completedHistoricalCount'>) => void;
  updateTechnician: (id: string, updates: Partial<Technician>) => void;
  deleteTechnician: (id: string) => void;

  // Equipment operations
  addEquipment: (eq: Omit<Equipment, 'id' | 'code'>) => void;
  updateEquipment: (id: string, updates: Partial<Equipment>) => void;
  allocateEquipment: (equipmentId: string, customerId: string) => void;
  reclaimEquipment: (equipmentId: string) => void;
  deleteEquipment: (id: string) => void;

  // Account operations
  addAccount: (acc: Omit<UserAccount, 'id' | 'createdAt'>) => void;
  updateAccount: (id: string, updates: Partial<UserAccount>) => void;
  toggleAccountStatus: (id: string, nextStatus: AccountStatus) => void;
  deleteAccount: (id: string) => void;

  // Notifications
  userNotifications: NotificationItem[];
  unreadCount: number;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;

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

  const [tickets, setTickets] = useState<Ticket[]>(() => storageService.getTickets());
  const [customers, setCustomers] = useState<Customer[]>(() => storageService.getCustomers());
  const [technicians, setTechnicians] = useState<Technician[]>(() =>
    storageService.getTechnicians()
  );
  const [equipmentList, setEquipmentList] = useState<Equipment[]>(() =>
    storageService.getEquipment()
  );
  const [accounts, setAccounts] = useState<UserAccount[]>(() => storageService.getAccounts());
  const [notifications, setNotifications] = useState<NotificationItem[]>(() =>
    storageService.getNotifications()
  );
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    storageService.saveTickets(tickets);
  }, [tickets]);

  useEffect(() => {
    storageService.saveCustomers(customers);
  }, [customers]);

  useEffect(() => {
    storageService.saveTechnicians(technicians);
  }, [technicians]);

  useEffect(() => {
    storageService.saveEquipment(equipmentList);
  }, [equipmentList]);

  useEffect(() => {
    storageService.saveAccounts(accounts);
  }, [accounts]);

  useEffect(() => {
    storageService.saveNotifications(notifications);
  }, [notifications]);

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
    (notif: Omit<NotificationItem, 'id' | 'createdAt' | 'isRead'>) => {
      const newNotif: NotificationItem = {
        ...notif,
        id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        createdAt: getNowIso(),
        isRead: false,
      };
      setNotifications((prev) => [newNotif, ...prev]);
    },
    []
  );

  const login = useCallback(
    (identifier: string, password: string, remember: boolean) => {
      const cleanId = identifier.trim().toLowerCase();
      const matched = accounts.find(
        (acc) =>
          (acc.email.toLowerCase() === cleanId || acc.username.toLowerCase() === cleanId) &&
          acc.password === password
      );
      if (!matched) {
        return { ok: false, error: 'Tên đăng nhập/Email hoặc mật khẩu không chính xác.' };
      }
      if (matched.status === 'Đã khóa') {
        return {
          ok: false,
          error: 'Tài khoản này đang bị tạm khóa. Vui lòng liên hệ Quản trị viên VNPT Kiến An.',
        };
      }
      storageService.saveRememberedCredentials(identifier.trim(), remember);
      storageService.saveSession(matched);
      setCurrentUser(matched);
      setActivePage('dashboard');
      setSelectedTicketId(null);
      showToast('success', 'Đăng nhập thành công', `Chào mừng ${matched.fullName} quay trở lại.`);
      return { ok: true };
    },
    [accounts, showToast]
  );

  const registerCustomer = useCallback(
    (payload: {
      fullName: string;
      phone: string;
      email: string;
      username: string;
      password: string;
      address: string;
      autoLogin?: boolean;
    }) => {
      const cleanUsername = payload.username.trim().toLowerCase();
      const cleanEmail = payload.email.trim().toLowerCase();

      if (accounts.some((acc) => acc.username.toLowerCase() === cleanUsername)) {
        return {
          ok: false,
          errorField: 'username' as const,
          error: 'Tên đăng nhập này đã tồn tại trong hệ thống.',
        };
      }

      if (
        accounts.some((acc) => acc.email.toLowerCase() === cleanEmail) ||
        customers.some((c) => c.email.toLowerCase() === cleanEmail)
      ) {
        return {
          ok: false,
          errorField: 'email' as const,
          error: 'Email này đã được đăng ký trước đó.',
        };
      }

      const nowIso = getNowIso();
      const today = nowIso.slice(0, 10);
      const nextNum = String(customers.length + 1).padStart(3, '0');
      const newCustId = `cust-${Date.now()}`;

      const newCustomer: Customer = {
        id: newCustId,
        code: `KH-KA${nextNum}`,
        fullName: payload.fullName.trim(),
        phone: payload.phone.trim(),
        email: payload.email.trim(),
        address: payload.address.trim(),
        servicePackage: 'Gói tiêu chuẩn (Đăng ký trực tuyến)',
        serviceStatus: 'Đang hoạt động',
        registeredAt: today,
      };

      // Public registration strictly assigns the 'customer' role
      const newAccount: UserAccount = {
        id: `acc-cust-${Date.now()}`,
        username: payload.username.trim(),
        fullName: payload.fullName.trim(),
        email: payload.email.trim(),
        password: payload.password,
        role: 'customer',
        status: 'Hoạt động',
        createdAt: today,
        linkedEntityId: newCustId,
      };

      setCustomers((prev) => [newCustomer, ...prev]);
      setAccounts((prev) => [newAccount, ...prev]);

      pushNotification({
        type: 'new_ticket',
        title: `Khách hàng mới đăng ký: ${newCustomer.fullName}`,
        message: `Tài khoản @${newAccount.username} (${newCustomer.code}) vừa được tạo từ cổng khách hàng.`,
        targetRoles: ['admin'],
      });

      if (payload.autoLogin) {
        storageService.saveRememberedCredentials(newAccount.username, true);
        storageService.saveSession(newAccount);
        setCurrentUser(newAccount);
        setActivePage('dashboard');
        setSelectedTicketId(null);
        showToast(
          'success',
          'Đăng ký & đăng nhập thành công',
          `Chào mừng ${newAccount.fullName} đến với cổng hỗ trợ VNPT Kiến An.`
        );
      } else {
        showToast(
          'success',
          'Đăng ký tài khoản thành công',
          `Tài khoản @${newAccount.username} đã sẵn sàng để đăng nhập.`
        );
      }

      return { ok: true, account: newAccount };
    },
    [accounts, customers, pushNotification, showToast]
  );

  const logout = useCallback(() => {
    storageService.saveSession(null);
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
    (payload: {
      customerId: string;
      serviceType: Ticket['serviceType'];
      incidentType: Ticket['incidentType'];
      priority: TicketPriority;
      description: string;
      address?: string;
      technicianId?: string;
    }) => {
      const customer = customers.find((c) => c.id === payload.customerId);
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

      const nextNum = tickets.length + 101;
      const code = `YC-2026-0${nextNum}`;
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

      const newTicket: Ticket = {
        id: `tkt-${Date.now()}`,
        code,
        customerId: payload.customerId,
        customerName: customer?.fullName ?? actor.name,
        customerPhone: customer?.phone ?? '—',
        address: payload.address || customer?.address || 'Quận Kiến An, Hải Phòng',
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

      pushNotification({
        type: tech ? 'assigned' : 'new_ticket',
        title: tech ? `Yêu cầu mới ${code} đã phân công` : `Có yêu cầu hỗ trợ mới ${code}`,
        message: `${newTicket.customerName} - ${newTicket.incidentType}`,
        ticketId: newTicket.id,
        targetRoles: tech ? ['admin', 'technician'] : ['admin'],
        targetEntityId: tech?.id,
      });

      showToast('success', 'Đã tạo yêu cầu hỗ trợ', `Mã yêu cầu ${code} đã được ghi nhận.`);
      return newTicket;
    },
    [customers, technicians, tickets.length, getActorMeta, pushNotification, showToast]
  );

  const updateTicketInfo = useCallback(
    (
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
    ) => {
      setTickets((prev) =>
        prev.map((t) => (t.id === ticketId ? { ...t, ...updates } : t))
      );
      showToast('success', 'Đã cập nhật thông tin yêu cầu');
    },
    [showToast]
  );

  const receiveTicket = useCallback(
    (ticketId: string) => {
      const actor = getActorMeta();
      const nowIso = getNowIso();
      setTickets((prev) =>
        prev.map((t) => {
          if (t.id !== ticketId) return t;
          return {
            ...t,
            status: 'Đã tiếp nhận',
            timeline: [
              ...t.timeline,
              {
                id: `tl-${Date.now()}`,
                timestamp: nowIso,
                status: 'Đã tiếp nhận',
                actorName: actor.name,
                actorRole: actor.role,
                note: 'Đã tiếp nhận yêu cầu và kiểm tra thông tin thuê bao.',
              },
            ],
          };
        })
      );
      showToast('success', 'Đã tiếp nhận yêu cầu');
    },
    [getActorMeta, showToast]
  );

  const assignTechnician = useCallback(
    (ticketId: string, technicianId: string, note?: string) => {
      const tech = technicians.find((item) => item.id === technicianId);
      if (!tech) return;
      const actor = getActorMeta();
      const nowIso = getNowIso();
      let targetTicketCode = '';
      let targetCustomerId = '';

      setTickets((prev) =>
        prev.map((t) => {
          if (t.id !== ticketId) return t;
          targetTicketCode = t.code;
          targetCustomerId = t.customerId;
          const nextStatus: TicketStatus =
            t.status === 'Chờ tiếp nhận' || t.status === 'Đã tiếp nhận'
              ? 'Đã phân công'
              : t.status;
          return {
            ...t,
            technicianId: tech.id,
            technicianName: tech.fullName,
            status: nextStatus,
            timeline: [
              ...t.timeline,
              {
                id: `tl-${Date.now()}`,
                timestamp: nowIso,
                status: nextStatus,
                actorName: actor.name,
                actorRole: actor.role,
                note: note?.trim() || `Phân công kỹ thuật viên ${tech.fullName} xử lý sự cố.`,
              },
            ],
          };
        })
      );

      pushNotification({
        type: 'assigned',
        title: `Phân công xử lý ${targetTicketCode}`,
        message: `Kỹ thuật viên ${tech.fullName} được phân công phụ trách yêu cầu ${targetTicketCode}.`,
        ticketId,
        targetRoles: ['technician', 'customer', 'admin'],
        targetEntityId: tech.id,
      });

      if (targetCustomerId) {
        pushNotification({
          type: 'assigned',
          title: `Yêu cầu ${targetTicketCode} đã có kỹ thuật viên`,
          message: `KTV ${tech.fullName} (${tech.phone}) sẽ liên hệ hỗ trợ bạn.`,
          ticketId,
          targetRoles: ['customer'],
          targetEntityId: targetCustomerId,
        });
      }

      showToast(
        'success',
        'Phân công kỹ thuật viên thành công',
        `Đã giao ${targetTicketCode} cho ${tech.fullName}.`
      );
    },
    [technicians, getActorMeta, pushNotification, showToast]
  );

  const updateTicketProgress = useCallback(
    (
      ticketId: string,
      payload: {
        status: TicketStatus;
        note: string;
        staffNote?: string;
        rootCause?: string;
        resolutionPlan?: string;
        resultSummary?: string;
      }
    ) => {
      const actor = getActorMeta();
      const nowIso = getNowIso();
      let ticketCode = '';
      let customerId = '';

      setTickets((prev) =>
        prev.map((t) => {
          if (t.id !== ticketId) return t;
          ticketCode = t.code;
          customerId = t.customerId;
          return {
            ...t,
            status: payload.status,
            staffNote: payload.staffNote !== undefined ? payload.staffNote : t.staffNote,
            rootCause: payload.rootCause !== undefined ? payload.rootCause : t.rootCause,
            resolutionPlan:
              payload.resolutionPlan !== undefined ? payload.resolutionPlan : t.resolutionPlan,
            resultSummary:
              payload.resultSummary !== undefined ? payload.resultSummary : t.resultSummary,
            completedAt: payload.status === 'Đã hoàn thành' ? nowIso : t.completedAt,
            timeline: [
              ...t.timeline,
              {
                id: `tl-${Date.now()}`,
                timestamp: nowIso,
                status: payload.status,
                actorName: actor.name,
                actorRole: actor.role,
                note: payload.note || `Cập nhật trạng thái sang "${payload.status}".`,
              },
            ],
          };
        })
      );

      pushNotification({
        type: payload.status === 'Đã hoàn thành' ? 'completed' : 'progress',
        title:
          payload.status === 'Đã hoàn thành'
            ? `Yêu cầu ${ticketCode} đã hoàn thành`
            : `Cập nhật tiến độ ${ticketCode}: ${payload.status}`,
        message: payload.note || `${actor.name} đã cập nhật trạng thái xử lý.`,
        ticketId,
        targetRoles: ['admin', 'customer'],
        targetEntityId: customerId,
      });

      showToast('success', 'Cập nhật tiến độ thành công', `Trạng thái mới: ${payload.status}`);
    },
    [getActorMeta, pushNotification, showToast]
  );

  const cancelTicket = useCallback(
    (ticketId: string, reason: string) => {
      const actor = getActorMeta();
      const nowIso = getNowIso();
      setTickets((prev) =>
        prev.map((t) => {
          if (t.id !== ticketId) return t;
          return {
            ...t,
            status: 'Đã hủy',
            staffNote: reason || t.staffNote,
            timeline: [
              ...t.timeline,
              {
                id: `tl-${Date.now()}`,
                timestamp: nowIso,
                status: 'Đã hủy',
                actorName: actor.name,
                actorRole: actor.role,
                note: reason || 'Hủy yêu cầu hỗ trợ.',
              },
            ],
          };
        })
      );
      showToast('info', 'Đã hủy yêu cầu hỗ trợ');
    },
    [getActorMeta, showToast]
  );

  const deleteTicket = useCallback(
    (ticketId: string) => {
      setTickets((prev) => prev.filter((t) => t.id !== ticketId));
      if (selectedTicketId === ticketId) {
        setSelectedTicketId(null);
      }
      showToast('success', 'Đã xóa yêu cầu khỏi hệ thống');
    },
    [selectedTicketId, showToast]
  );

  const rateTicket = useCallback(
    (ticketId: string, rating: Omit<TicketRating, 'ratedAt'>) => {
      const nowIso = getNowIso();
      setTickets((prev) =>
        prev.map((t) =>
          t.id === ticketId
            ? {
                ...t,
                rating: {
                  ...rating,
                  ratedAt: nowIso,
                },
              }
            : t
        )
      );
      showToast('success', 'Cảm ơn đánh giá của bạn!', 'Phản hồi đã được ghi nhận.');
    },
    [showToast]
  );

  // Customer CRUD
  const addCustomer = useCallback(
    (customer: Omit<Customer, 'id' | 'code' | 'registeredAt'>) => {
      const nextNum = String(customers.length + 1).padStart(3, '0');
      const newCust: Customer = {
        ...customer,
        id: `cust-${Date.now()}`,
        code: `KH-KA${nextNum}`,
        registeredAt: getNowIso().slice(0, 10),
      };
      setCustomers((prev) => [newCust, ...prev]);
      showToast('success', 'Thêm khách hàng thành công', `${newCust.fullName} (${newCust.code})`);
    },
    [customers.length, showToast]
  );

  const updateCustomer = useCallback(
    (id: string, updates: Partial<Customer>) => {
      setCustomers((prev) => prev.map((c) => (c.id === id ? { ...c, ...updates } : c)));
      showToast('success', 'Đã cập nhật thông tin khách hàng');
    },
    [showToast]
  );

  const deleteCustomer = useCallback(
    (id: string) => {
      setCustomers((prev) => prev.filter((c) => c.id !== id));
      showToast('success', 'Đã xóa khách hàng');
    },
    [showToast]
  );

  // Technician CRUD
  const addTechnician = useCallback(
    (tech: Omit<Technician, 'id' | 'employeeCode' | 'completedHistoricalCount'>) => {
      const nextNum = String(technicians.length + 1).padStart(2, '0');
      const newTech: Technician = {
        ...tech,
        id: `tech-${Date.now()}`,
        employeeCode: `KTV-KA${nextNum}`,
        completedHistoricalCount: 0,
      };
      setTechnicians((prev) => [newTech, ...prev]);
      showToast('success', 'Thêm kỹ thuật viên thành công', newTech.fullName);
    },
    [technicians.length, showToast]
  );

  const updateTechnician = useCallback(
    (id: string, updates: Partial<Technician>) => {
      setTechnicians((prev) => prev.map((t) => (t.id === id ? { ...t, ...updates } : t)));
      showToast('success', 'Đã cập nhật hồ sơ kỹ thuật viên');
    },
    [showToast]
  );

  const deleteTechnician = useCallback(
    (id: string) => {
      setTechnicians((prev) => prev.filter((t) => t.id !== id));
      showToast('success', 'Đã xóa kỹ thuật viên');
    },
    [showToast]
  );

  // Equipment CRUD
  const addEquipment = useCallback(
    (eq: Omit<Equipment, 'id' | 'code'>) => {
      const nextNum = equipmentList.length + 101;
      const prefix =
        eq.category === 'Modem'
          ? 'ONT'
          : eq.category === 'Router'
          ? 'RTR'
          : eq.category === 'Bộ phát Wi-Fi'
          ? 'MSH'
          : eq.category === 'Switch'
          ? 'SW'
          : eq.category === 'Dây cáp'
          ? 'CAP'
          : 'OTH';
      const newEq: Equipment = {
        ...eq,
        id: `eq-${Date.now()}`,
        code: `TB-${prefix}-${nextNum}`,
      };
      setEquipmentList((prev) => [newEq, ...prev]);
      showToast('success', 'Nhập thiết bị vào kho thành công', `${newEq.name} (${newEq.code})`);
    },
    [equipmentList.length, showToast]
  );

  const updateEquipment = useCallback(
    (id: string, updates: Partial<Equipment>) => {
      setEquipmentList((prev) => prev.map((e) => (e.id === id ? { ...e, ...updates } : e)));
      showToast('success', 'Đã cập nhật thông tin thiết bị');
    },
    [showToast]
  );

  const allocateEquipment = useCallback(
    (equipmentId: string, customerId: string) => {
      const cust = customers.find((c) => c.id === customerId);
      if (!cust) return;
      setEquipmentList((prev) =>
        prev.map((e) =>
          e.id === equipmentId
            ? {
                ...e,
                status: 'Đang sử dụng',
                storageLocation: `Tại địa chỉ khách hàng (${cust.fullName})`,
                assignedCustomerId: cust.id,
                assignedCustomerName: cust.fullName,
              }
            : e
        )
      );
      showToast('success', 'Đã cấp phát thiết bị', `Bàn giao cho khách hàng ${cust.fullName}`);
    },
    [customers, showToast]
  );

  const reclaimEquipment = useCallback(
    (equipmentId: string) => {
      setEquipmentList((prev) =>
        prev.map((e) =>
          e.id === equipmentId
            ? {
                ...e,
                status: 'Sẵn sàng',
                storageLocation: 'Kho VNPT Kiến An - Chờ kiểm kê',
                assignedCustomerId: undefined,
                assignedCustomerName: undefined,
              }
            : e
        )
      );
      showToast('info', 'Đã thu hồi thiết bị về kho');
    },
    [showToast]
  );

  const deleteEquipment = useCallback(
    (id: string) => {
      setEquipmentList((prev) => prev.filter((e) => e.id !== id));
      showToast('success', 'Đã xóa thiết bị khỏi danh sách');
    },
    [showToast]
  );

  // Account CRUD
  const addAccount = useCallback(
    (acc: Omit<UserAccount, 'id' | 'createdAt'>) => {
      const newAcc: UserAccount = {
        ...acc,
        id: `acc-${Date.now()}`,
        createdAt: getNowIso().slice(0, 10),
      };
      setAccounts((prev) => [newAcc, ...prev]);
      showToast('success', 'Tạo tài khoản thành công', `${newAcc.username} (${newAcc.email})`);
    },
    [showToast]
  );

  const updateAccount = useCallback(
    (id: string, updates: Partial<UserAccount>) => {
      setAccounts((prev) => prev.map((a) => (a.id === id ? { ...a, ...updates } : a)));
      showToast('success', 'Đã cập nhật tài khoản');
    },
    [showToast]
  );

  const toggleAccountStatus = useCallback(
    (id: string, nextStatus: AccountStatus) => {
      setAccounts((prev) => prev.map((a) => (a.id === id ? { ...a, status: nextStatus } : a)));
      showToast(
        nextStatus === 'Hoạt động' ? 'success' : 'warning',
        nextStatus === 'Hoạt động' ? 'Đã mở khóa tài khoản' : 'Đã khóa tài khoản'
      );
    },
    [showToast]
  );

  const deleteAccount = useCallback(
    (id: string) => {
      setAccounts((prev) => prev.filter((a) => a.id !== id));
      showToast('success', 'Đã xóa tài khoản');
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

  const markNotificationRead = useCallback((id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    if (!currentUser) return;
    const visibleIds = new Set(userNotifications.map((n) => n.id));
    setNotifications((prev) =>
      prev.map((n) => (visibleIds.has(n.id) ? { ...n, isRead: true } : n))
    );
    showToast('info', 'Đã đánh dấu tất cả thông báo là đã đọc');
  }, [currentUser, userNotifications, showToast]);

  const resetDemoData = useCallback(() => {
    storageService.resetAllDemoData();
    setTickets(storageService.getTickets());
    setCustomers(storageService.getCustomers());
    setTechnicians(storageService.getTechnicians());
    setEquipmentList(storageService.getEquipment());
    setAccounts(storageService.getAccounts());
    setNotifications(storageService.getNotifications());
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
