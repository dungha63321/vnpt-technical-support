/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import { ToastContainer } from './components/common/ToastContainer';
import { DashboardLayout } from './components/layout/DashboardLayout';
import { TicketDetailModal } from './components/tickets/TicketDetailModal';
import { AppProvider, useApp } from './contexts/AppContext';
import { AccountsPage } from './pages/AccountsPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AssignmentPage } from './pages/AssignmentPage';
import { CustomerDashboardPage } from './pages/CustomerDashboardPage';
import { CustomersPage } from './pages/CustomersPage';
import { EquipmentPage } from './pages/EquipmentPage';
import { LoginPage } from './pages/LoginPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { RegisterPage } from './pages/RegisterPage';
import { ReportsPage } from './pages/ReportsPage';
import { TechnicianDashboardPage } from './pages/TechnicianDashboardPage';
import { TechniciansPage } from './pages/TechniciansPage';
import { TicketsPage } from './pages/TicketsPage';

const AppContent: React.FC = () => {
  const { currentUser, activePage, tickets, selectedTicketId, setSelectedTicketId } = useApp();
  const [authView, setAuthView] = useState<'login' | 'register'>('login');
  const [prefillIdentifier, setPrefillIdentifier] = useState<string | undefined>(undefined);
  const [registerNotice, setRegisterNotice] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (currentUser) {
      setAuthView('login');
      setRegisterNotice(undefined);
    }
  }, [currentUser]);

  const selectedTicket = useMemo(
    () => tickets.find((t) => t.id === selectedTicketId) || null,
    [tickets, selectedTicketId]
  );

  if (!currentUser) {
    return (
      <>
        {authView === 'register' ? (
          <RegisterPage
            onSwitchToLogin={(identifier, notice) => {
              setPrefillIdentifier(identifier);
              setRegisterNotice(notice);
              setAuthView('login');
            }}
          />
        ) : (
          <LoginPage
            prefillIdentifier={prefillIdentifier}
            successNotice={registerNotice}
            onSwitchToRegister={() => {
              setRegisterNotice(undefined);
              setAuthView('register');
            }}
          />
        )}
        <ToastContainer />
      </>
    );
  }

  const renderPage = () => {
    if (activePage === 'dashboard') {
      if (currentUser.role === 'admin') return <AdminDashboardPage />;
      if (currentUser.role === 'technician') return <TechnicianDashboardPage />;
      return <CustomerDashboardPage />;
    }

    switch (activePage) {
      case 'tickets':
        return <TicketsPage />;
      case 'assignment':
        return currentUser.role === 'admin' ? <AssignmentPage /> : <TicketsPage />;
      case 'customers':
        return currentUser.role === 'admin' ? <CustomersPage /> : <AdminDashboardPage />;
      case 'technicians':
        return currentUser.role === 'admin' ? <TechniciansPage /> : <AdminDashboardPage />;
      case 'equipment':
        return currentUser.role !== 'customer' ? <EquipmentPage /> : <CustomerDashboardPage />;
      case 'reports':
        return currentUser.role === 'admin' ? <ReportsPage /> : <AdminDashboardPage />;
      case 'accounts':
        return currentUser.role === 'admin' ? <AccountsPage /> : <AdminDashboardPage />;
      case 'notifications':
        return <NotificationsPage />;
      default:
        return <AdminDashboardPage />;
    }
  };

  return (
    <DashboardLayout>
      {renderPage()}
      <TicketDetailModal
        ticket={selectedTicket}
        onClose={() => setSelectedTicketId(null)}
      />
      <ToastContainer />
    </DashboardLayout>
  );
};

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}
