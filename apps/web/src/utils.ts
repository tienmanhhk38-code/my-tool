export const formatDate = (value: string | null, withTime = false) => {
  if (!value) return "Chưa có";
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  }).format(new Date(value));
};

export const relativeTime = (value: string | null) => {
  if (!value) return "Chưa đồng bộ";
  const deltaMinutes = Math.max(0, Math.round((Date.now() - new Date(value).getTime()) / 60_000));
  if (deltaMinutes < 1) return "Vừa xong";
  if (deltaMinutes < 60) return `${deltaMinutes} phút trước`;
  const hours = Math.floor(deltaMinutes / 60);
  if (hours < 24) return `${hours} giờ trước`;
  return `${Math.floor(hours / 24)} ngày trước`;
};

export const formatCountdown = (endsAt: string | null) => {
  if (!endsAt) return "Chưa đặt hạn";
  const milliseconds = new Date(endsAt).getTime() - Date.now();
  if (milliseconds <= 0) return "Đã kết thúc";
  const days = Math.floor(milliseconds / 86_400_000);
  const hours = Math.floor((milliseconds % 86_400_000) / 3_600_000);
  return `${days} ngày ${hours} giờ`;
};
