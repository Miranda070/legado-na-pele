import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Reveal from "../components/Reveal.jsx";
import Gallery from "../components/Gallery.jsx";
import { ArrowIcon, InstagramIcon, PinIcon } from "../components/Icons.jsx";
import { portfolio } from "../services/api.js";
import { STUDIO, STYLES, PROCESS } from "../config.js";

export default function Home() {
  const [items, setItems] = useState([]);

  useEffect(() => {
    portfolio.list().then((all) => setItems(all.slice(0, 6))).catch(() => {});
  }, []);

  return (
    <>
      {/* HERO */}
      <section className="hero">
        <div className="container hero__grid">
          <div className="hero__copy">
            <p className="eyebrow">
              <PinIcon width={16} height={16} /> {STUDIO.city}
            </p>
            <h1>
              Seu <span className="blackletter accent">legado</span>
              <br />
              na pele.
            </h1>
            <p className="hero__lead">
              Estúdio especializado em <strong>lettering</strong>, <strong>realismo</strong> e{" "}
              <strong>boldline</strong>. Cada tatuagem é desenhada sob medida, com técnica,
              biossegurança e atenção a cada detalhe.
            </p>
            <div className="hero__actions">
              <Link to="/orcamento" className="btn btn--primary btn--lg">
                Pedir orçamento <ArrowIcon width={18} height={18} />
              </Link>
              <Link to="/portfolio" className="btn btn--ghost btn--lg">
                Ver portfólio
              </Link>
            </div>
            <ul className="hero__stats">
              <li><b>3</b><span>estilos de assinatura</span></li>
              <li><b>100%</b><span>projetos exclusivos</span></li>
              <li><b>DM</b><span>ou WhatsApp</span></li>
            </ul>
          </div>

          <div className="hero__art" aria-hidden="true">
            <div className="hero__glow" />
            <img src="/logo.png" alt="" className="hero__logo" />
          </div>
        </div>
        <div className="hero__fade" />
      </section>

      {/* ESTILOS */}
      <section className="section">
        <div className="container">
          <Reveal className="section__head">
            <p className="eyebrow">Especialidades</p>
            <h2>
              Três traços, <span className="blackletter accent">uma assinatura</span>
            </h2>
          </Reveal>

          <div className="styles">
            {STYLES.map((s, i) => (
              <Reveal key={s.id} delay={i * 80} className="style-card">
                <span className="style-card__n">0{i + 1}</span>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
                <Link to={`/portfolio?cat=${s.id}`} className="link-arrow">
                  Ver trabalhos <ArrowIcon width={16} height={16} />
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* PORTFÓLIO PREVIEW */}
      <section className="section section--alt">
        <div className="container">
          <Reveal className="section__head section__head--row">
            <div>
              <p className="eyebrow">Portfólio</p>
              <h2>Trabalhos recentes</h2>
            </div>
            <Link to="/portfolio" className="link-arrow">
              Ver tudo <ArrowIcon width={16} height={16} />
            </Link>
          </Reveal>
          {items.length > 0 && <Gallery items={items} />}
        </div>
      </section>

      {/* SOBRE */}
      <section className="section">
        <div className="container about">
          <Reveal className="about__art">
            <img src="/logo.png" alt="Logo Legado na Pele" />
          </Reveal>
          <Reveal className="about__copy" delay={100}>
            <p className="eyebrow">O estúdio</p>
            <h2>
              Mais que uma tatuagem, <span className="blackletter accent">uma marca de história</span>
            </h2>
            <p>
              A <strong>Legado na Pele</strong> nasceu da ideia de que a pele é onde a nossa história
              fica registrada. Aqui cada projeto começa numa conversa: entender o que a tatuagem
              significa para você, e só depois desenhar.
            </p>
            <p>
              Trabalho com lettering, realismo e boldline, sempre com material descartável, ambiente
              higienizado e orientação completa de cicatrização.
            </p>
            <a href={STUDIO.artistInstagramUrl} target="_blank" rel="noreferrer" className="link-arrow">
              <InstagramIcon width={16} height={16} /> Conheça o Vitor no Instagram
            </a>
          </Reveal>
        </div>
      </section>

      {/* PROCESSO */}
      <section className="section section--alt">
        <div className="container">
          <Reveal className="section__head">
            <p className="eyebrow">Como funciona</p>
            <h2>Do orçamento à sessão</h2>
          </Reveal>
          <ol className="process">
            {PROCESS.map((p, i) => (
              <Reveal as="li" key={p.n} delay={i * 80} className="process__step">
                <span className="process__n">{p.n}</span>
                <h3>{p.title}</h3>
                <p>{p.text}</p>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* CTA */}
      <section className="section">
        <div className="container">
          <Reveal className="cta">
            <h2>
              Pronto para deixar o seu <span className="blackletter accent">legado</span>?
            </h2>
            <p>Conte sua ideia. O orçamento é respondido direto no seu WhatsApp.</p>
            <Link to="/orcamento" className="btn btn--primary btn--lg">
              Pedir orçamento <ArrowIcon width={18} height={18} />
            </Link>
          </Reveal>
        </div>
      </section>
    </>
  );
}
