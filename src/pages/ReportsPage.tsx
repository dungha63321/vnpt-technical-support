import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Download,
  FileSpreadsheet,
  Wrench,
} from 'lucide-react';
import {
  IncidentCategoryChart,
  IncidentTrendChart,
  TechnicianPerformanceBarChart,
} from '../components/charts/TicketCharts';
import { useApp } from '../contexts/AppContext';
import {
  MONTHLY_STATS_2026,
  WEEKLY_STATS_CURRENT,
  YEARLY_STATS_COMPARE,
} from '../data/mockData';
import { exportToExcelCsv, formatDateTime } from '../utils/formatters';

type PeriodFilter = 'week' | 'month' | 'year';

export const ReportsPage: React.FC = () => {
  const { tickets, technicians, showToast } = useApp();
  const [period, setPeriod] = useState<PeriodFilter>('month');
  const [selectedMonth, setSelectedMonth] = useState('T11/2026');

  const summary = useMemo(() => {
    const total = tickets.length;
    const completed = tickets.filter((t) => t.status === 'Đã hoàn thành').length;
    const processing = tickets.filter(
      (t) =>
        t.status === 'Đã tiếp nhận' ||
        t.status === 'Đã phân công' ||
        t.status === 'Đang xử lý' ||
        t.status === 'Chờ khách hàng'
    ).length;

    const completionRate = total > 0 ? ((completed / total) * 100).toFixed(1) : '0.0';
    const processingRate = total > 0 ? ((processing / total) * 100).toFixed(1) : '0.0';

    const avgHours =
      technicians.length > 0
        ? (
            technicians.reduce((s, t) => s + t.avgResolutionHours, 0) / technicians.length
          ).toFixed(1)
        : '2.4';

    const activeMonthStat =
      MONTHLY_STATS_2026.find((m) => m.month === selectedMonth) ||
      MONTHLY_STATS_2026[MONTHLY_STATS_2026.length - 1];

    return {
      total,
      completed,
      processing,
      completionRate,
      processingRate,
      avgHours,
      activeMonthStat,
    };
  }, [tickets, technicians, selectedMonth]);

  const trendData = useMemo(() => {
    if (period === 'week') {
      return WEEKLY_STATS_CURRENT.map((w) => ({
        label: w.label,
        total: w.total,
        completed: w.completed,
      }));
    }
    if (period === 'month') {
      return MONTHLY_STATS_2026.map((m) => ({
        label: m.month,
        total: m.total,
        completed: m.completed,
      }));
    }
    return YEARLY_STATS_COMPARE.map((y) => ({
      label: y.year,
      total: y.total,
      completed: y.completed,
    }));
  }, [period]);

  const categoryData = useMemo(() => {
    const map = new Map<string, number>();
    tickets.forEach((t) => {
      map.set(t.incidentType, (map.get(t.incidentType) || 0) + 1);
    });
    return Array.from(map.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [tickets]);

  const techChartData = useMemo(() => {
    return technicians.map((tech) => {
      const doneLive = tickets.filter(
        (t) => t.technicianId === tech.id && t.status === 'Đã hoàn thành'
      ).length;
      const active = tickets.filter(
        (t) =>
          t.technicianId === tech.id &&
          t.status !== 'Đã hoàn thành' &&
          t.status !== 'Đã hủy'
      ).length;
      return {
        name: tech.fullName.split(' ').slice(-2).join(' '),
        completed: tech.completedHistoricalCount + doneLive,
        active,
      };
    });
  }, [technicians, tickets]);

  const handleExportExcel = () => {
    const headers = [
      'Mã yêu cầu',
      'Khách hàng',
      'Số điện thoại',
      'Địa chỉ',
      'Dịch vụ',
      'Loại sự cố',
      'Mức độ ưu tiên',
      'Trạng thái',
      'Kỹ thuật viên phụ trách',
      'Thời gian gửi',
      'Nguyên nhân sự cố',
      'Phương án khắc phục',
      'Kết quả xử lý',
    ];
    const rows = tickets.map((t) => [
      t.code,
      t.customerName,
      t.customerPhone,
      t.address,
      t.serviceType,
      t.incidentType,
      t.priority,
      t.status,
      t.technicianName || 'Chưa phân công',
      formatDateTime(t.createdAt),
      t.rootCause || '',
      t.resolutionPlan || '',
      t.resultSummary || '',
    ]);

    exportToExcelCsv(`Bao_cao_ho_tro_ky_thuat_VNPT_Kien_An_${selectedMonth.replace('/', '-')}`, headers, rows);
    showToast(
      'success',
      'Xuất báo cáo thành công',
      'File dữ liệu Excel (.csv UTF-8) đã được tải về máy.'
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Báo cáo & Thống kê hiệu suất</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Phân tích tỷ lệ hoàn thành SLA, phân bổ sự cố và hiệu quả làm việc của kỹ thuật viên.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            aria-label="Chọn tháng thống kê"
            className="px-3 py-2 text-xs font-medium border border-slate-300 rounded-lg bg-white text-slate-800"
          >
            {MONTHLY_STATS_2026.map((m) => (
              <option key={m.month} value={m.month}>
                Kỳ báo cáo: {m.month}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleExportExcel}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            Xuất báo cáo Excel
          </button>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Tổng yêu cầu ({selectedMonth})
            </span>
            <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-3 tabular-nums">
            {summary.activeMonthStat.total}
          </div>
          <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
            Hoàn thành: {summary.activeMonthStat.completed} · Quá hạn:{' '}
            {summary.activeMonthStat.overdue}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Tỷ lệ hoàn thành</span>
            <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-bold text-emerald-700 mt-3 tabular-nums">
            {summary.completionRate}%
          </div>
          <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
            {summary.completed} / {summary.total} yêu cầu hiện hành
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Tỷ lệ đang xử lý</span>
            <div className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Wrench className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-bold text-indigo-700 mt-3 tabular-nums">
            {summary.processingRate}%
          </div>
          <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
            {summary.processing} yêu cầu đang triển khai
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Thời gian xử lý TB</span>
            <div className="w-9 h-9 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-3 tabular-nums">
            {summary.avgHours} giờ
          </div>
          <div className="text-xs text-slate-500 mt-0.5">Mục tiêu SLA: dưới 4,0 giờ</div>
        </div>
      </div>

      {/* Period Trend Chart */}
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Xu hướng tiếp nhận và xử lý sự cố
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Chuyển đổi khung thời gian theo tuần, tháng hoặc tổng hợp theo năm
            </p>
          </div>
          <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg self-start">
            <button
              type="button"
              onClick={() => setPeriod('week')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                period === 'week'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Theo tuần
            </button>
            <button
              type="button"
              onClick={() => setPeriod('month')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                period === 'month'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Theo tháng
            </button>
            <button
              type="button"
              onClick={() => setPeriod('year')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                period === 'year'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Theo năm
            </button>
          </div>
        </div>
        <IncidentTrendChart data={trendData} height={300} />
      </div>

      {/* 2-Column Charts: Category + Technician */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="mb-3">
            <h2 className="text-base font-semibold text-slate-900">Số lượng sự cố theo loại</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Phân bố nguyên nhân sự cố Internet, Wi-Fi, Modem và Cáp quang
            </p>
          </div>
          <IncidentCategoryChart data={categoryData} height={290} />
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="mb-3">
            <h2 className="text-base font-semibold text-slate-900">
              Số yêu cầu theo kỹ thuật viên
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              So sánh khối lượng đã hoàn thành và số việc đang phụ trách
            </p>
          </div>
          <TechnicianPerformanceBarChart data={techChartData} height={290} />
        </div>
      </div>
    </div>
  );
};
