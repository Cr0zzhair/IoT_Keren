import { Leaf } from "lucide-react";
import { EXPERIMENT } from "../config/experiment";

export default function ClassificationCard({ result, latest }) {
  const measuring = latest?.status === "mengukur";
  const progress = latest?.elapsed_time_sec != null ? ((latest.elapsed_time_sec + 1) / EXPERIMENT.durationSec) * 100 : 0;

  return (
    <div className="card area-cls">
      <h3 className="card-title"><Leaf size={20} /> Hasil Klasifikasi</h3>
      <div className="cls-box">
        <Leaf size={56} strokeWidth={1.4} className="cls-icon" />
        <div>
          <div className="cls-label">{result?.label ?? "Menunggu…"}</div>
          <p className="cls-desc">
            {result?.label
              ? <>Pola aroma terdeteksi<br />sebagai {result.label}{result.confidence != null && ` (${result.confidence}%)`}</>
              : "Menunggu model klasifikasi"}
          </p>
        </div>
      </div>
      <div className="cls-progress">
        <div className="cls-progress-text">
          {measuring ? `Mengukur sampel… ${latest.elapsed_time_sec + 1}/${EXPERIMENT.durationSec} s` : latest?.status === "selesai" ? "Pengukuran selesai" : latest?.status === "preview" ? "Pemantauan langsung melalui USB" : "Menunggu pengukuran"}
        </div>
        <div className="bar"><div style={{ width: `${progress}%` }} /></div>
      </div>
    </div>
  );
}
