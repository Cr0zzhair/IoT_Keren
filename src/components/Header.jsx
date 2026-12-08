import { Leaf, Wifi, WifiOff, CalendarDays } from "lucide-react";
import { formatDateTime } from "../utils/format";
import { HerbArt } from "./Decor";

export default function Header({ now, online }) {
  return (
    <header className="header">
      <div>
        <h1 className="title">
          HERBAL SENSE <span>WAK KU</span>
          <Leaf className="title-leaf" size={30} />
        </h1>
        <p className="subtitle">Electronic Nose untuk Identifikasi Pola Aroma Temulawak dan Kunyit</p>
      </div>
      <div className="header-right">
        <div className="header-pills">
          <span className={`pill ${online ? "pill-online" : "pill-offline"}`}>
            {online ? <Wifi size={16} /> : <WifiOff size={16} />}
            {online ? "Backend terhubung" : "Backend terputus"}
          </span>
          <span className="pill">
            <CalendarDays size={16} />
            {formatDateTime(now)}
          </span>
        </div>
        <HerbArt className="header-art" />
      </div>
    </header>
  );
}
