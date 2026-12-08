import { History, ArrowRight } from "lucide-react";
import { sampleInfo } from "../config/samples";
import { formatTime, formatDate } from "../utils/format";

export default function HistoryTable({ rows, samples, limit, onSeeAll, showDate = false }) {
  const shown = limit ? rows.slice(0, limit) : rows;
  return (
    <div className="card area-hist">
      <div className="card-head">
        <h3 className="card-title"><History size={20} /> Riwayat Pengujian</h3>
        {onSeeAll && (
          <button className="btn-ghost" onClick={onSeeAll}>Lihat Semua <ArrowRight size={14} /></button>
        )}
      </div>
      <div className="table-scroll">
      <table className="table">
        <thead>
          <tr><th>Waktu</th><th>Sampel</th><th>Pengulangan</th><th>Hasil Klasifikasi</th><th>Keyakinan</th></tr>
        </thead>
        <tbody>
          {shown.map((r, i) => (
            <tr key={r.id ?? `${r.timestamp}-${i}`}>
              <td>{showDate && `${formatDate(r.timestamp)} `}{formatTime(r.timestamp)}</td>
              <td>{sampleInfo(r.sample_id, samples).name}</td>
              <td>{r.repetition ?? "–"}</td>
              <td>{r.label ?? "Menunggu model"}</td>
              <td>{r.confidence != null ? `${r.confidence}%` : "–"}</td>
            </tr>
          ))}
          {!shown.length && <tr><td colSpan={5} className="empty">Belum ada riwayat</td></tr>}
        </tbody>
      </table>
      </div>
    </div>
  );
}
