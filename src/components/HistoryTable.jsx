import { History, ArrowRight } from "lucide-react";
import { sampleInfo } from "../config/samples";
import { formatTime, formatDate } from "../utils/format";

export default function HistoryTable({ rows, limit, onSeeAll, showDate = false }) {
  const shown = limit ? rows.slice(0, limit) : rows;
  return (
    <div className="card area-hist">
      <div className="card-head">
        <h3 className="card-title"><History size={20} /> Riwayat Pengujian</h3>
        {onSeeAll && (
          <button className="btn-ghost" onClick={onSeeAll}>Lihat Semua <ArrowRight size={14} /></button>
        )}
      </div>
      <table className="table">
        <thead>
          <tr><th>Waktu</th><th>Sampel</th><th>Kategori</th><th>Akurasi</th></tr>
        </thead>
        <tbody>
          {shown.map((r, i) => (
            <tr key={`${r.timestamp}-${i}`}>
              <td>{showDate && `${formatDate(r.timestamp)} `}{formatTime(r.timestamp)}</td>
              <td>{sampleInfo(r.sample_id).name}</td>
              <td>{r.label}</td>
              <td>{r.confidence != null ? `${r.confidence}%` : "–"}</td>
            </tr>
          ))}
          {!shown.length && <tr><td colSpan={4} className="empty">Belum ada riwayat</td></tr>}
        </tbody>
      </table>
    </div>
  );
}
