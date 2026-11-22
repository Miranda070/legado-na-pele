import { useEffect, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import Gallery from "../components/Gallery.jsx";
import { portfolio } from "../services/api.js";
import { CATEGORIES } from "../config.js";

export default function Portfolio() {
  const [params, setParams] = useSearchParams();
  const category = CATEGORIES.some((c) => c.id === params.get("cat")) ? params.get("cat") : "todas";

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setLoading(true);
    setError("");
    portfolio
      .list(category)
      .then(setItems)
      .catch(() => setError("Não foi possível carregar o portfólio agora."))
      .finally(() => setLoading(false));
  }, [category]);

  const select = (id) => {
    if (id === "todas") setParams({});
    else setParams({ cat: id });
  };

  return (
    <section className="page">
      <div className="container">
        <header className="page__head">
          <p className="eyebrow">Portfólio</p>
          <h1>
            Trabalhos <span className="blackletter accent">na pele</span>
          </h1>
          <p className="page__lead">
            Uma seleção dos projetos feitos no estúdio. Clique em qualquer foto para ampliar.
          </p>
        </header>

        <div className="filters" role="tablist" aria-label="Filtrar por estilo">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              role="tab"
              aria-selected={category === c.id}
              className={`chip ${category === c.id ? "is-active" : ""}`}
              onClick={() => select(c.id)}
            >
              {c.label}
            </button>
          ))}
        </div>

        {loading && <p className="muted center">Carregando…</p>}
        {error && <p className="alert alert--error">{error}</p>}
        {!loading && !error && items.length === 0 && (
          <p className="muted center">Ainda não há trabalhos nesta categoria.</p>
        )}
        {!loading && items.length > 0 && <Gallery items={items} />}

        <div className="cta cta--inline">
          <h3>Gostou do que viu?</h3>
          <Link to="/orcamento" className="btn btn--primary">Pedir orçamento</Link>
        </div>
      </div>
    </section>
  );
}
