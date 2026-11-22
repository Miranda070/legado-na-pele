import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { auth, USE_MOCK } from "../services/api.js";
import { STUDIO } from "../config.js";

export default function AdminLogin() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (auth.isLoggedIn()) return <Navigate to="/admin" replace />;

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      await auth.login(password);
      navigate("/admin", { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="login">
      <form className="login__card" onSubmit={onSubmit}>
        <img src="/logo.png" alt={STUDIO.name} width="110" />
        <h1 className="blackletter">Área do tatuador</h1>
        <div className="field">
          <label htmlFor="password">Senha</label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoFocus
          />
        </div>
        {error && <p className="alert alert--error">{error}</p>}
        <button className="btn btn--primary btn--block" disabled={loading || !password}>
          {loading ? "Entrando…" : "Entrar"}
        </button>
        <Link to="/" className="login__back">← Voltar ao site</Link>
        {USE_MOCK && (
          <p className="form__note">
            Modo de teste (sem backend): a senha padrão é <code>legado123</code>.
          </p>
        )}
      </form>
    </section>
  );
}
