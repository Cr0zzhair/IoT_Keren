import { useMemo, useState } from "react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { ChartNoAxesColumn } from "lucide-react";

const RANGES = [
  { label: "1 Menit", sec: 60,   step: 10 },
  { label: "5 Menit", sec: 300,  step: 60 },
  { label: "1 Jam",   sec: 3600, step: 600 },
];

export default function SensorChart({ data, sensors }) {
  const [range, setRange] = useState(RANGES[0]);

  const points = useMemo(() => {
    if (!data.length) return [];
    const lastMs = Date.parse(data[data.length - 1].timestamp);
    const start = Math.max(Date.parse(data[0].timestamp), lastMs - range.sec * 1000);
    return data
      .filter((r) => Date.parse(r.timestamp) >= start)
      .map((r) => ({ ...r, t: Math.round((Date.parse(r.timestamp) - start) / 1000) }));
  }, [data, range]);

  const ticks = Array.from({ length: range.sec / range.step + 1 }, (_, i) => i * range.step);
  const fmt = (s) => (range.sec <= 60 ? `${s}s` : `${Math.round(s / 60)}m`);

  return (
    <div className="card area-chart">
      <div className="card-head">
        <h3 className="card-title"><ChartNoAxesColumn size={20} /> Grafik Respons Sensor</h3>
        <div className="tabs">
          {RANGES.map((r) => (
            <button key={r.label} className={r === range ? "active" : ""} onClick={() => setRange(r)}>{r.label}</button>
          ))}
        </div>
      </div>
      <div className="chart-wrap">
      <ResponsiveContainer width="100%" height={250}>
        <LineChart data={points} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
          <XAxis dataKey="t" type="number" domain={[0, range.sec]} ticks={ticks} tickFormatter={fmt}
                 tick={{ fontSize: 12 }} stroke="#9ca3af" />
          <YAxis tick={{ fontSize: 12 }} stroke="#9ca3af" unit={sensors[0]?.unit} />
          <Tooltip labelFormatter={(s) => `Detik ke-${s}`} formatter={(value) => sensors[0]?.unit ? `${Number(value).toFixed(3)} V` : value} />
          {sensors.map((s) => (
            <Line key={s.key} type="monotone" dataKey={s.key} name={s.label} stroke={s.color}
                  strokeWidth={2.5} dot={false} isAnimationActive={false} />
          ))}
        </LineChart>
      </ResponsiveContainer>
      <ul className="chart-legend">
        {sensors.map((s) => (
          <li key={s.key}><span className="dot" style={{ background: s.color }} />{s.label}</li>
        ))}
      </ul>
      {!points.length && <div className="chart-empty" role="status">Menunggu pembacaan sensor</div>}
      </div>
    </div>
  );
}
