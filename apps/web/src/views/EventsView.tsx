import type { DashboardData } from "@fc-event/shared";
import { ArrowUpRight, Braces, CalendarClock, Plus } from "lucide-react";
import { formatCountdown, formatDate } from "../utils";

interface EventsViewProps {
  data: DashboardData;
  onAdd: () => void;
}

export function EventsView({ data, onAdd }: EventsViewProps) {
  return (
    <div className="page-stack">
      <section className="page-intro reveal">
        <div>
          <h1>Sự kiện</h1>
          <p>Mỗi sự kiện dùng một config có phiên bản, cùng chạy trên engine cố định.</p>
        </div>
        <button className="button primary" type="button" onClick={onAdd}><Plus size={17} /> Tạo sự kiện</button>
      </section>

      <div className="event-catalog reveal delay-1">
        {data.events.map((event, index) => {
          const mappings = data.mappings.filter((item) => item.eventId === event.id);
          const turns = data.statuses
            .filter((item) => item.eventId === event.id)
            .reduce((sum, item) => sum + item.turnsAvailable, 0);
          return (
            <article className="event-catalog-item" key={event.id}>
              <div className="catalog-number">0{index + 1}</div>
              <div className="catalog-main">
                <div className="catalog-heading">
                  <div>
                    <h2>{event.name}</h2>
                    <span className="status-pill active">Đang hoạt động</span>
                  </div>
                  <a href={event.url} target="_blank" rel="noreferrer" aria-label={`Mở ${event.name}`}>
                    <ArrowUpRight size={19} />
                  </a>
                </div>
                <div className="catalog-meta">
                  <span><CalendarClock size={16} /> {formatDate(event.endsAt, true)}</span>
                  <span><Braces size={16} /> Config v{event.configVersion}</span>
                </div>
                <div className="catalog-stats">
                  <div><strong>{mappings.length}</strong><span>tài khoản</span></div>
                  <div><strong>{turns}</strong><span>lượt chờ</span></div>
                  <div><strong>{event.config.steps.length}</strong><span>bước DSL</span></div>
                  <div><strong>{formatCountdown(event.endsAt).split(" ").slice(0, 2).join(" ")}</strong><span>còn lại</span></div>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
