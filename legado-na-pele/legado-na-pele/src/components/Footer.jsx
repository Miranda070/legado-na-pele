import { Link } from "react-router-dom";
import { InstagramIcon, WhatsAppIcon, PinIcon } from "./Icons.jsx";
import { STUDIO, waLink } from "../config.js";

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer__grid">
        <div>
          <img src="/logo.png" alt={STUDIO.name} width="96" className="footer__logo" />
          <p className="footer__tag">{STUDIO.tagline}</p>
        </div>

        <div>
          <h4>Navegar</h4>
          <ul>
            <li><Link to="/">Início</Link></li>
            <li><Link to="/portfolio">Portfólio</Link></li>
            <li><Link to="/orcamento">Pedir orçamento</Link></li>
          </ul>
        </div>

        <div>
          <h4>Contato</h4>
          <ul>
            <li>
              <a href={STUDIO.instagramUrl} target="_blank" rel="noreferrer">
                <InstagramIcon width={16} height={16} /> @{STUDIO.instagramUser}
              </a>
            </li>
            <li>
              <a href={waLink()} target="_blank" rel="noreferrer">
                <WhatsAppIcon width={16} height={16} /> WhatsApp
              </a>
            </li>
            <li>
              <span>
                <PinIcon width={16} height={16} /> {STUDIO.city}
              </span>
            </li>
          </ul>
        </div>
      </div>

      <div className="container footer__bottom">
        <span>© {new Date().getFullYear()} {STUDIO.name}. Todos os direitos reservados.</span>
        <Link to="/admin" className="footer__admin">Área do tatuador</Link>
      </div>
    </footer>
  );
}
