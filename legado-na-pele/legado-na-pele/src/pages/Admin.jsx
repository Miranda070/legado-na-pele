import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { auth, portfolio, quotes, USE_MOCK } from "../services/api.js";
import { CATEGORIES, STUDIO, waLink } from "../config.js";
import { TrashIcon, UploadIcon, WhatsAppIcon } from "../components/Icons.jsx";

const STATUS = {
  novo: "Novo",
  respondido: "Respondido",
  fechado: "Fechado",
};

const fmtDate = (iso) =>
  new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });

/**
 * Garante o DDI 55 (Brasil) para o link do WhatsApp.
 * O cliente digita só DDD + número; o wa.me exige o número completo, com código do país.
 */
const toWaNumber = (raw) => {
  const d = String(raw).replace(/\D/g, "");
  return d.startsWith("55") && d.length >= 12 ? d : `55${d}`;
};

/* ------------------------------------------------------------------ */
/* Orçamentos                                                          */
/* ------------------------------------------------------------------ */

/** Aba de pedidos de orçamento: lista, filtra por status, responde no WhatsApp e exclui. */
function QuotesTab({ onCountChange }) {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("todos");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const data = await quotes.list();
      setList(data);
      onCountChange(data.filter((q) => q.status === "novo").length);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [onCountChange]);

  useEffect(() => {
    load();
  }, [load]);

  const visible = useMemo(
    () => (filter === "todos" ? list : list.filter((q) => q.status === filter)),
    [list, filter]
  );

  const changeStatus = async (id, status) => {
    await quotes.setStatus(id, status);
    load();
  };

  const remove = async (id) => {
    if (!window.confirm("Excluir este pedido de orçamento? Essa ação não pode ser desfeita.")) return;
    await quotes.remove(id);
    load();
  };

  // Abre o WhatsApp do cliente com uma mensagem já escrita (link wa.me) e, se o pedido ainda é
  // "novo", marca como "respondido". Não há envio automático: quem responde é o tatuador.
  const reply = (q) => {
    const first = q.name.split(" ")[0];
    const msg =
      `Oi, ${first}! Aqui é do estúdio ${STUDIO.name}. ` +
      `Recebi seu pedido de orçamento (${q.style}, ${q.bodyPart}, ${q.size}). ` +
      `Vamos conversar sobre a sua tatuagem?`;
    window.open(waLink(toWaNumber(q.whatsapp), msg), "_blank", "noopener");
    if (q.status === "novo") changeStatus(q.id, "respondido");
  };

  if (loading) return <p className="muted">Carregando…</p>;

  return (
    <>
      <div className="filters">
        {["todos", "novo", "respondido", "fechado"].map((f) => (
          <button
            key={f}
            className={`chip ${filter === f ? "is-active" : ""}`}
            onClick={() => setFilter(f)}
          >
            {f === "todos" ? "Todos" : STATUS[f]}
            <span className="chip__n">
              {f === "todos" ? list.length : list.filter((q) => q.status === f).length}
            </span>
          </button>
        ))}
      </div>

      {error && <p className="alert alert--error">{error}</p>}
      {!error && visible.length === 0 && (
        <p className="muted center">Nenhum pedido por aqui ainda.</p>
      )}

      <ul className="quotes">
        {visible.map((q) => (
          <li key={q.id} className={`quote ${q.status === "novo" ? "is-new" : ""}`}>
            <div className="quote__top">
              <div>
                <h3>{q.name}</h3>
                <p className="muted small">{fmtDate(q.createdAt)} · {q.whatsapp}</p>
              </div>
              <span className={`badge badge--${q.status}`}>{STATUS[q.status]}</span>
            </div>

            <dl className="quote__meta">
              <div><dt>Estilo</dt><dd>{q.style}</dd></div>
              <div><dt>Local</dt><dd>{q.bodyPart}</dd></div>
              <div><dt>Tamanho</dt><dd>{q.size}</dd></div>
            </dl>

            <p className="quote__desc">{q.description}</p>

            {q.references?.length > 0 && (
              <ul className="thumbs thumbs--lg">
                {q.references.map((src, i) => (
                  <li key={i}>
                    <a href={src} target="_blank" rel="noreferrer">
                      <img src={src} alt={`Referência ${i + 1} de ${q.name}`} />
                    </a>
                  </li>
                ))}
              </ul>
            )}

            <div className="quote__actions">
              <button className="btn btn--wa" onClick={() => reply(q)}>
                <WhatsAppIcon width={18} height={18} /> Responder no WhatsApp
              </button>
              <select
                value={q.status}
                onChange={(e) => changeStatus(q.id, e.target.value)}
                aria-label="Alterar status"
                className="select-sm"
              >
                {Object.entries(STATUS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
              <button className="icon-btn icon-btn--danger" onClick={() => remove(q.id)} aria-label="Excluir pedido">
                <TrashIcon width={18} height={18} />
              </button>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Portfólio                                                           */
/* ------------------------------------------------------------------ */

function PortfolioTab() {
  const [items, setItems] = useState([]);
  const [files, setFiles] = useState([]);
  const [category, setCategory] = useState("lettering");
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);

  const load = useCallback(() => portfolio.list().then(setItems), []);
  useEffect(() => {
    load();
  }, [load]);

  const previews = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => () => previews.forEach(URL.revokeObjectURL), [previews]);

  const onPick = (e) => {
    const picked = Array.from(e.target.files || []).filter((f) => f.type.startsWith("image/"));
    setFiles((prev) => [...prev, ...picked]);
    e.target.value = "";
  };

  const upload = async (e) => {
    e.preventDefault();
    if (!files.length) return;
    setBusy(true);
    setMsg(null);
    try {
      for (const file of files) {
        await portfolio.create({ file, title, category });
      }
      setMsg({ type: "ok", text: `${files.length} imagem(ns) publicada(s) no portfólio.` });
      setFiles([]);
      setTitle("");
      await load();
    } catch (err) {
      setMsg({ type: "error", text: err.message });
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id) => {
    if (!window.confirm("Remover esta imagem do portfólio?")) return;
    await portfolio.remove(id);
    load();
  };

  return (
    <>
      <form className="uploader" onSubmit={upload}>
        <h3>Adicionar ao portfólio</h3>

        <label className="dropzone">
          <UploadIcon width={24} height={24} />
          <span>Escolher imagens (pode selecionar várias)</span>
          <input type="file" accept="image/*" multiple hidden onChange={onPick} />
        </label>

        {files.length > 0 && (
          <ul className="thumbs thumbs--lg">
            {files.map((f, i) => (
              <li key={f.name + i}>
                <img src={previews[i]} alt={f.name} />
                <button
                  type="button"
                  aria-label="Remover da seleção"
                  onClick={() => setFiles((fs) => fs.filter((_, j) => j !== i))}
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="form__row">
          <div className="field">
            <label htmlFor="cat">Categoria</label>
            <select id="cat" value={category} onChange={(e) => setCategory(e.target.value)}>
              {CATEGORIES.filter((c) => c.id !== "todas").map((c) => (
                <option key={c.id} value={c.id}>{c.label}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="title">Título (opcional)</label>
            <input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex.: Retrato no antebraço"
            />
          </div>
        </div>

        {msg && <p className={`alert alert--${msg.type === "ok" ? "ok" : "error"}`}>{msg.text}</p>}

        <button className="btn btn--primary" disabled={!files.length || busy}>
          {busy ? "Publicando…" : files.length ? `Publicar ${files.length} imagem(ns)` : "Publicar"}
        </button>
      </form>

      <h3 className="admin__sub">Imagens publicadas ({items.length})</h3>
      <ul className="admin-grid">
        {items.map((item) => (
          <li key={item.id}>
            <img src={item.imageUrl} alt={item.title} loading="lazy" />
            <div className="admin-grid__info">
              <span>
                <b>{item.title}</b>
                <small>{item.category}{item.isExample ? " · exemplo" : ""}</small>
              </span>
              <button className="icon-btn icon-btn--danger" onClick={() => remove(item.id)} aria-label={`Remover ${item.title}`}>
                <TrashIcon width={16} height={16} />
              </button>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Página                                                              */
/* ------------------------------------------------------------------ */

/**
 * Painel do tatuador: abas de Orçamentos e Portfólio.
 * A proteção real fica na API (cada rota de admin exige o token). Este redirecionamento só
 * evita mostrar uma tela vazia para quem não entrou.
 */
export default function Admin() {
  const navigate = useNavigate();
  const [tab, setTab] = useState("quotes");
  const [newCount, setNewCount] = useState(0);

  if (!auth.isLoggedIn()) return <Navigate to="/admin/login" replace />;

  const logout = () => {
    auth.logout();
    navigate("/admin/login", { replace: true });
  };

  return (
    <div className="admin">
      <header className="admin__bar">
        <div className="container admin__bar-inner">
          <Link to="/" className="nav__brand">
            <img src="/logo.png" alt="" width="36" height="42" />
            <span className="blackletter">Painel</span>
          </Link>
          <div className="admin__bar-actions">
            <Link to="/" className="link-arrow">Ver site</Link>
            <button className="btn btn--ghost btn--sm" onClick={logout}>Sair</button>
          </div>
        </div>
      </header>

      <div className="container admin__body">
        {USE_MOCK && (
          <p className="alert alert--info">
            Modo de teste: os dados ficam salvos só neste navegador. Quando o backend for conectado,
            tudo passa a ser salvo no servidor.
          </p>
        )}

        <div className="tabs" role="tablist">
          <button
            role="tab"
            aria-selected={tab === "quotes"}
            className={`tab ${tab === "quotes" ? "is-active" : ""}`}
            onClick={() => setTab("quotes")}
          >
            Orçamentos {newCount > 0 && <span className="tab__badge">{newCount}</span>}
          </button>
          <button
            role="tab"
            aria-selected={tab === "portfolio"}
            className={`tab ${tab === "portfolio" ? "is-active" : ""}`}
            onClick={() => setTab("portfolio")}
          >
            Portfólio
          </button>
        </div>

        {tab === "quotes" ? <QuotesTab onCountChange={setNewCount} /> : <PortfolioTab />}
      </div>
    </div>
  );
}
