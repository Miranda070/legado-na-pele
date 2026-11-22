import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <section className="page center">
      <div className="container">
        <p className="eyebrow">Erro 404</p>
        <h1>
          Essa página <span className="blackletter accent">não existe</span>
        </h1>
        <p className="page__lead">O endereço pode ter mudado ou nunca ter existido.</p>
        <Link to="/" className="btn btn--primary">Voltar ao início</Link>
      </div>
    </section>
  );
}
