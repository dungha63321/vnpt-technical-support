import {
  INITIAL_ACCOUNTS,
  INITIAL_CUSTOMERS,
  INITIAL_EQUIPMENT,
  INITIAL_NOTIFICATIONS,
  INITIAL_TECHNICIANS,
  INITIAL_TICKETS,
} from '../data/mockData';
import {
  Customer,
  Equipment,
  NotificationItem,
  Technician,
  Ticket,
  UserAccount,
} from '../types/telecom';

const STORAGE_KEYS = {
  TICKETS: 'vnpt_ka_tickets_v2',
  CUSTOMERS: 'vnpt_ka_customers_v2',
  TECHNICIANS: 'vnpt_ka_technicians_v2',
  EQUIPMENT: 'vnpt_ka_equipment_v2',
  ACCOUNTS: 'vnpt_ka_accounts_v2',
  NOTIFICATIONS: 'vnpt_ka_notifications_v2',
  SESSION: 'vnpt_ka_session_v2',
  REMEMBER: 'vnpt_ka_remember_v2',
  TOKEN: 'vnpt_ka_token_v1',
};

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      localStorage.setItem(key, JSON.stringify(fallback));
      return fallback;
    }
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota errors in restricted storage environments
  }
}

/**
 * Repository layer designed for seamless migration to REST API + SQL Server backend.
 * Currently backed by localStorage with realistic initial seed data.
 */
export const storageService = {
  getTickets: (): Ticket[] => safeRead<Ticket[]>(STORAGE_KEYS.TICKETS, INITIAL_TICKETS),
  saveTickets: (tickets: Ticket[]) => safeWrite(STORAGE_KEYS.TICKETS, tickets),

  getCustomers: (): Customer[] => safeRead<Customer[]>(STORAGE_KEYS.CUSTOMERS, INITIAL_CUSTOMERS),
  saveCustomers: (customers: Customer[]) => safeWrite(STORAGE_KEYS.CUSTOMERS, customers),

  getTechnicians: (): Technician[] =>
    safeRead<Technician[]>(STORAGE_KEYS.TECHNICIANS, INITIAL_TECHNICIANS),
  saveTechnicians: (technicians: Technician[]) => safeWrite(STORAGE_KEYS.TECHNICIANS, technicians),

  getEquipment: (): Equipment[] => safeRead<Equipment[]>(STORAGE_KEYS.EQUIPMENT, INITIAL_EQUIPMENT),
  saveEquipment: (equipment: Equipment[]) => safeWrite(STORAGE_KEYS.EQUIPMENT, equipment),

  getAccounts: (): UserAccount[] => safeRead<UserAccount[]>(STORAGE_KEYS.ACCOUNTS, INITIAL_ACCOUNTS),
  saveAccounts: (accounts: UserAccount[]) => safeWrite(STORAGE_KEYS.ACCOUNTS, accounts),

  getNotifications: (): NotificationItem[] =>
    safeRead<NotificationItem[]>(STORAGE_KEYS.NOTIFICATIONS, INITIAL_NOTIFICATIONS),
  saveNotifications: (notifications: NotificationItem[]) =>
    safeWrite(STORAGE_KEYS.NOTIFICATIONS, notifications),

  getSavedSession: (): UserAccount | null => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.SESSION);
      return raw ? (JSON.parse(raw) as UserAccount) : null;
    } catch {
      return null;
    }
  },
  saveSession: (account: UserAccount | null) => {
    try {
      if (account) {
        localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(account));
      } else {
        localStorage.removeItem(STORAGE_KEYS.SESSION);
      }
    } catch {
      // ignore
    }
    
  },
  getToken: (): string | null => {
    try {
      return localStorage.getItem(STORAGE_KEYS.TOKEN);
    } catch {
      return null;
    }
  },

  saveToken: (token: string | null) => {
    try {
      if (token) {
        localStorage.setItem(STORAGE_KEYS.TOKEN, token);
      } else {
        localStorage.removeItem(STORAGE_KEYS.TOKEN);
      }
    } catch {
      // ignore
    }
  },
  getRememberedCredentials: (): { identifier: string; remember: boolean } => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.REMEMBER);
      return raw ? JSON.parse(raw) : { identifier: '', remember: true };
    } catch {
      return { identifier: '', remember: true };
    }
  },
  saveRememberedCredentials: (identifier: string, remember: boolean) => {
    safeWrite(STORAGE_KEYS.REMEMBER, { identifier: remember ? identifier : '', remember });
  },

  resetAllDemoData: () => {
    safeWrite(STORAGE_KEYS.TICKETS, INITIAL_TICKETS);
    safeWrite(STORAGE_KEYS.CUSTOMERS, INITIAL_CUSTOMERS);
    safeWrite(STORAGE_KEYS.TECHNICIANS, INITIAL_TECHNICIANS);
    safeWrite(STORAGE_KEYS.EQUIPMENT, INITIAL_EQUIPMENT);
    safeWrite(STORAGE_KEYS.ACCOUNTS, INITIAL_ACCOUNTS);
    safeWrite(STORAGE_KEYS.NOTIFICATIONS, INITIAL_NOTIFICATIONS);
  },
};
