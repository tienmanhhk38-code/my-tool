import { Bell, Plus, Radio } from "lucide-react";

interface HeaderProps {
  onAdd: () => void;
}

export function Header({ onAdd }: HeaderProps) {
  const currentDate = new Intl.DateTimeFormat("vi-VN", {
    weekday: "long",
    day: "2-digit",
    month: "long",
  }).format(new Date());

  return (
    <header className="topbar">
      <div className="live-status">
        <Radio size={16} />
        <span>API nội bộ</span>
        <i />
        <span className="topbar-date">{currentDate}</span>
      </div>
      <div className="topbar-actions">
        <button className="icon-button" type="button" aria-label="Thông báo">
          <Bell size={18} />
          <span className="notification-dot" />
        </button>
        <button className="button primary compact" type="button" onClick={onAdd}>
          <Plus size={17} />
          Thêm tài khoản
        </button>
      </div>
    </header>
  );
}
