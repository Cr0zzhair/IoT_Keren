import { subscribeMock, mockHistory } from "./mockSource";
import { io } from "socket.io-client";
import { SAMPLES } from "../config/samples";
import { exportReadingsCsv } from "../utils/exportCsv";

// Atur lewat file .env:
//   VITE_USE_MOCK=false             -> pakai data asli dari backend
//   VITE_API_URL=http://localhost:3000
export const USE_MOCK = import.meta.env.VITE_USE_MOCK !== "false";
const API_URL  = import.meta.env.VITE_API_URL || "http://localhost:3000";

// Data real-time per detik (dari ESP32 lewat backend).
export function subscribeReadings(onData, onConnection = () => {}) {
  if (USE_MOCK) {
    onConnection(true);
    return subscribeMock(onData);
  }

  const socket = io(API_URL);
  socket.on("reading", onData);          // format sama persis dengan data dummy
  socket.on("connect", () => onConnection(true));
  socket.on("disconnect", () => onConnection(false));
  socket.on("connect_error", () => onConnection(false));
  return () => socket.disconnect();
}

// Riwayat hasil pengujian sebelumnya.
// Format tiap baris: { timestamp, sample_id, label, confidence }
async function fetchJson(path, signal) {
  const res = await fetch(`${API_URL}${path}`, { signal });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || "Backend gagal memuat data");
  }
  return res.json();
}

export async function fetchHistory(source = "real", signal) {
  if (USE_MOCK) return mockHistory();
  return fetchJson(`/api/history?source=${source}&include_unclassified=true`, signal);
}

export async function fetchSamples(signal) {
  if (USE_MOCK) {
    return Object.entries(SAMPLES).map(([sample_id, sample]) => ({ sample_id, ...sample }));
  }
  return fetchJson("/api/samples", signal);
}

export async function fetchReadings(source, limit, signal) {
  if (USE_MOCK) return { total: 0, readings: [] };
  return fetchJson(`/api/readings?source=${source}&limit=${limit}`, signal);
}

export async function exportDataset(source, rows) {
  if (USE_MOCK) return exportReadingsCsv(rows);
  const res = await fetch(`${API_URL}/api/export/csv?source=${source}`);
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || "Gagal mengekspor dataset");
  }
  const url = URL.createObjectURL(await res.blob());
  const link = document.createElement("a");
  link.href = url;
  link.download = `herbal_sense_${source}.csv`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
