import {
  Activity,
  Bot,
  CalendarRange,
  LayoutDashboard,
  Settings2,
  ShieldCheck,
  Users,
} from "lucide-react";

export type ViewKey = "dashboard" | "events" | "accounts" | "config";

const items = [
  { key: "dashboard", label: "Điều phối", icon: LayoutDashboard },
  { key: "events", label: "Sự kiện", icon: CalendarRange },
  { key: "accounts", label: "Tài khoản", icon: Users },
  { key: "config", label: "Cấu hình", icon: Settings2 },
] satisfies Array<{ key: ViewKey; label: string; icon: typeof Activity }>;

interface SidebarProps {
  activeView: ViewKey;
  onChange: (view: ViewKey) => void;
}

export function Sidebar({ activeView, onChange }: SidebarProps) {
  return (
    <aside className="sidebar">
      <button className="brand" type="button" onClick={() => onChange("dashboard")}>
        <span className="brand-mark"><Bot size={21} strokeWidth={2.4} /></span>
        <span>
          <strong>EVENT OPS</strong>
          <small>FC control room</small>
        </span>
      </button>

      <nav className="primary-nav" aria-label="Điều hướng chính">
        {items.map(({ key, label, icon: Icon }) => (
          <button
            className={activeView === key ? "nav-item active" : "nav-item"}
            key={key}
            type="button"
            onClick={() => onChange(key)}
          >
            <Icon size={18} />
            <span>{label}</span>
          </button>
        ))}
      </nav>

      <div className="sidebar-spacer" />
      <div className="safety-note">
        <ShieldCheck size={19} />
        <div>
          <strong>Chế độ an toàn</strong>
          <span>Dry-run, không click thật</span>
        </div>
      </div>
    </aside>
  );
}
