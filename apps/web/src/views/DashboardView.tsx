import type { DashboardData, DryRunResult } from "@fc-event/shared";
import {
  ArrowUpRight,
  Check,
  ChevronRight,
  CircleAlert,
  Clock3,
  FlaskConical,
  Gift,
  RefreshCcw,
  ShieldCheck,
  Users,
  Zap,
} from "lucide-react";
import { useMemo, useState } from "react";
import { StatusPill } from "../components/StatusPill";
import { formatCountdown, formatDate, relativeTime } from "../utils";

interface DashboardViewProps {
  data: DashboardData;
  onToggleMapping: (accountId: string, eventId: string, enabled: boolean) => Promise<void>;
  onDryRun: (eventId: string, accountId: string) => Promise<DryRunResult>;
  onOpenDryRun: (result: DryRunResult) => void;
}

export function DashboardView({
  data,
  onToggleMapping,
  onDryRun,
  onOpenDryRun,
}: DashboardViewProps) {
  const [selectedEventId, setSelectedEventId] = useState(data.events[0]?.id ?? "");
  const [runningAccountId, setRunningAccountId] = useState<string | null>(null);
  const selectedEvent = data.events.find((event) => event.id === selectedEventId) ?? data.events[0];

  const eventRows = useMemo(() => {
    if (!selectedEvent) return [];
    return data.accounts
      .map((account) => {
        const mapping = data.mappings.find(
          (item) => item.accountId === account.id && item.eventId === selectedEvent.id,
        );
        const status = data.statuses.find(
          (item) => item.accountId === account.id && item.eventId === selectedEvent.id,
        );
        return mapping ? { account, mapping, status } : null;
      })
      .filter((row): row is NonNullable<typeof row> => Boolean(row));
  }, [data.accounts, data.mappings, data.statuses, selectedEvent]);

  const activeAccounts = data.accounts.filter((account) => account.status === "active").length;
  const totalTurns = data.statuses.reduce((sum, item) => sum + item.turnsAvailable, 0);
  const autoMappings = data.mappings.filter((mapping) => mapping.autoClaimEnabled).length;
  const completedMissions = data.statuses.reduce((sum, item) => sum + item.missionsCompleted, 0);
  const totalMissions = data.statuses.reduce((sum, item) => sum + item.missionsTotal, 0);

  const run = async (accountId: string) => {
    if (!selectedEvent) return;
    setRunningAccountId(accountId);
    try {
      onOpenDryRun(await onDryRun(selectedEvent.id, accountId));
    } finally {
      setRunningAccountId(null);
    }
  };

  return (
    <div className="page-stack">
      <section className="page-intro reveal">
        <div>
          <h1>Phòng điều phối</h1>
          <p>Theo dõi nhiệm vụ, lượt thưởng và trạng thái phiên đăng nhập trong một màn hình.</p>
        </div>
        <div className="intro-stamp">
          <ShieldCheck size={18} />
          <span>Executor đang khóa</span>
        </div>
      </section>

      <section className="metric-strip reveal delay-1" aria-label="Tổng quan hệ thống">
        <Metric icon={Users} label="Tài khoản sẵn sàng" value={`${activeAccounts}/${data.accounts.length}`} note="phiên hoạt động" />
        <Metric icon={Zap} label="Lượt đang chờ" value={String(totalTurns)} note="trên mọi sự kiện" accent />
        <Metric icon={Check} label="Tiến độ nhiệm vụ" value={`${completedMissions}/${totalMissions}`} note="đã hoàn thành" />
        <Metric icon={RefreshCcw} label="Auto-claim" value={String(autoMappings)} note="liên kết đã bật" />
      </section>

      <div className="dashboard-grid reveal delay-2">
        <section className="workspace-panel event-workspace">
          <div className="section-heading">
            <div>
              <span className="section-index">01</span>
              <h2>Tiến độ sự kiện</h2>
            </div>
            <span className="quiet-meta">Cập nhật {relativeTime(data.generatedAt)}</span>
          </div>

          <div className="event-tabs" role="tablist" aria-label="Chọn sự kiện">
            {data.events.map((event) => (
              <button
                type="button"
                role="tab"
                aria-selected={selectedEvent?.id === event.id}
                className={selectedEvent?.id === event.id ? "event-tab selected" : "event-tab"}
                key={event.id}
                onClick={() => setSelectedEventId(event.id)}
              >
                <span>{event.name}</span>
                <small>{formatCountdown(event.endsAt)}</small>
              </button>
            ))}
          </div>

          {selectedEvent ? (
            <>
              <div className="event-summary-line">
                <div>
                  <Clock3 size={17} />
                  <span>Kết thúc: {formatDate(selectedEvent.endsAt, true)}</span>
                </div>
                <a href={selectedEvent.url} target="_blank" rel="noreferrer">
                  Trang sự kiện <ArrowUpRight size={15} />
                </a>
              </div>

              <div className="progress-table">
                <div className="progress-row table-header">
                  <span>Tài khoản</span>
                  <span>Nhiệm vụ</span>
                  <span>Lượt</span>
                  <span>Tự nhận</span>
                  <span />
                </div>
                {eventRows.map(({ account, mapping, status }) => {
                  const progress = status
                    ? Math.round((status.missionsCompleted / status.missionsTotal) * 100)
                    : 0;
                  return (
                    <div className="progress-row" key={account.id}>
                      <div className="account-cell">
                        <span className="account-avatar">{account.label.slice(0, 1)}</span>
                        <div>
                          <strong>{account.label}</strong>
                          <StatusPill status={account.status} />
                        </div>
                      </div>
                      <div className="mission-cell">
                        <div className="mission-numbers">
                          <span>{status ? `${status.missionsCompleted}/${status.missionsTotal}` : "--"}</span>
                          <small>{progress}%</small>
                        </div>
                        <div className="progress-track"><span style={{ width: `${progress}%` }} /></div>
                      </div>
                      <div className="turns-cell">
                        <strong>{status?.turnsAvailable ?? 0}</strong>
                        <span>lượt</span>
                      </div>
                      <label className="switch" aria-label={`Tự nhận cho ${account.label}`}>
                        <input
                          type="checkbox"
                          checked={mapping.autoClaimEnabled}
                          disabled={account.status !== "active"}
                          onChange={(event) => onToggleMapping(account.id, selectedEvent.id, event.target.checked)}
                        />
                        <span />
                      </label>
                      <button
                        className="run-button"
                        type="button"
                        disabled={runningAccountId !== null}
                        onClick={() => run(account.id)}
                      >
                        <FlaskConical size={15} />
                        {runningAccountId === account.id ? "Đang chạy" : "Dry-run"}
                      </button>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="empty-state">Chưa có sự kiện.</div>
          )}
        </section>

        <aside className="command-rail">
          <section className="workspace-panel next-run-card">
            <div className="section-heading compact-heading">
              <div>
                <span className="section-index">02</span>
                <h2>Nhịp vận hành</h2>
              </div>
            </div>
            <div className="radar-visual" aria-hidden="true">
              <div className="radar-ring outer" />
              <div className="radar-ring middle" />
              <div className="radar-ring inner" />
              <span className="radar-dot one" />
              <span className="radar-dot two" />
              <Zap size={22} />
            </div>
            <div className="run-time">
              <span>Vòng kiểm tra tiếp theo</span>
              <strong>Chưa lên lịch</strong>
              <small>Worker queue sẽ được thêm ở giai đoạn 2</small>
            </div>
            <div className="safe-boundary">
              <CircleAlert size={17} />
              <span>Bản hiện tại chỉ mô phỏng config và không mở trình duyệt.</span>
            </div>
          </section>

          <section className="workspace-panel quick-stats">
            <div className="rail-title">
              <span>Hàng chờ thưởng</span>
              <Gift size={17} />
            </div>
            {data.events.map((event) => {
              const turns = data.statuses
                .filter((status) => status.eventId === event.id)
                .reduce((sum, status) => sum + status.turnsAvailable, 0);
              return (
                <div className="reward-line" key={event.id}>
                  <div>
                    <strong>{event.name}</strong>
                    <span>{formatCountdown(event.endsAt)}</span>
                  </div>
                  <b>{turns}</b>
                </div>
              );
            })}
          </section>
        </aside>
      </div>

      <section className="activity-section reveal delay-3">
        <div className="section-heading">
          <div>
            <span className="section-index">03</span>
            <h2>Nhật ký gần đây</h2>
          </div>
          <button className="text-button" type="button">Xem toàn bộ <ChevronRight size={15} /></button>
        </div>
        <div className="activity-list">
          {data.activities.slice(0, 4).map((activity) => (
            <div className={`activity-item ${activity.type}`} key={activity.id}>
              <span className="activity-marker" />
              <div>
                <strong>{activity.title}</strong>
                <p>{activity.detail}</p>
              </div>
              <time>{relativeTime(activity.createdAt)}</time>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

interface MetricProps {
  icon: typeof Users;
  label: string;
  value: string;
  note: string;
  accent?: boolean;
}

function Metric({ icon: Icon, label, value, note, accent }: MetricProps) {
  return (
    <div className={accent ? "metric accent" : "metric"}>
      <div className="metric-label"><Icon size={16} /> {label}</div>
      <strong>{value}</strong>
      <span>{note}</span>
    </div>
  );
}
