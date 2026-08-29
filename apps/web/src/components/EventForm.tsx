import { useState, type FormEvent } from "react";

interface EventFormProps {
  onSubmit: (input: { name: string; url: string; endsAt: string | null }) => Promise<void>;
  onCancel: () => void;
}

export function EventForm({ onSubmit, onCancel }: EventFormProps) {
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      await onSubmit({
        name,
        url,
        endsAt: endsAt ? new Date(endsAt).toISOString() : null,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="form-stack" onSubmit={handleSubmit}>
      <label>
        Tên sự kiện
        <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Tên hiển thị trên dashboard" required />
      </label>
      <label>
        URL sự kiện
        <input value={url} onChange={(event) => setUrl(event.target.value)} type="url" placeholder="https://fvpl.fconline.garena.vn/..." required />
      </label>
      <label>
        Thời điểm kết thúc <span className="optional">không bắt buộc</span>
        <input value={endsAt} onChange={(event) => setEndsAt(event.target.value)} type="datetime-local" />
      </label>
      <div className="inline-notice">
        Config mới chỉ gồm bước mở URL. Bạn có thể review và bổ sung DSL ở trang Cấu hình.
      </div>
      <div className="form-actions">
        <button className="button ghost" type="button" onClick={onCancel}>Hủy</button>
        <button className="button primary" type="submit" disabled={submitting}>
          {submitting ? "Đang tạo..." : "Tạo sự kiện"}
        </button>
      </div>
    </form>
  );
}
