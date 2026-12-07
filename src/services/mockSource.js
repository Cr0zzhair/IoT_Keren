import { SENSORS } from "../config/sensors";
import { EXPERIMENT } from "../config/experiment";

// Urutan sampel yang "diuji" oleh data dummy, beserta hasil klasifikasinya.
const MOCK_RUNS = [
  { sample_id: "S01", label: "Temulawak",            scale: { mq2: 1.0, mq4: 1.1, mq135: 1.0, mq138: 1.2 } },
  { sample_id: "S02", label: "Kunyit",               scale: { mq2: 1.2, mq4: 0.9, mq135: 1.1, mq138: 1.0 } },
  { sample_id: "S03", label: "Camp. Dom. Temulawak", scale: { mq2: 1.1, mq4: 1.0, mq135: 1.0, mq138: 1.1 } },
  { sample_id: "S04", label: "Camp. Dom. Kunyit",    scale: { mq2: 1.15, mq4: 0.95, mq135: 1.05, mq138: 1.05 } },
];
const BASE = { mq2: 230, mq4: 330, mq135: 160, mq138: 260 };

export function subscribeMock(onData) {
  let t = 0;
  const D = EXPERIMENT.durationSec;

  const timer = setInterval(() => {
    const sec = t % D;
    const runIndex = Math.floor(t / D);
    const run = MOCK_RUNS[runIndex % MOCK_RUNS.length];
    const bump = Math.sin((Math.PI * sec) / D); // naik lalu turun selama satu pengukuran
    const last = sec === D - 1;

    const reading = {
      timestamp: new Date().toISOString(),
      sample_id: run.sample_id,
      repetition: (runIndex % EXPERIMENT.repetitions) + 1,
      elapsed_time_sec: sec,
      temperature_c: +(28 + Math.random() * 0.8).toFixed(1),
      humidity_pct: +(65 + Math.random() * 2).toFixed(1),
      status: last ? "selesai" : "mengukur",
      // hasil klasifikasi hanya dikirim di detik terakhir pengukuran
      label: last ? run.label : null,
      confidence: last ? +(95 + Math.random() * 4.5).toFixed(1) : null,
    };
    for (const s of SENSORS) {
      const b = (BASE[s.key] ?? 250) * (run.scale[s.key] ?? 1);
      reading[s.key] = Math.round(b * (1 + 0.6 * bump) + Math.random() * 10);
    }
    onData(reading);
    t++;
  }, 1000);

  return () => clearInterval(timer);
}

// Riwayat pengujian palsu, supaya tabel tidak kosong saat pertama dibuka.
export function mockHistory() {
  const now = Date.now();
  const rows = [
    { sample_id: "S01", label: "Temulawak",            confidence: 99.1 },
    { sample_id: "S02", label: "Kunyit",               confidence: 98.7 },
    { sample_id: "S03", label: "Camp. Dom. Temulawak", confidence: 96.4 },
    { sample_id: "S04", label: "Camp. Dom. Kunyit",    confidence: 95.8 },
    { sample_id: "S00", label: "Tidak Terdeteksi",     confidence: null },
  ];
  return rows.map((r, i) => ({
    ...r,
    timestamp: new Date(now - (i + 1) * 2 * 60_000).toISOString(),
  }));
}
