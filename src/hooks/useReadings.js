import { useEffect, useState } from "react";
import { subscribeReadings, fetchHistory } from "../services/dataSource";

// Menyimpan data sensor (maks 1 jam pada 1 data/detik) dan riwayat pengujian.
export function useReadings(maxPoints = 3600) {
  const [history, setHistory] = useState([]);   // data per detik
  const [total, setTotal] = useState(0);        // jumlah data diterima sesi ini
  const [tests, setTests] = useState([]);       // riwayat hasil klasifikasi

  useEffect(() => {
    let alive = true;
    fetchHistory().then((rows) => {
      if (alive) setTests((prev) => [...prev, ...rows]);
    });

    const stop = subscribeReadings((r) => {
      setHistory((prev) => [...prev, r].slice(-maxPoints));
      setTotal((n) => n + 1);
      if (r.label) {
        const row = { timestamp: r.timestamp, sample_id: r.sample_id, label: r.label, confidence: r.confidence ?? null };
        setTests((prev) => [row, ...prev].slice(0, 200));
      }
    });

    return () => { alive = false; stop(); };
  }, [maxPoints]);

  return { history, total, tests, latest: history[history.length - 1] };
}
