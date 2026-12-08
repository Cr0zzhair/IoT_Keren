import { Radio, CalendarDays } from "lucide-react";
import { formatDateTime } from "../utils/format";

export default function Header({ now, online, title, description, simulation }) {
  return (
    <header className="header">
      <div>
        <h1 className="title">{title}</h1>
        {description && <p className="subtitle">{description}</p>}
      </div>
      <div className="header-right">
        <div className="header-pills">
          <span className={`pill ${online ? "pill-online" : "pill-offline"}`}>
            <Radio size={14} />
            {simulation ? "Mode simulasi" : online ? "Perangkat online" : "Menunggu perangkat"}
          </span>
          <span className="pill">
            <CalendarDays size={16} />
            {formatDateTime(now)}
          </span>
        </div>
      </div>
    </header>
  );
}
