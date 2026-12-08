import { House, Activity, History, Settings, Sprout, FlaskConical, ChartNoAxesCombined, Download, ChartColumn, Radio } from "lucide-react";

export const PAGES = [
  { id: "dashboard",  label: "Overview", icon: House, title: "Overview Dashboard", description: "Ringkasan perangkat dan pengujian aroma herbal" },
  { id: "monitoring", label: "Monitoring Sensor", icon: Activity, description: "Pembacaan sensor dan kondisi lingkungan secara langsung" },
  { id: "eksperimen", label: "Pengujian Sampel", icon: FlaskConical, description: "Pilih sampel dan rekam satu sesi pengukuran" },
  { id: "visualisasi", label: "Grafik Real-time", icon: ChartNoAxesCombined, description: "Amati perubahan respons sensor selama pengukuran" },
  { id: "riwayat", label: "Dataset & Riwayat", icon: History, description: "Telusuri sesi pengujian yang telah selesai" },
  { id: "ekspor", label: "Ekspor Dataset", icon: Download, description: "Unduh dataset pengukuran dari database" },
  { id: "analisis", label: "Analisis Data", icon: ChartColumn, description: "Bandingkan rata-rata respons sensor dari data tersimpan" },
  { id: "pengaturan", label: "Pengaturan",   icon: Settings },
];

export default function Sidebar({ page, onNavigate, online }) {
  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-mark"><Sprout size={31} strokeWidth={1.7} /></div>
        <div><div className="brand-name">HERBAL SENSE</div><div className="brand-sub">Electronic Nose System</div></div>
      </div>

      <nav className="nav">
        {PAGES.map(({ id, label, icon: Icon }) => (
          <button key={id} aria-current={page === id ? "page" : undefined} className={`nav-item ${page === id ? "active" : ""}`} onClick={() => onNavigate(id)}>
            <Icon size={20} />
            <span>{label}</span>
          </button>
        ))}
      </nav>

      <div className="sidebar-foot">
        <Radio size={18} /><div><strong>ESP32-C3</strong><span>{online ? "Perangkat terhubung" : "Menunggu perangkat"}</span></div>
      </div>
    </aside>
  );
}
