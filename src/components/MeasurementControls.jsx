import { useEffect, useState } from "react";
import { fetchActiveMeasurement, startMeasurement, cancelMeasurement } from "../services/dataSource";
import { EXPERIMENT } from "../config/experiment";

export default function MeasurementControls({ samples, latest, usb }) {
  const [sampleId, setSampleId] = useState("S01");
  const [repetition, setRepetition] = useState(1);
  const [active, setActive] = useState(null);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    let alive = true;
    let fetching = false;
    async function refresh() {
      if (fetching) return;
      fetching = true;
      try {
        const result = await fetchActiveMeasurement(controller.signal);
        if (alive) {
          setActive(result.measurement);
          setError("");
        }
      } catch (failure) {
        if (alive) setError(failure.message);
      } finally {
        fetching = false;
        if (alive) setLoading(false);
      }
    }
    void refresh();
    const timer = setInterval(refresh, 3000);
    return () => { alive = false; controller.abort(); clearInterval(timer); };
  }, []);

  async function start() {
    setStarting(true);
    setError("");
    try {
      setActive(await startMeasurement(sampleId, repetition));
    } catch (failure) {
      setError(failure.message);
    } finally {
      setStarting(false);
    }
  }

  async function cancel() {
    setStarting(true);
    try {
      await cancelMeasurement(active.id);
      setActive(null);
      setError("");
    } catch (failure) { setError(failure.message); }
    finally { setStarting(false); }
  }

  const currentReading = latest?.measurement_id === active?.id ? latest : null;
  return (
    <section className="card measurement-controls" aria-label="Pengukuran hardware">
      <div className="data-toolbar">
        <label>Sampel
          <select value={sampleId} disabled={Boolean(active) || starting} onChange={(event) => setSampleId(event.target.value)}>
            {Object.values(samples).map((sample) => <option key={sample.sample_id} value={sample.sample_id}>{sample.sample_id} · {sample.name}</option>)}
          </select>
        </label>
        <label>Pengulangan
          <select value={repetition} disabled={Boolean(active) || starting} onChange={(event) => setRepetition(Number(event.target.value))}>
            {Array.from({ length: EXPERIMENT.repetitions }, (_, index) => <option key={index + 1} value={index + 1}>{index + 1}</option>)}
          </select>
        </label>
        <button className="btn-outline" disabled={loading || starting || Boolean(active) || !samples[sampleId] || Boolean(error) || !usb.can_record} onClick={start}>
          {starting ? "Memulai…" : "Mulai pengukuran"}
        </button>
        {active && <span role="status">Sesi #{active.id} · {currentReading ? `${currentReading.elapsed_time_sec + 1}/60 pembacaan` : "Menunggu ESP32 mengirim data"}</span>}
        {active && <button className="btn-ghost" disabled={starting} onClick={cancel}>Batalkan sesi</button>}
      </div>
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
