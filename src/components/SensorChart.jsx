import { useMemo, useState } from "react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { ChartNoAxesColumn } from "lucide-react";

const RANGES = [
  { label: "1 Menit", sec: 60, step: 10 },
  { label: "5 Menit", sec: 300, step: 60 },
  { label: "1 Jam", sec: 3600, step: 600 },
];

function autoDomain(points, sensor) {
  const values = points.map(r => r[sensor.key]).filter(Number.isFinite);
  if (!values.length) return [0, sensor.max];
  const min = Math.min(...values), max = Math.max(...values);
  const pad = Math.max((max - min) * 0.1, sensor.unit === "V" ? 0.005 : 1);
  return [min - pad, max + pad];
}

export default function SensorChart({ data, sensors }) {
  const [range, setRange] = useState(RANGES[0]);
  const [mode, setMode] = useState("auto");
  const points = useMemo(() => {
    const valid = data.filter(r => Number.isFinite(Date.parse(r.timestamp)))
      .sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp));
    if (!valid.length) return [];
    const end = Date.parse(valid[valid.length - 1].timestamp);
    const start = Math.max(Date.parse(valid[0].timestamp), end - range.sec * 1000);
    return valid.filter(r => Date.parse(r.timestamp) >= start)
      .map(r => ({ ...r, t: (Date.parse(r.timestamp) - start) / 1000 }));
  }, [data, range]);
  const ticks = Array.from({ length: range.sec / range.step + 1 }, (_, i) => i * range.step);
  const fmt = s => range.sec <= 60 ? `${s}s` : `${Math.round(s / 60)}m`;
  const groups = mode === "auto" ? sensors.map(s => [s]) : [sensors];
  return (
    <div className="card area-chart">
      <div className="card-head">
        <h3 className="card-title"><ChartNoAxesColumn size={20} /> Grafik Respons Sensor</h3>
        <div className="tabs">
          {RANGES.map(r => <button key={r.label} className={r === range ? "active" : ""} onClick={() => setRange(r)}>{r.label}</button>)}
        </div>
        <div className="tabs">
          <button aria-pressed={mode === "auto"} className={mode === "auto" ? "active" : ""} onClick={() => setMode("auto")}>Autoscale</button>
          <button aria-pressed={mode === "fixed"} className={mode === "fixed" ? "active" : ""} onClick={() => setMode("fixed")}>Gabungan (skala tetap)</button>
        </div>
      </div>
      <p className="section-note">{mode === "auto" ? "Sumbu Y menyesuaikan rentang setiap sensor dengan padding 10% dan rentang minimum 0,010 V." : "Skala tetap untuk membandingkan tegangan antarsensor."}</p>
      {!points.length && <p className="section-note" role="status">Menunggu pembacaan sensor</p>}
      <div className={`sensor-chart-grid ${mode === "fixed" ? "sensor-chart-combined" : ""}`}>
      {groups.map(group => {
        const s = group[0];
        if (!s) return null;
        const domain = mode === "auto" ? autoDomain(points, s) : [0, Math.max(...group.map(x => x.max))];
        return <div key={s.key} style={{ minWidth: 0, marginBottom: 18 }}>
          <h4 style={{ margin: "8px 0", color: mode === "auto" ? s.color : "inherit" }}>{mode === "auto" ? s.label : "Semua sensor"}</h4>
          <ResponsiveContainer width="100%" height={mode === "auto" ? 190 : 280}>
            <LineChart data={points} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
              <XAxis dataKey="t" type="number" domain={[0, range.sec]} ticks={ticks} tickFormatter={fmt} tick={{ fontSize: 11 }} />
              <YAxis type="number" domain={domain} allowDataOverflow tickCount={5} width={65} tick={{ fontSize: 11 }} tickFormatter={v => s.unit ? `${Number(v).toFixed(3)} V` : Number(v).toFixed(1)} />
              <Tooltip labelFormatter={v => `Detik ke-${Number(v).toFixed(1)}`} formatter={v => s.unit ? `${Number(v).toFixed(3)} V` : v} />
              {group.map(item => <Line key={item.key} type="linear" dataKey={item.key} name={item.label} stroke={item.color} strokeWidth={2} dot={points.length <= 1 ? { r: 3 } : false} connectNulls={false} isAnimationActive={false} />)}
            </LineChart>
          </ResponsiveContainer>
          <ul className="chart-legend" style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "center" }}>
            {group.map(item => <li key={item.key}><span className="dot" style={{ background: item.color }} />{item.label}</li>)}
          </ul>
        </div>;
      })}
      </div>
    </div>
  );
}
