import { useState, type FormEvent } from "react";
import { Eye, EyeOff, LockKeyhole, ShieldCheck } from "lucide-react";

interface AccountFormProps {
  onSubmit: (input: {
    label: string;
    username: string;
    password: string;
  }) => Promise<void>;
  onCancel: () => void;
}

export function AccountForm({ onSubmit, onCancel }: AccountFormProps) {
  const [label, setLabel] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      await onSubmit({ label, username, password });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="form-stack" onSubmit={handleSubmit}>
      <label>
        Tên dễ nhớ
        <input value={label} onChange={(event) => setLabel(event.target.value)} placeholder="Ví dụ: Đội hình chính" required />
      </label>
      <label>
        Tài khoản Garena
        <input
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          placeholder="Tên tài khoản, email hoặc số điện thoại"
          autoComplete="username"
          required
        />
      </label>
      <label>
        Mật khẩu
        <span className="password-field">
          <input
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            type={showPassword ? "text" : "password"}
            placeholder="Tối thiểu 6 ký tự"
            minLength={6}
            autoComplete="current-password"
            required
          />
          <button
            type="button"
            onClick={() => setShowPassword((visible) => !visible)}
            aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
          >
            {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
          </button>
        </span>
      </label>
      <div className="inline-notice">
        <LockKeyhole size={17} />
        <span>Mật khẩu được mã hóa AES-256-GCM. Sau khi tạo, hệ thống tự mở phiên Garena và lưu session đã mã hóa.</span>
      </div>
      <div className="inline-notice warning">
        <ShieldCheck size={17} />
        <span>Nếu Garena yêu cầu CAPTCHA/OTP, bạn tự hoàn tất trong cửa sổ xác minh; hệ thống không vượt qua bước này.</span>
      </div>
      <div className="form-actions">
        <button className="button ghost" type="button" onClick={onCancel}>Hủy</button>
        <button className="button primary" type="submit" disabled={submitting}>
          {submitting ? "Đang đăng nhập..." : "Lưu và đăng nhập"}
        </button>
      </div>
    </form>
  );
}
