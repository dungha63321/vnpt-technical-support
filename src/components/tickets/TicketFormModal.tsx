import React, { useEffect, useState } from 'react';
import { useApp } from '../../contexts/AppContext';
import {
  IncidentCategory,
  ServiceType,
  Ticket,
  TicketPriority,
} from '../../types/telecom';
import { Modal } from '../common/Modal';

interface TicketFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingTicket?: Ticket | null;
}

const SERVICE_TYPES: ServiceType[] = [
  'FiberVNN Cá nhân',
  'FiberVNN Doanh nghiệp',
  'Home Mesh Wi-Fi',
  'Internet + MyTV',
  'Leased Line',
];

const INCIDENT_TYPES: IncidentCategory[] = [
  'Mất kết nối Internet',
  'Wi-Fi yếu / chập chờn',
  'Hỏng Modem / ONT',
  'Lỗi Router / Mesh',
  'Đứt cáp quang',
  'Cấu hình mạng / IP tĩnh',
  'Sự cố truyền hình MyTV',
];

const PRIORITIES: TicketPriority[] = ['Thấp', 'Trung bình', 'Cao', 'Khẩn cấp'];

export const TicketFormModal: React.FC<TicketFormModalProps> = ({
  isOpen,
  onClose,
  editingTicket,
}) => {
  const { currentUser, customers, technicians, createTicket, updateTicketInfo } = useApp();

  const isCustomerRole = currentUser?.role === 'customer';
  const defaultCustomerId = isCustomerRole
    ? currentUser?.linkedEntityId || customers[0]?.id || ''
    : customers[0]?.id || '';

  const [customerId, setCustomerId] = useState(defaultCustomerId);
  const [serviceType, setServiceType] = useState<ServiceType>('Home Mesh Wi-Fi');
  const [incidentType, setIncidentType] = useState<IncidentCategory>('Mất kết nối Internet');
  const [priority, setPriority] = useState<TicketPriority>('Trung bình');
  const [address, setAddress] = useState('');
  const [description, setDescription] = useState('');
  const [technicianId, setTechnicianId] = useState('');
  const [staffNote, setStaffNote] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (editingTicket) {
      setCustomerId(editingTicket.customerId);
      setServiceType(editingTicket.serviceType);
      setIncidentType(editingTicket.incidentType);
      setPriority(editingTicket.priority);
      setAddress(editingTicket.address);
      setDescription(editingTicket.description);
      setTechnicianId(editingTicket.technicianId || '');
      setStaffNote(editingTicket.staffNote || '');
    } else {
      const targetCust = customers.find((c) => c.id === defaultCustomerId) || customers[0];
      setCustomerId(targetCust?.id || '');
      setServiceType('Home Mesh Wi-Fi');
      setIncidentType('Mất kết nối Internet');
      setPriority('Trung bình');
      setAddress(targetCust?.address || '');
      setDescription('');
      setTechnicianId('');
      setStaffNote('');
    }
  }, [isOpen, editingTicket, customers, defaultCustomerId]);

  const handleCustomerChange = (id: string) => {
    setCustomerId(id);
    const found = customers.find((c) => c.id === id);
    if (found) {
      setAddress(found.address);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault();

  if (!customerId) {
    setError('Vui lòng chọn khách hàng.');
    return;
  }

  if (!address.trim()) {
    setError('Vui lòng nhập địa chỉ cần hỗ trợ.');
    return;
  }

  if (!description.trim()) {
    setError('Vui lòng mô tả chi tiết sự cố.');
    return;
  }

  setLoading(true);
  setError('');

  try {
    if (editingTicket) {
      await updateTicketInfo(editingTicket.id, {
        serviceType,
        incidentType,
        priority,
        address: address.trim(),
        description: description.trim(),
        staffNote: staffNote.trim(),
      });
    } else {
      await createTicket({
        customerId,
        serviceType,
        incidentType,
        priority,
        address: address.trim(),
        description: description.trim(),
        technicianId: technicianId || undefined,
      });
    }

    onClose();
  } catch (err) {
    setError(
      err instanceof Error
        ? err.message
        : 'Không thể lưu yêu cầu hỗ trợ. Vui lòng thử lại.'
    );
  } finally {
    setLoading(false);
  }
};

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editingTicket ? `Chỉnh sửa yêu cầu ${editingTicket.code}` : 'Tạo yêu cầu hỗ trợ mới'}
      subtitle={
        editingTicket
          ? 'Cập nhật thông tin tiếp nhận sự cố kỹ thuật'
          : 'Nhập thông tin sự cố Internet, Wi-Fi, Modem hoặc thiết bị viễn thông'
      }
      maxWidth="lg"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
          >
            Hủy bỏ
          </button>
          <button
  type="submit"
  form="ticket-form"
  disabled={loading}
  className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
>
  {loading
    ? 'Đang lưu...'
    : editingTicket
    ? 'Lưu thay đổi'
    : 'Gửi yêu cầu'}
</button>
        </>
      }
    >
      <form id="ticket-form" onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Khách hàng
            </label>
            <select
              value={customerId}
              disabled={isCustomerRole || Boolean(editingTicket)}
              onChange={(e) => handleCustomerChange(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white disabled:bg-slate-100 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
            >
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.fullName} ({c.phone})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Loại dịch vụ
            </label>
            <select
              value={serviceType}
              onChange={(e) => setServiceType(e.target.value as ServiceType)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
            >
              {SERVICE_TYPES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Loại sự cố
            </label>
            <select
              value={incidentType}
              onChange={(e) => setIncidentType(e.target.value as IncidentCategory)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
            >
              {INCIDENT_TYPES.map((it) => (
                <option key={it} value={it}>
                  {it}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Mức độ ưu tiên
            </label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as TicketPriority)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
            >
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Địa chỉ cần hỗ trợ
          </label>
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Số nhà, đường, phường, quận Kiến An..."
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Mô tả chi tiết sự cố
          </label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Mô tả tình trạng đèn tín hiệu modem, thời điểm phát sinh sự cố..."
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
          />
        </div>

        {!editingTicket && currentUser?.role === 'admin' && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Phân công kỹ thuật viên ngay (Tùy chọn)
            </label>
            <select
              value={technicianId}
              onChange={(e) => setTechnicianId(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
            >
              <option value="">-- Chưa phân công (để trạng thái Chờ tiếp nhận) --</option>
              {technicians.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.fullName} — {t.area} ({t.status})
                </option>
              ))}
            </select>
          </div>
        )}

        {editingTicket && currentUser?.role !== 'customer' && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Ghi chú nội bộ của nhân viên
            </label>
            <textarea
              rows={2}
              value={staffNote}
              onChange={(e) => setStaffNote(e.target.value)}
              placeholder="Ghi chú phối hợp xử lý..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
            />
          </div>
        )}
      </form>
    </Modal>
  );
};
