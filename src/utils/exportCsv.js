import { SENSORS } from "../config/sensors";

// Unduh data sensor yang ada di layar sebagai file CSV.
export function exportReadingsCsv(rows) {
  const cols = [
    "timestamp", "sample_id", "repetition", "elapsed_time_sec",
    ...SENSORS.map((s) => s.key),
    "temperature_c", "humidity_pct", "status", "label",
  ];
  const esc = (v) => (v == null ? "" : `"${String(v).replace(/"/g, '""')}"`);
  const csv = [cols.join(","), ...rows.map((r) => cols.map((c) => esc(r[c])).join(","))].join("\n");

  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `herbal-sense-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-")}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

// Ekspor telemetry USB yang diterima browser, bukan dataset penelitian Supabase.
export const MONITORING_COLUMNS = [
  "timestamp", "uptime_ms", "tgs2600_v", "tgs2602_v", "tgs822_v",
  "temperature_c", "humidity_pct", "pressure_hpa", "source", "transport",
  "measurement_id", "sample_id", "repetition", "elapsed_time_sec", "status",
];

export function monitoringCsv(rows) {
  const esc = v => v == null ? "" : `"${String(v).replace(/"/g, '""')}"`;
  return [MONITORING_COLUMNS.join(","), ...rows.map(row => MONITORING_COLUMNS.map(key => esc(row[key])).join(","))].join("\r\n");
}

export function exportMonitoringCsv(rows) {
  if (!rows.length) return;
  const url = URL.createObjectURL(new Blob(["\uFEFF", monitoringCsv(rows)], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `herbal_sense_monitoring_usb_${new Date().toISOString().replace(/[:.]/g, "-")}.csv`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
