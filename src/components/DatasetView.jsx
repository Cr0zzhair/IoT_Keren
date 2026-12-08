import { useState } from "react";
import { Search, Download } from "lucide-react";
import HistoryTable from "./HistoryTable";

export default function DatasetView({ rows, samples, onExport, exporting, exportDisabled }) {
  const [query, setQuery] = useState("");
  const [sampleId, setSampleId] = useState("");
  const [date, setDate] = useState("");
  const [page, setPage] = useState(0);
  const filtered = rows.filter((row) => {
    const name = samples[row.sample_id]?.name ?? row.sample_id;
    const day = new Date(row.timestamp).toLocaleDateString("en-CA");
    return (!sampleId || row.sample_id === sampleId) && (!date || day === date) &&
      `${name} ${row.sample_id}`.toLowerCase().includes(query.toLowerCase());
  });
  const pageCount = Math.max(1, Math.ceil(filtered.length / 10));
  const currentPage = Math.min(page, pageCount - 1);
  return (
    <div className="page-stack">
      <div className="card filter-bar">
        <label className="search-field"><Search size={17} /><input aria-label="Cari sampel" placeholder="Cari nama atau ID sampel" value={query} onChange={(event) => { setQuery(event.target.value); setPage(0); }} /></label>
        <select aria-label="Filter sampel" value={sampleId} onChange={(event) => { setSampleId(event.target.value); setPage(0); }}>
          <option value="">Semua sampel</option>
          {Object.values(samples).map((sample) => <option key={sample.sample_id} value={sample.sample_id}>{sample.name}</option>)}
        </select>
        <input aria-label="Tanggal pengujian" type="date" value={date} onChange={(event) => { setDate(event.target.value); setPage(0); }} />
        <button className="btn-primary" onClick={onExport} disabled={exporting || exportDisabled}><Download size={16} />Ekspor dataset</button>
      </div>
      <HistoryTable rows={filtered.slice(currentPage * 10, (currentPage + 1) * 10)} samples={samples} showDate />
      <div className="pagination"><span>{filtered.length} sesi pengujian</span><div>
        <button className="btn-ghost" disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)}>Sebelumnya</button>
        <span>{currentPage + 1} / {pageCount}</span>
        <button className="btn-ghost" disabled={currentPage >= pageCount - 1} onClick={() => setPage(currentPage + 1)}>Berikutnya</button>
      </div></div>
    </div>
  );
}
