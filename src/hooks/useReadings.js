import { useEffect, useMemo, useState } from "react";
import { subscribeReadings, fetchHistory, fetchSamples, fetchReadings, USE_MOCK } from "../services/dataSource";

const emptyData = { history: [], total: null, tests: [], samples: {}, loading: true, error: "" };

// Muat data tersimpan, kemudian ikuti pembacaan baru melalui Socket.IO.
export function useReadings(source, maxPoints = 3600) {
  const [data, setData] = useState(emptyData);
  const [connected, setConnected] = useState(false);
  const [reload, setReload] = useState(0);
  const [usb, setUsb] = useState({ state: "waiting", ports: [], message: "Menunggu koneksi USB" });
  const [liveHistory, setLiveHistory] = useState([]);
  const [monitoringHistory, setMonitoringHistory] = useState([]);

  useEffect(() => {
    let alive = true;
    let refreshing = false;
    let refreshAgain = false;
    let pending = [];
    let seen = new Set();
    const controller = new AbortController();
    setData({ ...emptyData, source });
    setConnected(false);
    setLiveHistory([]);

    async function refresh() {
      if (!alive) return;
      if (refreshing) {
        refreshAgain = true;
        return;
      }
      refreshing = true;
      pending = [];
      try {
        const [snapshot, tests, samples] = await Promise.all([
          fetchReadings(source, maxPoints, controller.signal),
          fetchHistory(source, controller.signal),
          fetchSamples(controller.signal),
        ]);
        if (!alive) return;
        const snapshotIds = new Set(snapshot.readings.map((r) => r.id));
        const newestId = snapshot.readings[snapshot.readings.length - 1]?.id ?? 0;
        const extra = pending.filter((r) => !snapshotIds.has(r.id) && Number(r.id) > Number(newestId));
        const history = [...snapshot.readings, ...extra]
          .sort((a, b) => Number(a.id) - Number(b.id)).slice(-maxPoints);
        seen = new Set(history.map((r) => r.id));
        setData({
          source, history, total: snapshot.total + extra.length, tests,
          samples: Object.fromEntries(samples.map((s) => [s.sample_id, s])),
          loading: false, error: "",
        });
      } catch (error) {
        if (alive) setData((prev) => ({ ...prev, loading: false, error: error.message }));
      } finally {
        refreshing = false;
        if (alive && refreshAgain) {
          refreshAgain = false;
          void refresh();
        }
      }
    }

    const stop = subscribeReadings((reading) => {
      if (!alive || (!USE_MOCK && reading.source !== source)) return;
      const id = reading.id ?? reading.timestamp;
      if (seen.has(id)) return;
      seen.add(id);
      if (refreshing) pending.push(reading);
      setData((prev) => {
        let tests = prev.tests;
        if (USE_MOCK && reading.label) tests = [reading, ...tests];
        return {
          ...prev,
          history: [...prev.history, reading].slice(-maxPoints),
          total: prev.total == null ? null : prev.total + 1,
          tests,
        };
      });
      if (!USE_MOCK && reading.status === "selesai") void refresh();
    }, (isConnected) => {
      if (!alive) return;
      setConnected(isConnected);
      if (isConnected && !USE_MOCK) void refresh();
    }, {
      onUsbStatus: (status) => { if (alive) setUsb(status); },
      onTelemetry: (reading) => {
        if (alive && source === "real") setLiveHistory((prev) => [...prev, reading].slice(-maxPoints));
        if (alive && !USE_MOCK && reading.source === "real" && reading.transport === "usb" && reading.sensor_type === "tgs") {
          setMonitoringHistory((prev) => {
            const duplicate = prev.some((row) => row.timestamp === reading.timestamp && row.uptime_ms === reading.uptime_ms);
            return duplicate ? prev : [...prev, reading].slice(-maxPoints);
          });
        }
      },
    });

    void refresh();
    // Rekonsiliasi jika ada data masuk dari pengirim lain atau event terlewat.
    const timer = USE_MOCK ? null : setInterval(refresh, 30000);
    return () => {
      alive = false;
      controller.abort();
      clearInterval(timer);
      stop();
    };
  }, [source, maxPoints, reload]);

  const current = data.source === source ? data : emptyData;
  const combinedHistory = useMemo(() => {
    const readings = new Map();
    for (const reading of [...current.history, ...(source === "real" ? liveHistory : [])]) {
      const key = reading.transport === "usb" || reading.uptime_ms != null
        ? `${reading.measurement_id ?? "preview"}-${reading.uptime_ms}` : reading.id ?? reading.timestamp;
      readings.set(key, reading);
    }
    return [...readings.values()].sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp)).slice(-maxPoints);
  }, [current.history, liveHistory, maxPoints, source]);
  const storedLatest = current.history[current.history.length - 1];
  const liveLatest = source === "real" ? liveHistory[liveHistory.length - 1] : null;
  const latest = liveLatest && (!storedLatest || Date.parse(liveLatest.timestamp) > Date.parse(storedLatest.timestamp)) ? liveLatest : storedLatest;
  return {
    ...current,
    connected, usb, latest,
    history: combinedHistory,
    monitoringHistory: source === "real" && !USE_MOCK ? monitoringHistory : [],
    retry: () => setReload((value) => value + 1),
  };
}
