import { CircleCheck, CircleAlert } from "lucide-react";
import { formatDateTime } from "../utils/format";

export default function Footer({ online, connected, lastUpdate }) {
  return (
    <footer className="footer">
      <div className="footer-status">
        {online
          ? <><CircleCheck size={22} className="ok" /> <strong>Menerima data sensor</strong></>
          : <><CircleAlert size={22} className="warn" /> <strong>{connected ? "Menunggu data sensor…" : "Koneksi backend terputus"}</strong></>}
        <span className="sep" />
        <span>Terakhir Update: {lastUpdate ? formatDateTime(lastUpdate) : "-"}</span>
      </div>
      <span className="footer-brand">HERBAL SENSE</span>
    </footer>
  );
}
