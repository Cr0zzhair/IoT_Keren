import { Cpu, Database, FlaskConical, Clock } from "lucide-react";
import { SENSORS } from "../config/sensors";
import { EXPERIMENT } from "../config/experiment";
import { formatNumber } from "../utils/format";

export default function StatCards({ total }) {
  const cards = [
    { icon: Cpu,          value: SENSORS.length,                 label: "Sensor MQ (Aktif)", tone: "green" },
    { icon: Database,     value: formatNumber(total),            label: "Total Data",        tone: "yellow" },
    { icon: FlaskConical, value: EXPERIMENT.repetitions,         label: "Pengulangan",       tone: "green" },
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
