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
