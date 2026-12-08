import { FlaskConical } from "lucide-react";
import { sampleInfo } from "../config/samples";
import { EXPERIMENT } from "../config/experiment";

export default function SampleInfo({ latest, samples }) {
  const info = sampleInfo(latest?.sample_id, samples);
  const rows = [
    ["Jenis Sampel", info.name],
    ["Komposisi", info.composition],
    ["Pengulangan", latest?.repetition != null ? `${latest.repetition} / ${EXPERIMENT.repetitions}` : "-"],
    ["ID Sampel", latest?.sample_id ?? "-"],
  ];
  return (
    <div className="card area-info">
      <h3 className="card-title"><FlaskConical size={20} /> Informasi Sampel</h3>
      <dl className="info-list">
        {rows.map(([k, v]) => (
          <div key={k}><dt>{k}</dt><dd>: {v}</dd></div>
        ))}
      </dl>
    </div>
  );
}
