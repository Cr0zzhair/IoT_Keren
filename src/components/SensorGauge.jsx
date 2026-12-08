export default function SensorGauge({ sensor, value }) {
  const pct = value == null ? 0 : Math.max(0, Math.min(100, (value / sensor.max) * 100));
  const high = value != null && sensor.warn != null && value >= sensor.warn;
  const arc = "M10 50 A40 40 0 0 1 90 50";

  return (
    <div className="gauge">
      <div className="gauge-label">{sensor.label}</div>
      <svg viewBox="0 0 100 58" className="gauge-svg">
        <path d={arc} pathLength="100" className="gauge-track" />
        <path d={arc} pathLength="100" stroke={sensor.color} className="gauge-bar"
              strokeDasharray={`${pct} 100`} />
        <text x="50" y="50" textAnchor="middle" className="gauge-value">{value == null ? "-" : sensor.unit ? value.toFixed(3) : value}</text>
      </svg>
      <div className="gauge-status">
        <span className="dot" style={{ background: high ? "#ef4444" : sensor.color }} />
        {value == null ? sensor.optional ? "Belum aktif" : "Menunggu" : sensor.unit || (high ? "Tinggi" : "Normal")}
      </div>
    </div>
  );
}
