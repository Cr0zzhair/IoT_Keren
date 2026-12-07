import { Leaf } from "lucide-react";
import { EXPERIMENT } from "../config/experiment";

export default function ClassificationCard({ result, latest }) {
  const measuring = latest?.status === "mengukur";
  const progress = measuring ? ((latest.elapsed_time_sec + 1) / EXPERIMENT.durationSec) * 100 : 100;

  return (
    <div className="card area-cls">
      <h3 className="card-title"><Leaf size={20} /> Hasil Klasifikasi</h3>
      <div className="cls-box">
        <Leaf size={56} strokeWidth={1.4} className="cls-icon" />
        <div>
          <div className="cls-label">{result?.label ?? "Menunggu…"}</div>
          <p className="cls-desc">
            {result
              ? <>Pola aroma terdeteksi<br />sebagai {result.label}{result.confidence != null && ` (${result.confidence}%)`}</>
              : "Belum ada hasil pengujian"}
          </p>
        </div>
      </div>
      <div className="cls-progress">
        <div className="cls-progress-text">
          {measuring ? `Mengukur sampel… ${latest.elapsed_time_sec + 1}/${EXPERIMENT.durationSec} s` : "Pengukuran selesai"}
        </div>
        <div className="bar"><div style={{ width: `${progress}%` }} /></div>
      </div>
    </div>
  );
}
