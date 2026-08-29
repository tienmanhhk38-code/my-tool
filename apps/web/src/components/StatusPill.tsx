import type { Account } from "@fc-event/shared";

const labels: Record<Account["status"], string> = {
  active: "Sẵn sàng",
  login_failed: "Đăng nhập lỗi",
  needs_manual_action: "Cần xử lý",
};

export function StatusPill({ status }: Pick<Account, "status">) {
  return <span className={`status-pill ${status}`}>{labels[status]}</span>;
}
