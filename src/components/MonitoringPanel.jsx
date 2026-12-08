import { Activity, Thermometer, Droplet, Gauge } from "lucide-react";
import SensorGauge from "./SensorGauge";

export default function MonitoringPanel({ latest, sensors }) {
  return (
    <div className="card area-mon">
      <h3 className="card-title"><Activity size={20} /> Monitoring Sensor</h3>
      <div className="mon-body">
        <div className="gauges" style={{ "--sensor-count": sensors.length }}>
          {sensors.map((s) => <SensorGauge key={s.key} sensor={s} value={latest?.[s.key]} />)}
        </div>
        <div className="env">
          <div className="env-item">
            <Thermometer size={26} className="env-temp" />
            <div><small>Suhu</small><strong>{latest?.temperature_c ?? "-"} °C</strong></div>
          </div>
          <div className="env-item">
            <Droplet size={26} className="env-hum" />
            <div><small>Kelembapan</small><strong>{latest?.humidity_pct ?? "-"} %</strong></div>
          </div>
          {sensors[0]?.unit === "V" && <div className="env-item">
            <Gauge size={26} />
            <div><small>Tekanan</small><strong>{latest?.pressure_hpa ?? "-"} hPa</strong></div>
          </div>}
        </div>
      </div>
    </div>
  );
}
