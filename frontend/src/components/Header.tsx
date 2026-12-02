import { useLocation } from "react-router-dom";
import { Bell, Search } from "lucide-react";

const titles: Record<string, string> = {
  "/": "Overview", "/playground": "NLP Playground",
  "/models": "Model Explorer", "/about": "About the Project",
};

export default function Header() {
  const location = useLocation();
  const title = titles[location.pathname] ?? "AraBERT";
  return (
    <header className="topbar">
      <div className="breadcrumb"><span>AraBERT</span><span className="breadcrumb-divider">/</span><strong>{title}</strong></div>
      <div className="topbar-actions">
        <button className="icon-button" aria-label="Search"><Search size={19} /></button>
        <button className="icon-button" aria-label="Notifications"><Bell size={19} /></button>
        <div className="avatar">A</div>
      </div>
    </header>
  );
}
