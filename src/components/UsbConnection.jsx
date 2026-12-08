import { useState } from "react";
import { selectUsbPort, pauseUsb } from "../services/dataSource";

export default function UsbConnection({ usb }) {
  const [error, setError] = useState("");
  const [changing, setChanging] = useState(false);
  async function choose(port) {
    setChanging(true);
    setError("");
    try { await selectUsbPort(port); } catch (failure) { setError(failure.message); }
    finally { setChanging(false); }
  }
  async function togglePause() {
    setChanging(true);
    setError("");
    try { await pauseUsb(usb.state !== "paused"); } catch (failure) { setError(failure.message); }
    finally { setChanging(false); }
  }
  return (
    <section className="card usb-connection" aria-label="Koneksi USB ESP32">
      <div className="data-toolbar">
        <strong>{usb.message}</strong>
        {usb.ports.length > 0 && <label>Port USB
          <select value={usb.port || ""} disabled={changing || usb.recording} onChange={(event) => choose(event.target.value)}>
            <option value="">Otomatis</option>
            {usb.ports.map((port) => <option key={port.port} value={port.port}>{port.name}</option>)}
          </select>
        </label>}
        <button className="btn-ghost" disabled={changing || usb.recording} onClick={togglePause}>
          {usb.state === "paused" ? "Sambungkan USB" : "Lepaskan port USB"}
        </button>
      </div>
      <p className="usb-help">Nilai sensor tampil saat data USB masuk. Pilih sampel dan mulai pengukuran untuk menyimpan satu sesi.</p>
      {usb.interval_ms > 1500 && <p role="status">Interval data saat ini {Math.round(usb.interval_ms / 1000)} detik. Gunakan sketch USB 1 detik untuk pengukuran 60 detik.</p>}
      {usb.recording_error && <p role="alert">{usb.recording_error}</p>}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
