import React, { useState } from 'react';
import { Eye, EyeOff, Lock, Mail, Radio, ShieldCheck, UserCheck, Users } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { storageService } from '../services/storageService';

interface LoginPageProps {
  onSwitchToRegister: () => void;
  prefillIdentifier?: string;
  successNotice?: string;
}

export const LoginPage: React.FC<LoginPageProps> = ({
  onSwitchToRegister,
  prefillIdentifier,
  successNotice,
}) => {
  const { login } = useApp();
  const savedRemember = storageService.getRememberedCredentials();

  const [identifier, setIdentifier] = useState(
    prefillIdentifier || savedRemember.identifier || 'admin@vnptkienan.vn'
  );
  const [password, setPassword] = useState(prefillIdentifier ? '' : '123456');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(savedRemember.remember);
  const [error, setError] = useState('');

 const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault();

  if (!identifier.trim() || !password) {
    setError('Vui lòng nhập đầy đủ tên đăng nhập/email và mật khẩu.');
    return;
  }

  try {
    const res = await login(identifier, password, remember);

    if (!res.ok) {
      setError(res.error || 'Đăng nhập không thành công.');
    } else {
      setError('');
    }
  } catch (error) {
    console.error('Lỗi đăng nhập:', error);
    setError('Không thể kết nối máy chủ. Vui lòng thử lại.');
  }
};

const handleQuickDemo = async (email: string) => {
  setIdentifier(email);
  setPassword('123456');
  setError('');

  try {
    const res = await login(email, '123456', true);

    if (!res.ok) {
      setError(res.error || 'Đăng nhập không thành công.');
    }
  } catch (error) {
    console.error('Lỗi đăng nhập demo:', error);
    setError('Không thể kết nối máy chủ. Vui lòng thử lại.');
  }
};

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Left Visual Telecom Operations Panel */}
      <div className="relative lg:w-1/2 xl:w-[54%] bg-slate-900 text-white flex flex-col justify-between min-h-[260px] lg:min-h-screen overflow-hidden">
        <img
          src="/src/assets/images/login_telecom_banner_1796028119507.jpg"
          alt="Trung tâm điều hành mạng viễn thông VNPT Kiến An"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-blue-950/70 to-slate-900/60" />

        <div className="relative z-10 p-6 sm:p-10 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-sm">
            <Radio className="w-5 h-5" />
          </div>
          <div>
            <div className="text-base font-bold tracking-tight">VNPT Kiến An</div>
            <div className="text-xs text-blue-200">Trung tâm Viễn thông Hải Phòng</div>
          </div>
        </div>

        <div className="relative z-10 p-6 sm:p-10 lg:pb-12 max-w-xl">
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold leading-tight text-balance">
            Hệ thống quản lý yêu cầu hỗ trợ kỹ thuật viễn thông
          </h1>
          <p className="mt-3 text-sm sm:text-base text-slate-200 leading-relaxed">
            Nền tảng tiếp nhận, điều phối kỹ thuật viên, theo dõi tiến độ xử lý sự cố Internet
            cáp quang, Wi-Fi Mesh, Modem ONT và quản lý vật tư thiết bị tập trung tại địa bàn
            quận Kiến An.
          </p>

          <div className="mt-8 grid grid-cols-3 gap-4 border-t border-white/15 pt-6">
            <div>
              <div className="text-xl sm:text-2xl font-bold tabular-nums">96,2%</div>
              <div className="text-xs text-slate-300 mt-0.5">Hoàn thành đúng SLA</div>
            </div>
            <div>
              <div className="text-xl sm:text-2xl font-bold tabular-nums">2,3 giờ</div>
              <div className="text-xs text-slate-300 mt-0.5">Xử lý trung bình</div>
            </div>
            <div>
              <div className="text-xl sm:text-2xl font-bold tabular-nums">24/7</div>
              <div className="text-xs text-slate-300 mt-0.5">Tiếp nhận sự cố</div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Login Form */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10 lg:p-14 bg-white">
        <div className="w-full max-w-md">
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-slate-900">Đăng nhập hệ thống</h2>
            <p className="text-sm text-slate-500 mt-1.5">
              Vui lòng đăng nhập bằng tài khoản được cấp để sử dụng cổng quản trị và hỗ trợ.
            </p>
          </div>

          {successNotice && !error && (
            <div
              role="status"
              className="mb-5 p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800"
            >
              {successNotice}
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mb-5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="login-identifier"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Email hoặc tên đăng nhập
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="login-identifier"
                  type="text"
                  value={identifier}
                  onChange={(e) => {
                    setIdentifier(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="vd: admin@vnptkienan.vn"
                  className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-colors"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Mật khẩu
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="Nhập mật khẩu"
                  className="w-full pl-10 pr-11 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiển thị mật khẩu'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                Ghi nhớ đăng nhập
              </label>
              <span className="text-xs text-slate-400">Mật khẩu mẫu: 123456</span>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg transition-colors shadow-sm cursor-pointer"
            >
              Đăng nhập
            </button>
          </form>

          <div className="mt-5 text-center text-sm text-slate-600">
            Bạn chưa có tài khoản?{' '}
            <button
              type="button"
              onClick={onSwitchToRegister}
              className="font-semibold text-blue-600 hover:text-blue-700 hover:underline"
            >
              Đăng ký ngay
            </button>
          </div>

          {/* Demo account quick switchers */}
          <div className="mt-6 pt-6 border-t border-slate-200">
            <p className="text-xs font-semibold text-slate-700 mb-3">
              Truy cập nhanh theo vai trò (Dữ liệu demo):
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => handleQuickDemo('admin@vnptkienan.vn')}
                className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 hover:border-blue-300 hover:bg-blue-50/60 transition-colors text-left"
              >
                <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-900 truncate">Quản trị viên</div>
                  <div className="text-[11px] text-slate-500 truncate">Hà Quang Dũng</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleQuickDemo('hungnv.ka@vnpt.vn')}
                className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 hover:border-blue-300 hover:bg-blue-50/60 transition-colors text-left"
              >
                <UserCheck className="w-4 h-4 text-indigo-600 shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-900 truncate">Kỹ thuật viên</div>
                  <div className="text-[11px] text-slate-500 truncate">Nguyễn Văn Hùng</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleQuickDemo('lananh.nguyen@gmail.com')}
                className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 hover:border-blue-300 hover:bg-blue-50/60 transition-colors text-left"
              >
                <Users className="w-4 h-4 text-emerald-600 shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-900 truncate">Khách hàng</div>
                  <div className="text-[11px] text-slate-500 truncate">Nguyễn Lan Anh</div>
                </div>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
