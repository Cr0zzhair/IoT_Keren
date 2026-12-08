import { useState } from "react";
import { useReadings } from "./hooks/useReadings";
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

export default function App() {
  const [page, setPage] = useState("dashboard");
  const [source, setSource] = useState("simulation");
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState("");
  const { history, total, tests, latest, samples, loading, error, connected, retry } = useReadings(source);
  const now = useClock();

  // dianggap online jika data terakhir masuk kurang dari 5 detik lalu
  const age = now - Date.parse(latest?.timestamp);
  const online = connected && age >= 0 && age < 5000;
  const result = latest?.label ? latest : tests.find((test) => test.id === latest?.measurement_id);

  async function handleExport() {
    setExporting(true);
    setExportError("");
    try {
      await exportDataset(source, history);
    } catch (exportFailure) {
      setExportError(exportFailure.message);
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="layout">
      <Sidebar page={page} onNavigate={setPage} />

      <main className="main">
        <Header now={now} online={connected} />
        <div className="data-toolbar">
          {USE_MOCK ? <span>Pratinjau data dummy frontend</span> : (
            <label>
              Sumber data
              <select value={source} disabled={exporting} onChange={(event) => {
                setSource(event.target.value);
                setExportError("");
              }}>
                <option value="simulation">Simulasi</option>
                <option value="real">Hardware asli</option>
              </select>
            </label>
          )}
          {loading && <span role="status">Memuat data…</span>}
        </div>
        {error && <div className="data-error" role="alert">{error} <button onClick={retry}>Coba lagi</button></div>}
        {exportError && <div className="data-error" role="alert">{exportError}</div>}

        {page === "dashboard" && (
          <>
            <StatCards total={total} />
            <section className="grid">
              <MonitoringPanel latest={latest} />
              <ClassificationCard result={result} latest={latest} />
              <SampleInfo latest={latest} samples={samples} />
              <SensorChart data={history} />
              <HistoryTable rows={tests} samples={samples} limit={5} onSeeAll={() => setPage("riwayat")} />
            </section>
          </>
        )}

        {page === "riwayat" && <HistoryTable rows={tests} samples={samples} showDate />}

        {page !== "dashboard" && page !== "riwayat" && (
          <div className="card placeholder">
            Halaman <strong>{PAGES.find((p) => p.id === page)?.label}</strong> sedang dalam pengembangan.
          </div>
        )}

        <Footer online={online} connected={connected} lastUpdate={latest?.timestamp}
          onExport={handleExport} exporting={exporting} exportDisabled={loading || Boolean(error)} />
      </main>
    </div>
  );
}
