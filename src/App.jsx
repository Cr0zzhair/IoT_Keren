import { useState } from "react";
import { useReadings } from "./hooks/useReadings";
import { useClock } from "./hooks/useClock";
import { exportReadingsCsv } from "./utils/exportCsv";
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
  const { history, total, tests, latest } = useReadings();
  const now = useClock();

  // dianggap online jika data terakhir masuk kurang dari 5 detik lalu
  const online = latest != null && now - Date.parse(latest.timestamp) < 5000;

  return (
    <div className="layout">
      <Sidebar page={page} onNavigate={setPage} />

      <main className="main">
        <Header now={now} online={online} />

        {page === "dashboard" && (
          <>
            <StatCards total={total} />
            <section className="grid">
              <MonitoringPanel latest={latest} />
              <ClassificationCard result={tests[0]} latest={latest} />
              <SampleInfo latest={latest} />
              <SensorChart data={history} />
              <HistoryTable rows={tests} limit={5} onSeeAll={() => setPage("riwayat")} />
            </section>
          </>
        )}

        {page === "riwayat" && <HistoryTable rows={tests} showDate />}

        {page !== "dashboard" && page !== "riwayat" && (
          <div className="card placeholder">
            Halaman <strong>{PAGES.find((p) => p.id === page)?.label}</strong> sedang dalam pengembangan.
          </div>
        )}

        <Footer online={online} lastUpdate={latest?.timestamp} onExport={() => exportReadingsCsv(history)} />
      </main>
    </div>
  );
}
