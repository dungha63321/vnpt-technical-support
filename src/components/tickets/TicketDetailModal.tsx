import React, { useEffect, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  Phone,
  Star,
  User,
  UserCheck,
  Wrench,
} from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { Ticket, TicketStatus } from '../../types/telecom';
import { formatDateTime, isTicketOverdue } from '../../utils/formatters';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { Modal } from '../common/Modal';
import { PriorityBadge, TicketStatusBadge } from '../common/StatusBadge';

interface TicketDetailModalProps {
  ticket: Ticket | null;
  onClose: () => void;
}

const ALL_STATUSES: TicketStatus[] = [
  'Chờ tiếp nhận',
  'Đã tiếp nhận',
  'Đã phân công',
  'Đang xử lý',
  'Chờ khách hàng',
  'Đã hoàn thành',
  'Đã hủy',
];

export const TicketDetailModal: React.FC<TicketDetailModalProps> = ({ ticket, onClose }) => {
  const {
    currentUser,
    technicians,
    receiveTicket,
    assignTechnician,
    updateTicketProgress,
    cancelTicket,
    rateTicket,
  } = useApp();

  const [selectedTechId, setSelectedTechId] = useState('');
  const [nextStatus, setNextStatus] = useState<TicketStatus>('Đang xử lý');
  const [progressNote, setProgressNote] = useState('');
  const [staffNote, setStaffNote] = useState('');
  const [rootCause, setRootCause] = useState('');
  const [resolutionPlan, setResolutionPlan] = useState('');
  const [resultSummary, setResultSummary] = useState('');
  const [cancelConfirmOpen, setCancelConfirmOpen] = useState(false);

  // Customer rating state
  const [ratingScore, setRatingScore] = useState(5);
  const [ratingComment, setRatingComment] = useState('');

  useEffect(() => {
    if (!ticket) return;
    setSelectedTechId(ticket.technicianId || '');
    setNextStatus(ticket.status);
    setProgressNote('');
    setStaffNote(ticket.staffNote || '');
    setRootCause(ticket.rootCause || '');
    setResolutionPlan(ticket.resolutionPlan || '');
    setResultSummary(ticket.resultSummary || '');
    setRatingScore(ticket.rating?.score || 5);
    setRatingComment(ticket.rating?.comment || '');
  }, [ticket]);

  if (!ticket || !currentUser) return null;

  const isAdmin = currentUser.role === 'admin';
  const isTech = currentUser.role === 'technician';
  const isCustomer = currentUser.role === 'customer';
  const overdue = isTicketOverdue(ticket);

  const handleAssign = async () => {
  if (!selectedTechId) return;
  await assignTechnician(ticket.id, selectedTechId);
};

const handleSaveProgress = async (e: React.FormEvent) => {
  e.preventDefault();

  await updateTicketProgress(ticket.id, {
    status: nextStatus,
    note:
      progressNote.trim() ||
      `Cập nhật thông tin xử lý và trạng thái "${nextStatus}".`,
    staffNote: staffNote.trim(),
    rootCause: rootCause.trim(),
    resolutionPlan: resolutionPlan.trim(),
    resultSummary: resultSummary.trim(),
  });

  setProgressNote('');
};

  const handleRatingSubmit = async (e: React.FormEvent) => {
  e.preventDefault();

  await rateTicket(ticket.id, {
    score: ratingScore,
    comment: ratingComment.trim() || 'Hài lòng với chất lượng hỗ trợ.',
  });
};

  return (
    <>
      <Modal
        isOpen={Boolean(ticket)}
        onClose={onClose}
        title={`Chi tiết yêu cầu ${ticket.code}`}
        subtitle={`${ticket.serviceType} · ${ticket.incidentType}`}
        maxWidth="3xl"
        footer={
          <div className="w-full flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              {isAdmin && ticket.status === 'Chờ tiếp nhận' && (
                <button
                  type="button"
                  onClick={async () => {
  try {
    await receiveTicket(ticket.id);
  } catch {}
}}
                  className="px-3.5 py-2 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-lg transition-colors"
                >
                  Tiếp nhận yêu cầu
                </button>
              )}
              {isAdmin &&
                ticket.status !== 'Đã hoàn thành' &&
                ticket.status !== 'Đã hủy' && (
                  <button
                    type="button"
                    onClick={() => setCancelConfirmOpen(true)}
                    className="px-3.5 py-2 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg transition-colors"
                  >
                    Hủy yêu cầu
                  </button>
                )}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              Đóng
            </button>
          </div>
        }
      >
        <div className="space-y-6">
          {/* Status & Metadata Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
            <div className="flex flex-wrap items-center gap-2.5">
              <TicketStatusBadge status={ticket.status} overdue={overdue} />
              <PriorityBadge priority={ticket.priority} />
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 tabular-nums">
              <span className="inline-flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                Gửi lúc: {formatDateTime(ticket.createdAt)}
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                Hạn SLA: {formatDateTime(ticket.slaDueAt)}
              </span>
            </div>
          </div>

          {/* 2-Column Info Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Customer & Incident Info */}
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2.5">
                <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Thông tin khách hàng & Địa điểm
                </h3>
                <div className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                  <User className="w-4 h-4 text-blue-600 shrink-0" />
                  <span>{ticket.customerName}</span>
                </div>
                <div className="text-xs text-slate-700 flex items-center gap-2 tabular-nums">
                  <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>{ticket.customerPhone}</span>
                </div>
                <div className="text-xs text-slate-600 flex items-start gap-2 leading-relaxed">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                  <span>{ticket.address}</span>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-2">
                <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Mô tả chi tiết sự cố
                </h3>
                <p className="text-sm text-slate-700 leading-relaxed">{ticket.description}</p>
              </div>

              {/* Assignment box */}
              <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    Kỹ thuật viên phụ trách
                  </h3>
                  {ticket.technicianName && (
                    <span className="text-xs font-semibold text-blue-700 inline-flex items-center gap-1">
                      <UserCheck className="w-3.5 h-3.5" />
                      {ticket.technicianName}
                    </span>
                  )}
                </div>

                {isAdmin &&
                ticket.status !== 'Đã hoàn thành' &&
                ticket.status !== 'Đã hủy' ? (
                  <div className="flex items-center gap-2">
                    <select
                      value={selectedTechId}
                      onChange={(e) => setSelectedTechId(e.target.value)}
                      className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    >
                      <option value="">-- Chọn kỹ thuật viên --</option>
                      {technicians.map((tech) => (
                        <option key={tech.id} value={tech.id}>
                          {tech.fullName} ({tech.status})
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={!selectedTechId || selectedTechId === ticket.technicianId}
                      onClick={handleAssign}
                      className="px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-40 rounded-lg transition-colors whitespace-nowrap"
                    >
                      {ticket.technicianId ? 'Đổi KTV' : 'Phân công'}
                    </button>
                  </div>
                ) : (
                  !ticket.technicianName && (
                    <p className="text-xs text-slate-500">Chưa phân công kỹ thuật viên.</p>
                  )
                )}
              </div>
            </div>

            {/* Technical Report & Progress Update */}
            <div className="space-y-4">
              {isAdmin || isTech ? (
                <form
                  onSubmit={handleSaveProgress}
                  className="p-4 rounded-xl bg-white border border-slate-200 space-y-3"
                >
                  <div className="flex items-center gap-2">
                    <Wrench className="w-4 h-4 text-blue-600" />
                    <h3 className="text-sm font-semibold text-slate-900">
                      Cập nhật xử lý kỹ thuật
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Trạng thái xử lý
                      </label>
                      <select
                        value={nextStatus}
                        onChange={(e) => setNextStatus(e.target.value as TicketStatus)}
                        className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                      >
                        {ALL_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Ghi chú tiến độ (Timeline)
                      </label>
                      <input
                        type="text"
                        value={progressNote}
                        onChange={(e) => setProgressNote(e.target.value)}
                        placeholder="Vd: Đã đo suy hao cáp quang..."
                        className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Nguyên nhân sự cố
                    </label>
                    <input
                      type="text"
                      value={rootCause}
                      onChange={(e) => setRootCause(e.target.value)}
                      placeholder="Ghi nhận nguyên nhân kỹ thuật..."
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Phương án khắc phục
                    </label>
                    <textarea
                      rows={2}
                      value={resolutionPlan}
                      onChange={(e) => setResolutionPlan(e.target.value)}
                      placeholder="Các bước xử lý / thay thế thiết bị..."
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Kết quả xử lý
                    </label>
                    <textarea
                      rows={2}
                      value={resultSummary}
                      onChange={(e) => setResultSummary(e.target.value)}
                      placeholder="Tình trạng đường truyền sau xử lý..."
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Ghi chú nhân viên
                    </label>
                    <input
                      type="text"
                      value={staffNote}
                      onChange={(e) => setStaffNote(e.target.value)}
                      placeholder="Ghi chú nội bộ..."
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>

                  <div className="pt-1 flex justify-end">
                    <button
                      type="submit"
                      className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
                    >
                      Cập nhật kết quả xử lý
                    </button>
                  </div>
                </form>
              ) : (
                <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-3">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Thông tin xử lý kỹ thuật
                  </h3>
                  <div className="space-y-2 text-xs">
                    <div>
                      <span className="font-semibold text-slate-700">Nguyên nhân sự cố: </span>
                      <span className="text-slate-600">
                        {ticket.rootCause || 'Đang kiểm tra xác minh'}
                      </span>
                    </div>
                    <div>
                      <span className="font-semibold text-slate-700">Phương án khắc phục: </span>
                      <span className="text-slate-600">
                        {ticket.resolutionPlan || 'Đang cập nhật'}
                      </span>
                    </div>
                    <div>
                      <span className="font-semibold text-slate-700">Kết quả xử lý: </span>
                      <span className="text-slate-600">
                        {ticket.resultSummary || 'Chưa hoàn tất'}
                      </span>
                    </div>
                    {ticket.staffNote && (
                      <div>
                        <span className="font-semibold text-slate-700">Ghi chú từ VNPT: </span>
                        <span className="text-slate-600">{ticket.staffNote}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Customer Satisfaction Rating */}
              {ticket.status === 'Đã hoàn thành' && (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
                      Đánh giá chất lượng hỗ trợ
                    </h3>
                    {ticket.rating && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Đã đánh giá
                      </span>
                    )}
                  </div>

                  {isCustomer && !ticket.rating ? (
                    <form onSubmit={handleRatingSubmit} className="space-y-2.5">
                      <div className="flex items-center gap-1.5">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setRatingScore(star)}
                            aria-label={`Đánh giá ${star} sao`}
                            className="p-1 rounded hover:bg-white transition-colors"
                          >
                            <Star
                              className={`w-5 h-5 ${
                                star <= ratingScore
                                  ? 'fill-amber-400 text-amber-500'
                                  : 'text-slate-300'
                              }`}
                            />
                          </button>
                        ))}
                        <span className="text-xs font-medium text-slate-700 ml-2 tabular-nums">
                          {ratingScore}/5 sao
                        </span>
                      </div>
                      <textarea
                        rows={2}
                        value={ratingComment}
                        onChange={(e) => setRatingComment(e.target.value)}
                        placeholder="Nhận xét về thái độ phục vụ và thời gian khắc phục..."
                        className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                      />
                      <button
                        type="submit"
                        className="px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
                      >
                        Gửi đánh giá
                      </button>
                    </form>
                  ) : ticket.rating ? (
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`w-4 h-4 ${
                              star <= ticket.rating!.score
                                ? 'fill-amber-400 text-amber-500'
                                : 'text-slate-300'
                            }`}
                          />
                        ))}
                        <span className="text-xs font-semibold text-slate-800 ml-1.5 tabular-nums">
                          {ticket.rating.score}/5
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 italic">“{ticket.rating.comment}”</p>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500">Khách hàng chưa gửi đánh giá.</p>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Timeline History */}
          <div className="pt-4 border-t border-slate-200">
            <h3 className="text-sm font-semibold text-slate-900 mb-4">
              Lịch sử cập nhật trạng thái
            </h3>
            <div className="relative pl-5 space-y-4 before:content-[''] before:absolute before:left-[7px] before:top-2 before:bottom-2 before:w-px before:bg-slate-200">
              {ticket.timeline.map((entry, idx) => (
                <div key={entry.id} className="relative">
                  <span
                    className={`absolute -left-5 top-1.5 w-3.5 h-3.5 rounded-full border-2 border-white ${
                      idx === ticket.timeline.length - 1 ? 'bg-blue-600' : 'bg-slate-400'
                    }`}
                  />
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-semibold text-slate-900">{entry.status}</span>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span className="text-slate-600">
                      {entry.actorName} ({entry.actorRole})
                    </span>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span className="text-slate-400 tabular-nums">
                      {formatDateTime(entry.timestamp)}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1">{entry.note}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={cancelConfirmOpen}
        onClose={() => setCancelConfirmOpen(false)}
       onConfirm={async () => {
  try {
    await cancelTicket(ticket.id, 'Yêu cầu được hủy bởi Quản trị viên.');
    onClose();
  } catch {}
}}
        title="Xác nhận hủy yêu cầu"
        message={`Bạn có chắc chắn muốn hủy yêu cầu ${ticket.code} của khách hàng ${ticket.customerName}?`}
        confirmLabel="Xác nhận hủy"
        variant="danger"
      />
    </>
  );
};
