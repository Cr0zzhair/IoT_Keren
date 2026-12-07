const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const pad = (n) => String(n).padStart(2, "0");

export const formatTime = (d) => {
  d = new Date(d);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
};
export const formatDate = (d) => {
  d = new Date(d);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
};
export const formatDateTime = (d) => `${formatDate(d)} • ${formatTime(d)}`;
export const formatNumber = (n) => Number(n).toLocaleString("id-ID");
