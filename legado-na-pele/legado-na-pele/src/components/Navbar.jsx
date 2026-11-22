import { useEffect, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { MenuIcon, CloseIcon } from "./Icons.jsx";
import { STUDIO } from "../config.js";

const links = [
  { to: "/", label: "Início", end: true },
  { to: "/portfolio", label: "Portfólio" },
  { to: "/orcamento", label: "Orçamento" },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => (document.body.style.overflow = "");
  }, [open]);

  return (
    <header className={`nav ${scrolled ? "nav--solid" : ""}`}>
      <div className="container nav__inner">
        <Link to="/" className="nav__brand" onClick={() => setOpen(false)}>
          <img src="/logo.png" alt="" width="40" height="46" />
          <span className="blackletter">{STUDIO.name}</span>
        </Link>

        <nav className={`nav__links ${open ? "is-open" : ""}`} aria-label="Principal">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              className={({ isActive }) => `nav__link ${isActive ? "is-active" : ""}`}
              onClick={() => setOpen(false)}
            >
              {l.label}
            </NavLink>
          ))}
          <Link to="/orcamento" className="btn btn--primary nav__cta" onClick={() => setOpen(false)}>
            Pedir orçamento
          </Link>
        </nav>

        <button
          className="nav__toggle"
          aria-label={open ? "Fechar menu" : "Abrir menu"}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <CloseIcon /> : <MenuIcon />}
        </button>
      </div>
    </header>
  );
}
