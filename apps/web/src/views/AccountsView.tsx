import type { DashboardData } from "@fc-event/shared";
import { KeyRound, LogIn, Plus, ShieldAlert, Users } from "lucide-react";
import { useState } from "react";
import { StatusPill } from "../components/StatusPill";
import { formatDate } from "../utils";

interface AccountsViewProps {
  data: DashboardData;
  onAdd: () => void;
  onLogin: (accountId: string, interactive: boolean) => Promise<void>;
}

export function AccountsView({ data, onAdd, onLogin }: AccountsViewProps) {
  const [loggingInId, setLoggingInId] = useState<string | null>(null);

  const login = async (accountId: string, interactive: boolean) => {
    setLoggingInId(accountId);
    try {
      await onLogin(accountId, interactive);
    } finally {
      setLoggingInId(null);
    }
  };

  return (
    <div className="page-stack">
      <section className="page-intro reveal">
        <div>
          <h1>Tài khoản</h1>
          <p>Lưu mật khẩu đã mã hóa, tự đăng nhập Garena và làm mới phiên trước khi hết hạn.</p>
        </div>
        <button className="button primary" type="button" onClick={onAdd}><Plus size={17} /> Thêm tài khoản</button>
      </section>

      <section className="workspace-panel reveal delay-1">
        <div className="section-heading">
          <div><span className="section-index">01</span><h2>Danh sách phiên</h2></div>
          <span className="quiet-meta">{data.accounts.length} tài khoản</span>
        </div>
        <div className="account-table">
          {data.accounts.map((account) => (
            <article className="account-row" key={account.id}>
              <span className="account-avatar large">{account.label.slice(0, 1)}</span>
              <div className="account-identity">
                <strong>{account.label}</strong>
                <span>{account.username}</span>
              </div>
              <div className="account-detail">
                <span>Phiên hết hạn</span>
                <strong>{formatDate(account.sessionExpiresAt, true)}</strong>
              </div>
              <div className="secret-state">
                {account.hasStoredPassword ? <KeyRound size={16} /> : <ShieldAlert size={16} />}
                <span>{account.hasStoredPassword ? "Mật khẩu đã mã hóa" : "Chưa có mật khẩu"}</span>
              </div>
              <div className="account-login-state">
                <StatusPill status={account.status} />
                <span title={account.lastLoginMessage ?? undefined}>{account.lastLoginMessage ?? "Chưa thử đăng nhập"}</span>
              </div>
              <button
                className="run-button account-login-button"
                type="button"
                disabled={loggingInId !== null || !account.hasStoredPassword}
                onClick={() => login(account.id, account.status === "needs_manual_action")}
              >
                <LogIn size={15} />
                {loggingInId === account.id
                  ? "Đang mở Garena"
                  : !account.hasStoredPassword
                    ? "Thiếu mật khẩu"
                  : account.status === "needs_manual_action"
                    ? "Mở xác minh"
                    : "Đăng nhập lại"}
              </button>
            </article>
          ))}
        </div>
      </section>

      <section className="info-band reveal delay-2">
        <Users size={21} />
        <div>
          <strong>Tách biệt phiên theo từng tài khoản</strong>
          <span>Mỗi tài khoản dùng browser context riêng; worker dừng và mở phiên cho bạn khi gặp CAPTCHA hoặc OTP.</span>
        </div>
      </section>
    </div>
  );
}
