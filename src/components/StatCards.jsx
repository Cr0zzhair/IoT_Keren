import { Radio, Database, FlaskConical, Clock } from "lucide-react";
import { EXPERIMENT } from "../config/experiment";
import { formatNumber } from "../utils/format";

export default function StatCards({ total, online, samples }) {
  const cards = [
    { icon: Radio, value: online ? "Online" : "Offline", label: "Status Perangkat", tone: "green" },
    { icon: Database,     value: total == null ? "–" : formatNumber(total), label: "Total Data", tone: "yellow" },
    { icon: FlaskConical, value: Object.keys(samples).filter((id) => id !== "S00").length, label: "Variasi Sampel", tone: "blue" },
    { icon: Clock,        value: `${EXPERIMENT.durationSec} s`,  label: "Durasi Pengukuran", tone: "purple" },
  ];
  return (
    <section className="stats">
      {cards.map(({ icon: Icon, value, label, tone }) => (
        <div key={label} className={`stat stat-${tone}`}>
          <Icon size={38} strokeWidth={1.6} className="stat-icon" />
          <div>
            <div className="stat-value">{value}</div>
            <div className="stat-label">{label}</div>
          </div>
        </div>
      ))}
    </section>
  );
}
