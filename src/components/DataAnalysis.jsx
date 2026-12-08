import { useMemo } from "react";
import { ChartColumn } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

export default function DataAnalysis({ readings, samples, sensors }) {
  const rows = useMemo(() => {
    const groups = new Map();
    for (const reading of readings) {
      if (!reading.id || reading.status !== "selesai") continue;
      if (!groups.has(reading.sample_id)) groups.set(reading.sample_id, { id: reading.sample_id, name: samples[reading.sample_id]?.name ?? reading.sample_id, count: 0, sums: {}, counts: {} });
      const group = groups.get(reading.sample_id);
      group.count++;
      for (const sensor of sensors) {
        const value = reading[sensor.key];
        if (value != null) {
          group.sums[sensor.key] = (group.sums[sensor.key] ?? 0) + value;
          group.counts[sensor.key] = (group.counts[sensor.key] ?? 0) + 1;
        }
      }
    }
    return [...groups.values()].map((group) => ({ ...group,
      ...Object.fromEntries(sensors.map((sensor) => [sensor.key, group.counts[sensor.key] ? group.sums[sensor.key] / group.counts[sensor.key] : null])),
    }));
  }, [readings, samples, sensors]);
  return (
    <section className="card analysis-card">
      <h3 className="card-title"><ChartColumn size={20} /> Rata-rata Respons Sensor</h3>
      <p className="section-note">Berdasarkan pembacaan sesi selesai yang dimuat pada sumber data saat ini.</p>
      {rows.length ? <>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={rows} margin={{ top: 20, right: 12, bottom: 12, left: -8 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e6ede8" />
            <XAxis dataKey="id" /><YAxis unit={sensors[0]?.unit} />
            <Tooltip formatter={(value) => Number(value).toFixed(3)} />
            {sensors.map((sensor) => <Bar key={sensor.key} dataKey={sensor.key} name={sensor.label} fill={sensor.color} radius={[4, 4, 0, 0]} />)}
          </BarChart>
        </ResponsiveContainer>
        <div className="table-scroll"><table className="table"><thead><tr><th>Sampel</th><th>Jumlah data</th>{sensors.map((sensor) => <th key={sensor.key}>{sensor.label}{sensor.unit && ` (${sensor.unit})`}</th>)}</tr></thead>
          <tbody>{rows.map((row) => <tr key={row.id}><td>{row.name}</td><td>{row.count}</td>{sensors.map((sensor) => <td key={sensor.key}>{row[sensor.key]?.toFixed(3) ?? "–"}</td>)}</tr>)}</tbody>
        </table></div>
      </> : <div className="empty-state"><ChartColumn size={38} /><h3>Data analisis belum tersedia</h3><p>Selesaikan satu sesi pengukuran untuk melihat ringkasan respons sensor.</p></div>}
    </section>
  );
}
