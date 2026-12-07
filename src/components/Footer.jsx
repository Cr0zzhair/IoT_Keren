import { CircleCheck, CircleAlert, Download } from "lucide-react";
import { formatDateTime } from "../utils/format";

export default function Footer({ online, lastUpdate, onExport }) {
  return (
    <footer className="footer">
      <div className="footer-status">
        {online
          ? <><CircleCheck size={22} className="ok" /> <strong>Sistem Berjalan dengan Baik</strong></>
          : <><CircleAlert size={22} className="warn" /> <strong>Menunggu data dari alat…</strong></>}
        <span className="sep" />
        <span>Terakhir Update: {lastUpdate ? formatDateTime(lastUpdate) : "-"}</span>
      </div>
      <button className="btn-outline" onClick={onExport}>
        <Download size={16} /> Ekspor Dataset (CSV)
      </button>
    </footer>
  );
}
