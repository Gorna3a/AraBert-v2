import { NavLink } from "react-router-dom";
import { LayoutDashboard, FlaskConical, Brain, Info, Languages, Sparkles } from "lucide-react";

const links = [
  { to: "/", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/playground", label: "Playground", icon: FlaskConical },
  { to: "/models", label: "Models", icon: Brain },
  { to: "/about", label: "About", icon: Info },
];

export default function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-icon"><Brain size={23} /></div>
        <div><h2>AraBERT</h2><span>NLP Playground</span></div>
      </div>
      <div className="sidebar-section">
        <span className="section-label">WORKSPACE</span>
        <nav className="nav-links">
          {links.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
              <Icon size={19} /><span>{label}</span>
              {label === "Playground" && <Sparkles size={14} className="nav-sparkle" />}
            </NavLink>
          ))}
        </nav>
      </div>
      <div className="sidebar-bottom">
        <div className="sidebar-tip">
          <div className="tip-icon"><Languages size={19} /></div>
          <strong>Arabic AI</strong>
          <p>Explore the power of Arabic language models.</p>
        </div>
        <div className="sidebar-footer"><span>Built for Arabic NLP</span><span>v0.3.0</span></div>
      </div>
    </aside>
  );
}
