import { House, ChartColumn, History, Settings, Info, Sprout } from "lucide-react";
import { LeafArt } from "./Decor";

export const PAGES = [
  { id: "dashboard",  label: "Dashboard",    icon: House },
  { id: "monitoring", label: "Monitoring",   icon: ChartColumn },
  { id: "riwayat",    label: "Riwayat Data", icon: History },
  { id: "pengaturan", label: "Pengaturan",   icon: Settings },
  { id: "tentang",    label: "Tentang",      icon: Info },
];

export default function Sidebar({ page, onNavigate }) {
  return (
    <aside className="sidebar">
      <div className="brand">
        <Sprout size={44} strokeWidth={1.6} className="brand-icon" />
        <div className="brand-name">HERBAL<br />SENSE</div>
        <div className="brand-sub">WAK KU</div>
      </div>

      <nav className="nav">
        {PAGES.map(({ id, label, icon: Icon }) => (
          <button key={id} className={`nav-item ${page === id ? "active" : ""}`} onClick={() => onNavigate(id)}>
            <Icon size={20} />
            <span>{label}</span>
          </button>
        ))}
      </nav>

      <div className="sidebar-foot">
        <LeafArt className="sidebar-leaf" />
        <p className="tagline">"Kenali Aromanya,<br />Jaga Kualitasnya!"</p>
      </div>
    </aside>
  );
}
