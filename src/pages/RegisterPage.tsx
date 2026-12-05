import React, { useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  MapPin,
  Phone,
  Radio,
  User,
  UserCircle2,
} from 'lucide-react';
import { Modal } from '../components/common/Modal';
import { useApp } from '../contexts/AppContext';

interface RegisterPageProps {
  onSwitchToLogin: (prefillIdentifier?: string, successNotice?: string) => void;
}

type FieldName =
  | 'fullName'
  | 'phone'
  | 'email'
  | 'username'
  | 'password'
  | 'confirmPassword'
  | 'address'
  | 'acceptedTerms';

export const RegisterPage: React.FC<RegisterPageProps> = ({ onSwitchToLogin }) => {
  const { registerCustomer, accounts, customers } = useApp();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [address, setAddress] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [termsModalOpen, setTermsModalOpen] = useState(false);
  const [autoLoginAfterRegister, setAutoLoginAfterRegister] = useState(false);

  const [errors, setErrors] = useState<Partial<Record<FieldName, string>>>({});
  const [registeredSuccess, setRegisteredSuccess] = useState(false);

  const clearFieldError = (field: FieldName) => {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const validate = (): boolean => {
    const nextErrors: Partial<Record<FieldName, string>> = {};
    const trimmedName = fullName.trim();
    const normalizedPhone = phone.replace(/[\s.-]/g, '');
    const trimmedEmail = email.trim();
    const trimmedUsername = username.trim();
    const trimmedAddress = address.trim();

    if (!trimmedName) {
      nextErrors.fullName = 'Vui lòng nhập họ và tên.';
    } else if (trimmedName.length < 2) {
      nextErrors.fullName = 'Họ và tên phải có ít nhất 2 ký tự.';
    }

    if (!normalizedPhone) {
      nextErrors.phone = 'Vui lòng nhập số điện thoại.';
    } else if (!/^0\d{9,10}$/.test(normalizedPhone)) {
      nextErrors.phone = 'Số điện thoại không hợp lệ (gồm 10–11 chữ số, bắt đầu bằng số 0).';
    }

    if (!trimmedEmail) {
      nextErrors.email = 'Vui lòng nhập địa chỉ email.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      nextErrors.email = 'Định dạng email không hợp lệ.';
    } else if (
      accounts.some((a) => a.email.toLowerCase() === trimmedEmail.toLowerCase()) ||
      customers.some((c) => c.email.toLowerCase() === trimmedEmail.toLowerCase())
    ) {
      nextErrors.email = 'Email này đã tồn tại trong hệ thống.';
    }

    if (!trimmedUsername) {
      nextErrors.username = 'Vui lòng nhập tên đăng nhập.';
    } else if (!/^[a-zA-Z0-9._-]{4,30}$/.test(trimmedUsername)) {
      nextErrors.username =
        'Tên đăng nhập dài 4–30 ký tự, chỉ gồm chữ cái, số và dấu (., _, -).';
    } else if (accounts.some((a) => a.username.toLowerCase() === trimmedUsername.toLowerCase())) {
      nextErrors.username = 'Tên đăng nhập này đã được sử dụng.';
    }

    if (!password) {
      nextErrors.password = 'Vui lòng nhập mật khẩu.';
    } else if (
      password.length < 8 ||
      !/[a-z]/.test(password) ||
      !/[A-Z]/.test(password) ||
      !/\d/.test(password)
    ) {
      nextErrors.password =
        'Mật khẩu phải có tối thiểu 8 ký tự, gồm chữ hoa, chữ thường và chữ số.';
    }

    if (!confirmPassword) {
      nextErrors.confirmPassword = 'Vui lòng xác nhận lại mật khẩu.';
    } else if (confirmPassword !== password) {
      nextErrors.confirmPassword = 'Mật khẩu xác nhận không trùng khớp.';
    }

    if (!trimmedAddress) {
      nextErrors.address = 'Vui lòng nhập địa chỉ khách hàng.';
    }

    if (!acceptedTerms) {
      nextErrors.acceptedTerms = 'Bạn cần đồng ý với điều khoản sử dụng để tiếp tục.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };



      const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    try {
      const result = await registerCustomer({
        fullName: fullName.trim(),
        phone: phone.trim(),
        email: email.trim(),
        username: username.trim(),
        password,
        address: address.trim(),
        autoLogin: autoLoginAfterRegister,
      });

      if (!result.ok) {
        if (result.errorField && result.error) {
          setErrors((prev) => ({
            ...prev,
            [result.errorField!]: result.error,
          }));
        } else if (result.error) {
          setErrors((prev) => ({
            ...prev,
            username: result.error,
          }));
        }
        return;
      }

      if (!autoLoginAfterRegister) {
        setRegisteredSuccess(true);
        onSwitchToLogin(
          username.trim(),
          `Đăng ký thành công tài khoản @${username.trim()} (Khách hàng). Bạn có thể đăng nhập ngay bên dưới.`
        );
      }
    } catch (error) {
      console.error('Lỗi đăng ký:', error);
      setErrors((prev) => ({
        ...prev,
        username: 'Không thể đăng ký tài khoản. Vui lòng thử lại.',
      }));
    }
  };

  const inputBorder = (field: FieldName) =>
    errors[field]
      ? 'border-red-400 focus:ring-red-500/20 focus:border-red-500'
      : 'border-slate-300 focus:ring-blue-500/20 focus:border-blue-600';

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Left Visual Telecom Operations Panel (synchronized with LoginPage) */}
      <div className="relative lg:w-5/12 xl:w-[46%] bg-slate-900 text-white flex flex-col justify-between min-h-[240px] lg:min-h-screen overflow-hidden">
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
          <h1 className="text-2xl sm:text-3xl font-bold leading-tight text-balance">
            Cổng đăng ký tài khoản khách hàng VNPT Kiến An
          </h1>
          <p className="mt-3 text-sm text-slate-200 leading-relaxed">
            Đăng ký tài khoản khách hàng trực tuyến để gửi yêu cầu hỗ trợ sự cố Internet, Wi-Fi,
            Modem ONT, theo dõi tiến độ xử lý theo thời gian thực và đánh giá chất lượng phục vụ.
          </p>

          <div className="mt-7 space-y-2.5 border-t border-white/15 pt-6 text-xs text-slate-200">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0" />
              <span>Gửi yêu cầu báo hỏng và theo dõi lịch sử xử lý trực tiếp</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0" />
              <span>Nhận thông báo khi kỹ thuật viên tiếp nhận và di chuyển xử lý</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0" />
              <span>Tài khoản công khai được cấp quyền mặc định là Khách hàng</span>
            </div>
          </div>
        </div>
      </div>

      {/* Right Registration Form */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10 lg:py-10 lg:px-14 bg-white">
        <div className="w-full max-w-lg">
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-slate-900">Đăng ký tài khoản khách hàng</h2>
            <p className="text-sm text-slate-500 mt-1">
              Điền đầy đủ thông tin bên dưới để tạo tài khoản sử dụng cổng hỗ trợ kỹ thuật.
            </p>
          </div>

          {registeredSuccess && (
            <div
              role="status"
              className="mb-5 p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Đăng ký tài khoản thành công!</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Họ và tên */}
              <div>
                <label
                  htmlFor="reg-fullname"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Họ và tên <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="reg-fullname"
                    type="text"
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      clearFieldError('fullName');
                    }}
                    placeholder="Nguyễn Văn An"
                    className={`w-full pl-10 pr-3 py-2.5 text-sm border rounded-lg bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-colors ${inputBorder(
                      'fullName'
                    )}`}
                  />
                </div>
                {errors.fullName && (
                  <p className="mt-1 text-xs text-red-600">{errors.fullName}</p>
                )}
              </div>

              {/* Số điện thoại */}
              <div>
                <label
                  htmlFor="reg-phone"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Số điện thoại <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="reg-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      clearFieldError('phone');
                    }}
                    placeholder="0912 345 678"
                    className={`w-full pl-10 pr-3 py-2.5 text-sm border rounded-lg bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-colors ${inputBorder(
                      'phone'
                    )}`}
                  />
                </div>
                {errors.phone && <p className="mt-1 text-xs text-red-600">{errors.phone}</p>}
              </div>

              {/* Email */}
              <div>
                <label
                  htmlFor="reg-email"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Email <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="reg-email"
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      clearFieldError('email');
                    }}
                    placeholder="khachhang@gmail.com"
                    className={`w-full pl-10 pr-3 py-2.5 text-sm border rounded-lg bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-colors ${inputBorder(
                      'email'
                    )}`}
                  />
                </div>
                {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email}</p>}
              </div>

              {/* Tên đăng nhập */}
              <div>
                <label
                  htmlFor="reg-username"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Tên đăng nhập <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <UserCircle2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="reg-username"
                    type="text"
                    value={username}
                    onChange={(e) => {
                      setUsername(e.target.value);
                      clearFieldError('username');
                    }}
                    placeholder="nguyenvanan"
                    className={`w-full pl-10 pr-3 py-2.5 text-sm border rounded-lg bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-colors ${inputBorder(
                      'username'
                    )}`}
                  />
                </div>
                {errors.username && (
                  <p className="mt-1 text-xs text-red-600">{errors.username}</p>
                )}
              </div>

              {/* Mật khẩu */}
              <div>
                <label
                  htmlFor="reg-password"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Mật khẩu <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="reg-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      clearFieldError('password');
                    }}
                    placeholder="Tối thiểu 8 ký tự"
                    className={`w-full pl-10 pr-10 py-2.5 text-sm border rounded-lg bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-colors ${inputBorder(
                      'password'
                    )}`}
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
                {errors.password ? (
                  <p className="mt-1 text-xs text-red-600">{errors.password}</p>
                ) : (
                  <p className="mt-1 text-[11px] text-slate-400">
                    Ít nhất 8 ký tự, gồm chữ hoa, chữ thường và số.
                  </p>
                )}
              </div>

              {/* Xác nhận mật khẩu */}
              <div>
                <label
                  htmlFor="reg-confirm-password"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Xác nhận mật khẩu <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="reg-confirm-password"
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      clearFieldError('confirmPassword');
                    }}
                    placeholder="Nhập lại mật khẩu"
                    className={`w-full pl-10 pr-10 py-2.5 text-sm border rounded-lg bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-colors ${inputBorder(
                      'confirmPassword'
                    )}`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((s) => !s)}
                    aria-label={showConfirmPassword ? 'Ẩn mật khẩu xác nhận' : 'Hiển thị mật khẩu xác nhận'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
                {errors.confirmPassword && (
                  <p className="mt-1 text-xs text-red-600">{errors.confirmPassword}</p>
                )}
              </div>
            </div>

            {/* Địa chỉ khách hàng */}
            <div>
              <label
                htmlFor="reg-address"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Địa chỉ khách hàng <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="reg-address"
                  type="text"
                  value={address}
                  onChange={(e) => {
                    setAddress(e.target.value);
                    clearFieldError('address');
                  }}
                  placeholder="Số nhà, tên đường, phường, quận Kiến An, Hải Phòng"
                  className={`w-full pl-10 pr-3 py-2.5 text-sm border rounded-lg bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-colors ${inputBorder(
                    'address'
                  )}`}
                />
              </div>
              {errors.address && <p className="mt-1 text-xs text-red-600">{errors.address}</p>}
            </div>

            {/* Điều khoản sử dụng & tùy chọn đăng nhập luôn */}
            <div className="space-y-2.5 pt-1">
              <div>
                <label className="inline-flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={acceptedTerms}
                    onChange={(e) => {
                      setAcceptedTerms(e.target.checked);
                      clearFieldError('acceptedTerms');
                    }}
                    className="mt-0.5 w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span>
                    Tôi đồng ý với{' '}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        setTermsModalOpen(true);
                      }}
                      className="text-blue-600 hover:underline font-semibold"
                    >
                      Điều khoản sử dụng dịch vụ
                    </button>{' '}
                    của Hệ thống hỗ trợ kỹ thuật VNPT Kiến An.
                  </span>
                </label>
                {errors.acceptedTerms && (
                  <p className="mt-1 text-xs text-red-600">{errors.acceptedTerms}</p>
                )}
              </div>

              <label className="inline-flex items-center gap-2.5 text-xs text-slate-600 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={autoLoginAfterRegister}
                  onChange={(e) => setAutoLoginAfterRegister(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span>Đăng nhập ngay vào cổng khách hàng sau khi đăng ký thành công</span>
              </label>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg transition-colors shadow-sm cursor-pointer"
            >
              Đăng ký tài khoản
            </button>
          </form>

          <div className="mt-6 text-center text-sm text-slate-600">
            Bạn đã có tài khoản?{' '}
            <button
              type="button"
              onClick={() => onSwitchToLogin()}
              className="font-semibold text-blue-600 hover:text-blue-700 hover:underline"
            >
              Đăng nhập
            </button>
          </div>
        </div>
      </div>

      {/* Terms Modal */}
      <Modal
        isOpen={termsModalOpen}
        onClose={() => setTermsModalOpen(false)}
        title="Điều khoản sử dụng dịch vụ hỗ trợ kỹ thuật"
        subtitle="Trung tâm Viễn thông VNPT Kiến An"
        maxWidth="md"
        footer={
          <button
            type="button"
            onClick={() => {
              setAcceptedTerms(true);
              clearFieldError('acceptedTerms');
              setTermsModalOpen(false);
            }}
            className="px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
          >
            Đồng ý & Đóng
          </button>
        }
      >
        <div className="space-y-3 text-xs text-slate-600 leading-relaxed">
          <p>
            1. Tài khoản đăng ký trực tuyến được cấp mặc định với vai trò{' '}
            <strong className="text-slate-900">Khách hàng</strong>, dùng để gửi yêu cầu hỗ trợ sự
            cố Internet, Wi-Fi, Modem/Router và theo dõi tiến độ xử lý.
          </p>
          <p>
            2. Quý khách vui lòng cung cấp chính xác họ tên, số điện thoại liên hệ và địa chỉ để kỹ
            thuật viên VNPT Kiến An điều phối kiểm tra đúng khu vực.
          </p>
          <p>
            3. Thông tin tài khoản và lịch sử yêu cầu hỗ trợ được bảo mật và chỉ phục vụ công tác
            chăm sóc khách hàng, bảo trì hạ tầng viễn thông của đơn vị.
          </p>
        </div>
      </Modal>
    </div>
  );
};
