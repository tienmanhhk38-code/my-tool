import type { DashboardData } from "@fc-event/shared";
import { Braces, CheckCircle2, Copy, FlaskConical } from "lucide-react";
import { useState } from "react";

interface ConfigViewProps {
  data: DashboardData;
}

export function ConfigView({ data }: ConfigViewProps) {
  const [selectedEventId, setSelectedEventId] = useState(data.events[0]?.id ?? "");
  const [copied, setCopied] = useState(false);
  const selectedEvent = data.events.find((event) => event.id === selectedEventId) ?? data.events[0];
  const json = selectedEvent ? JSON.stringify(selectedEvent.config, null, 2) : "{}";

  const copy = async () => {
    await navigator.clipboard.writeText(json);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="page-stack">
      <section className="page-intro reveal">
        <div>
          <h1>Cấu hình DSL</h1>
          <p>Review luồng trước khi cho phép bất kỳ executor nào sử dụng config.</p>
        </div>
        <span className="intro-stamp"><FlaskConical size={18} /> Chỉ đọc / dry-run</span>
      </section>

      <div className="config-layout reveal delay-1">
        <aside className="config-event-list">
          <span className="config-label">EVENT CONFIGS</span>
          {data.events.map((event) => (
            <button
              className={selectedEvent?.id === event.id ? "config-event active" : "config-event"}
              type="button"
              key={event.id}
              onClick={() => setSelectedEventId(event.id)}
            >
              <Braces size={17} />
              <span><strong>{event.name}</strong><small>Version {event.configVersion}</small></span>
            </button>
          ))}
        </aside>
        <section className="code-panel">
          <div className="code-toolbar">
            <div><i /><span>{selectedEvent?.config.event_id}.json</span></div>
            <button type="button" onClick={copy}>
              {copied ? <CheckCircle2 size={15} /> : <Copy size={15} />}
              {copied ? "Đã sao chép" : "Sao chép"}
            </button>
          </div>
          <pre><code>{json}</code></pre>
        </section>
      </div>
      <section className="info-band reveal delay-2">
        <CheckCircle2 size={21} />
        <div><strong>Config đã qua Zod validation</strong><span>Selector candidates, URL, timeout và giới hạn số bước được kiểm tra ở API.</span></div>
      </section>
    </div>
  );
}
