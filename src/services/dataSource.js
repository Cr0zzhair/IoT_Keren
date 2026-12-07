import { subscribeMock, mockHistory } from "./mockSource";
import { io } from "socket.io-client";

// Atur lewat file .env:
//   VITE_USE_MOCK=false             -> pakai data asli dari backend
//   VITE_API_URL=http://localhost:3000
const USE_MOCK = import.meta.env.VITE_USE_MOCK !== "false";
const API_URL  = import.meta.env.VITE_API_URL || "http://localhost:3000";

// Data real-time per detik (dari ESP32 lewat backend).
export function subscribeReadings(onData) {
  if (USE_MOCK) return subscribeMock(onData);

  const socket = io(API_URL);
  socket.on("reading", onData);          // format sama persis dengan data dummy
  return () => socket.disconnect();
}

// Riwayat hasil pengujian sebelumnya.
// Format tiap baris: { timestamp, sample_id, label, confidence }
export async function fetchHistory() {
  if (USE_MOCK) return mockHistory();

  // TODO Daffa: sediakan endpoint GET /api/history di backend
  try {
    const res = await fetch(`${API_URL}/api/history`);
    return res.ok ? await res.json() : [];
  } catch {
    return [];
  }
}
