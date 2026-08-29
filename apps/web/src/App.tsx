import type { DashboardData, DryRunResult } from "@fc-event/shared";
import { AlertCircle, CheckCircle2, FlaskConical, LoaderCircle, RefreshCcw } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { dashboardApi } from "./api";
import { AccountForm } from "./components/AccountForm";
import { EventForm } from "./components/EventForm";
import { Header } from "./components/Header";
import { Modal } from "./components/Modal";
import { Sidebar, type ViewKey } from "./components/Sidebar";
import { AccountsView } from "./views/AccountsView";
import { ConfigView } from "./views/ConfigView";
import { DashboardView } from "./views/DashboardView";
import { EventsView } from "./views/EventsView";

type Dialog = "account" | "event" | "dry-run" | null;

export default function App() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [activeView, setActiveView] = useState<ViewKey>("dashboard");
  const [dialog, setDialog] = useState<Dialog>(null);
  const [dryRunResult, setDryRunResult] = useState<DryRunResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    try {
      setError(null);
      setData(await dashboardApi.get());
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Không thể tải dữ liệu.");
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const submitAccount = async (input: Parameters<typeof dashboardApi.createAccount>[0]) => {
    try {
      setError(null);
      const result = await dashboardApi.createAccount(input);
      await loadDashboard();
      setDialog(null);
      if (result.account.status !== "active") setError(result.login.message);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Không thể tạo tài khoản.");
    }
  };

  const loginAccount = async (accountId: string, interactive: boolean) => {
    try {
      setError(null);
      const result = await dashboardApi.login(accountId, interactive);
      await loadDashboard();
      if (result.account.status !== "active") setError(result.login.message);
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : "Không thể đăng nhập tài khoản.");
    }
  };

  const submitEvent = async (input: Parameters<typeof dashboardApi.createEvent>[0]) => {
    try {
      setError(null);
      await dashboardApi.createEvent(input);
      await loadDashboard();
      setDialog(null);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Không thể tạo sự kiện.");
    }
  };

  const toggleMapping = async (accountId: string, eventId: string, autoClaimEnabled: boolean) => {
    try {
      setError(null);
      await dashboardApi.updateMapping({ accountId, eventId, autoClaimEnabled });
      setData((current) => current ? {
        ...current,
        mappings: current.mappings.map((mapping) =>
          mapping.accountId === accountId && mapping.eventId === eventId
            ? { ...mapping, autoClaimEnabled }
            : mapping,
        ),
      } : current);
    } catch (mappingError) {
      setError(mappingError instanceof Error ? mappingError.message : "Không thể cập nhật liên kết.");
    }
  };

  const openDryRun = (result: DryRunResult) => {
    setDryRunResult(result);
    setDialog("dry-run");
    void loadDashboard();
  };

  if (!data && !error) {
    return (
      <main className="loading-screen">
        <LoaderCircle className="spin" size={28} />
        <strong>Đang khởi động phòng điều phối</strong>
        <span>Kết nối API nội bộ...</span>
      </main>
    );
  }

  if (!data) {
    return (
      <main className="loading-screen error-screen">
        <AlertCircle size={30} />
        <strong>Không kết nối được API</strong>
        <span>{error}</span>
        <button className="button primary" type="button" onClick={loadDashboard}><RefreshCcw size={17} /> Thử lại</button>
      </main>
    );
  }

  return (
    <div className="app-shell">
      <Sidebar activeView={activeView} onChange={setActiveView} />
      <div className="main-shell">
        <Header onAdd={() => setDialog("account")} />
        {error ? (
          <div className="error-banner" role="alert">
            <AlertCircle size={17} />
            <span>{error}</span>
            <button type="button" onClick={() => setError(null)}>Đóng</button>
          </div>
        ) : null}
        <main className="main-content">
          {activeView === "dashboard" ? (
            <DashboardView
              data={data}
              onToggleMapping={toggleMapping}
              onDryRun={dashboardApi.dryRun}
              onOpenDryRun={openDryRun}
            />
          ) : null}
          {activeView === "accounts" ? (
            <AccountsView
              data={data}
              onAdd={() => setDialog("account")}
              onLogin={loginAccount}
            />
          ) : null}
          {activeView === "events" ? <EventsView data={data} onAdd={() => setDialog("event")} /> : null}
          {activeView === "config" ? <ConfigView data={data} /> : null}
        </main>
      </div>

      {dialog === "account" ? (
        <Modal title="Thêm tài khoản" description="Nhập tài khoản và mật khẩu; hệ thống sẽ tự đăng nhập ngay." onClose={() => setDialog(null)}>
          <AccountForm onSubmit={submitAccount} onCancel={() => setDialog(null)} />
        </Modal>
      ) : null}
      {dialog === "event" ? (
        <Modal title="Tạo sự kiện" description="Khởi tạo config v1 an toàn để review." onClose={() => setDialog(null)}>
          <EventForm onSubmit={submitEvent} onCancel={() => setDialog(null)} />
        </Modal>
      ) : null}
      {dialog === "dry-run" && dryRunResult ? (
        <Modal title="Kết quả dry-run" description={`${dryRunResult.logs.length} bước đã được lập kế hoạch, không có click thật.`} onClose={() => setDialog(null)} wide>
          <div className="dry-run-summary">
            <span><CheckCircle2 size={17} /> Hoàn tất</span>
            <code>{dryRunResult.mode}</code>
          </div>
          <div className="dry-run-logs">
            {dryRunResult.logs.map((log) => (
              <div className="dry-run-log" key={log.step}>
                <span className="log-index">{log.step}</span>
                <FlaskConical size={16} />
                <div><strong>{log.action}</strong><p>{log.message}</p></div>
              </div>
            ))}
          </div>
        </Modal>
      ) : null}
    </div>
  );
}
