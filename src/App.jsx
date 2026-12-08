import { useMemo, useState } from "react";
import { Download, FileSpreadsheet, ArrowRight, FlaskConical, Settings, Database, Activity } from "lucide-react";
import { useReadings } from "./hooks/useReadings";
import { exportMonitoringCsv } from "./utils/exportCsv";
import { useClock } from "./hooks/useClock";
import { exportDataset, USE_MOCK } from "./services/dataSource";
import Sidebar, { PAGES } from "./components/Sidebar";
import Header from "./components/Header";
import StatCards from "./components/StatCards";
import MonitoringPanel from "./components/MonitoringPanel";
import ClassificationCard from "./components/ClassificationCard";
import SampleInfo from "./components/SampleInfo";
import SensorChart from "./components/SensorChart";
import HistoryTable from "./components/HistoryTable";
import Footer from "./components/Footer";
import MeasurementControls from "./components/MeasurementControls";
import { SENSORS, TGS_SENSORS } from "./config/sensors";
import UsbConnection from "./components/UsbConnection";
import DatasetView from "./components/DatasetView";
import DataAnalysis from "./components/DataAnalysis";

export default function App() {
  const [page, setPage] = useState("dashboard");
  const [source, setSource] = useState("real");
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState("");
  const [exportSuccess, setExportSuccess] = useState(false);
  const { history, total, tests, latest, samples, loading, error, connected, retry, usb, monitoringHistory } = useReadings(source);
  const now = useClock();
  const sensorType = latest?.sensor_type ?? (source === "real" && !USE_MOCK ? "tgs" : "mq");
  const sensors = sensorType === "tgs" ? TGS_SENSORS : SENSORS;
  const chartHistory = history.filter((reading) => (reading.sensor_type ?? "mq") === sensorType);
  const age = now - Date.parse(latest?.timestamp);
  const freshness = latest?.transport === "usb" ? Math.max(5000, (usb.interval_ms || 30000) * 2) : 5000;
  const online = connected && age >= 0 && age < freshness && (latest?.transport !== "usb" || usb.state === "connected");
  const result = latest?.label ? latest : tests.find((test) => test.id === latest?.measurement_id);
  const meta = PAGES.find((item) => item.id === page);
  const exportDisabled = loading || Boolean(error);
  const monitoringRows = useMemo(() => [...new Map(monitoringHistory
    .filter((row) => row.source === "real" && row.transport === "usb" && row.sensor_type === "tgs")
    .map((row) => [`${row.timestamp}|${row.uptime_ms}`, row])).values()]
    .sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp)), [monitoringHistory]);


  async function handleExport() {
    setExporting(true);
    setExportError("");
    setExportSuccess(false);
    try {
      await exportDataset(source, chartHistory, sensorType);
      setExportSuccess(true);
    } catch (failure) {
      setExportError(failure.message);
    } finally { setExporting(false); }
  }

  return (
    <div className="layout">
      <Sidebar page={page} onNavigate={setPage} online={online && source === "real"} />
      <main className="main">
        <Header now={now} online={online} title={meta.title ?? meta.label} description={meta.description} simulation={source === "simulation" || USE_MOCK} />
        {loading && <div className="load-status" role="status">Memuat data…</div>}
        {!connected && !loading && <div className="data-error" role="alert">Koneksi server terputus. Sistem akan mencoba menyambungkan kembali.</div>}
        {error && <div className="data-error" role="alert">{error} <button onClick={retry}>Coba lagi</button></div>}
        {exportError && <div className="data-error" role="alert">{exportError}</div>}
        {source === "real" && usb.state === "error" && page !== "pengaturan" && <div className="data-error" role="alert">Perangkat belum bisa dibaca. <button onClick={() => setPage("pengaturan")}>Periksa pengaturan perangkat</button></div>}

        {page === "dashboard" && <div className="page-stack">
          <div className="page-actions"><span className="section-note">{online ? "Pembacaan perangkat sedang berlangsung" : "Hubungkan perangkat untuk memulai pemantauan"}</span><button className="btn-primary" onClick={() => setPage("eksperimen")}><FlaskConical size={17} /> Mulai pengujian <ArrowRight size={16} /></button></div>
          <StatCards total={total} online={online} samples={samples} />
          <div className="overview-top"><SampleInfo latest={latest} samples={samples} /><MonitoringPanel latest={latest} sensors={sensors} /></div>
          <div className="overview-bottom"><SensorChart data={chartHistory} sensors={sensors} /><ClassificationCard result={result} latest={latest} /></div>
          <HistoryTable rows={tests} samples={samples} limit={5} onSeeAll={() => setPage("riwayat")} />
        </div>}

        {page === "monitoring" && <div className="page-stack"><MonitoringPanel latest={latest} sensors={sensors} /><SensorChart data={chartHistory} sensors={sensors} /></div>}

        <div hidden={page !== "eksperimen"}>
          {source === "real" && !USE_MOCK ? <div className="experiment-grid">
            <div className="page-stack"><MeasurementControls samples={samples} latest={latest} usb={usb} /><SampleInfo latest={latest} samples={samples} /></div>
            <div className="page-stack"><ClassificationCard result={result} latest={latest} /><section className="card experiment-note"><Activity size={24} /><h3>Pengukuran 60 detik</h3><p>Pilih sampel yang terpasang dan nomor pengulangannya. Perangkat merekam 60 pembacaan dengan interval satu detik.</p><p>{usb.can_record ? "Perangkat siap untuk pengukuran." : "Menunggu perangkat dengan pembacaan sensor setiap detik."}</p></section></div>
          </div> : <section className="card empty-state"><FlaskConical size={40} /><h3>Pengujian sampel menggunakan perangkat</h3><p>Pilih sumber Hardware asli pada Pengaturan untuk menjalankan pengukuran.</p><button className="btn-primary" onClick={() => setPage("pengaturan")}>Buka pengaturan</button></section>}
        </div>

        {page === "visualisasi" && <div className="page-stack"><SensorChart data={chartHistory} sensors={sensors} /><div className="equal-grid"><SampleInfo latest={latest} samples={samples} /><ClassificationCard result={result} latest={latest} /></div></div>}
        {page === "riwayat" && <DatasetView rows={tests} samples={samples} onExport={() => setPage("ekspor")} exporting={exporting} exportDisabled={exportDisabled} />}
        {page === "ekspor" && <div className="page-stack"><section className="card export-card">
          <div className="export-illustration"><FileSpreadsheet size={58} strokeWidth={1.5} /></div>
          <h2>Ekspor Dataset Penelitian</h2><p>Unduh pembacaan sesi pengukuran selesai dari Supabase.</p>
          <dl className="export-details"><div><dt>Format file</dt><dd>CSV</dd></div><div><dt>Sumber data</dt><dd>{source === "real" ? "Hardware asli" : "Simulasi"}</dd></div><div><dt>Sensor</dt><dd>{sensorType.toUpperCase()} · {sensorType === "tgs" ? "14" : "13"} kolom</dd></div><div><dt>Penyimpanan</dt><dd>Database Supabase</dd></div></dl>
          <button className="btn-primary" onClick={handleExport} disabled={exporting || exportDisabled}><Download size={18} /> {exporting ? "Mengunduh…" : "Unduh Dataset CSV"}</button>
          {exportSuccess && <p className="success-message" role="status">Dataset berhasil diunduh.</p>}
        </section>
        <section className="card">
          <div className="card-head"><h3 className="card-title"><Activity size={20} /> Ekspor Monitoring USB</h3>
            <button className="btn-primary" disabled={!monitoringRows.length} onClick={() => exportMonitoringCsv(monitoringRows)}><Download size={18} /> Unduh CSV Monitoring ({monitoringRows.length} record)</button></div>
          <p className="section-note">Data USB selama tab terbuka, maksimal 3.600 record terakhir. Unduh sebelum refresh atau menutup tab. Sesi penelitian disimpan di Supabase melalui halaman Pengujian Sampel.</p>
          <div style={{ overflowX: "auto" }}><table className="table"><thead><tr>
            {["Waktu lokal", "TGS2600 (V)", "TGS2602 (V)", "TGS822 (V)", "Suhu (°C)", "RH (%)", "Tekanan (hPa)"].map(h => <th key={h}>{h}</th>)}
          </tr></thead><tbody>{monitoringRows.slice(-10).reverse().map(r => <tr key={r.timestamp + "|" + r.uptime_ms}>
            <td>{new Date(r.timestamp).toLocaleString("id-ID")}</td>
            {["tgs2600_v", "tgs2602_v", "tgs822_v", "temperature_c", "humidity_pct", "pressure_hpa"].map(k => <td key={k}>{r[k] ?? "—"}</td>)}
          </tr>)}{!monitoringRows.length && <tr><td colSpan={7}>Belum ada data monitoring USB.</td></tr>}</tbody></table></div>
          <p className="section-note">Tabel menampilkan 10 record terbaru. CSV memuat semua record monitoring yang tersedia, dengan timestamp ISO asli.</p>
        </section></div>}
        {page === "analisis" && <DataAnalysis readings={chartHistory} samples={samples} sensors={sensors} />}
        {page === "pengaturan" && <div className="settings-grid">
          <section className="card"><h3 className="card-title"><Settings size={20} /> Sumber Data</h3><label className="field-label">Data yang ditampilkan<select aria-label="Sumber data" value={source} disabled={exporting || usb.recording || USE_MOCK} onChange={(event) => { setSource(event.target.value); setExportError(""); setExportSuccess(false); }}><option value="real">Hardware asli</option><option value="simulation">Simulasi</option></select></label><p className="section-note">Pemantauan perangkat tampil otomatis ketika data sensor masuk.</p></section>
          <section className="card"><h3 className="card-title"><Database size={20} /> Sistem Pengukuran</h3><dl className="info-list"><div><dt>Perangkat</dt><dd>ESP32-C3</dd></div><div><dt>Sensor gas</dt><dd>TGS2600, TGS2602, TGS822</dd></div><div><dt>Lingkungan</dt><dd>BME280</dd></div><div><dt>Sesi</dt><dd>60 detik · 5 pengulangan</dd></div></dl></section>
          {!USE_MOCK && <UsbConnection usb={usb} />}
        </div>}
        <Footer online={online} connected={connected} lastUpdate={latest?.timestamp} />
      </main>
    </div>
  );
}
