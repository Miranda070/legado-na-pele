import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { quotes } from "../services/api.js";
import { UploadIcon, CloseIcon, WhatsAppIcon } from "../components/Icons.jsx";
import { BODY_PARTS, SIZES, STYLES } from "../config.js";

const MAX_FILES = 3;
const MAX_MB = 8;

const maskPhone = (value) => {
  const d = value.replace(/\D/g, "").slice(0, 11);
  if (d.length <= 2) return d ? `(${d}` : "";
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
};

const initial = {
  name: "",
  whatsapp: "",
  style: "",
  bodyPart: "",
  size: "",
  description: "",
  website: "", // honeypot: pessoas não veem, robôs preenchem
};

export default function Quote() {
  const [params] = useSearchParams();
  const [form, setForm] = useState(initial);
  const [files, setFiles] = useState([]);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState("idle"); // idle | sending | done
  const [serverError, setServerError] = useState("");

  // /orcamento?estilo=realismo pré-seleciona o estilo
  useEffect(() => {
    const s = params.get("estilo");
    const match = STYLES.find((x) => x.id === s);
    if (match && match.id !== "cicatrizadas") setForm((f) => ({ ...f, style: match.title }));
  }, [params]);

  const previews = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => () => previews.forEach(URL.revokeObjectURL), [previews]);

  const set = (key) => (e) => {
    const value = key === "whatsapp" ? maskPhone(e.target.value) : e.target.value;
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((er) => ({ ...er, [key]: undefined }));
  };

  const onFiles = (e) => {
    const picked = Array.from(e.target.files || []).filter((f) => f.type.startsWith("image/"));
    const valid = picked.filter((f) => f.size <= MAX_MB * 1024 * 1024);
    if (valid.length < picked.length) {
      setErrors((er) => ({ ...er, files: `Cada imagem pode ter até ${MAX_MB} MB.` }));
    } else {
      setErrors((er) => ({ ...er, files: undefined }));
    }
    setFiles((prev) => [...prev, ...valid].slice(0, MAX_FILES));
    e.target.value = "";
  };

  const validate = () => {
    const er = {};
    if (form.name.trim().length < 2) er.name = "Informe seu nome.";
    const digits = form.whatsapp.replace(/\D/g, "");
    if (digits.length < 10) er.whatsapp = "Informe um WhatsApp válido com DDD.";
    if (!form.style) er.style = "Escolha um estilo.";
    if (!form.bodyPart) er.bodyPart = "Escolha o local do corpo.";
    if (!form.size) er.size = "Escolha um tamanho aproximado.";
    if (form.description.trim().length < 10) er.description = "Conte um pouco mais sobre a ideia.";
    return er;
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (form.website) return; // robô
    const er = validate();
    setErrors(er);
    if (Object.keys(er).length) {
      document.querySelector("[aria-invalid='true']")?.focus();
      return;
    }
    setStatus("sending");
    setServerError("");
    try {
      await quotes.create({ ...form, name: form.name.trim(), description: form.description.trim(), files });
      setStatus("done");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setServerError(err.message || "Não foi possível enviar agora.");
      setStatus("idle");
    }
  };

  if (status === "done") {
    return (
      <section className="page">
        <div className="container container--narrow center">
          <div className="success">
            <span className="success__icon"><WhatsAppIcon width={34} height={34} /></span>
            <h1>
              Pedido <span className="blackletter accent">enviado!</span>
            </h1>
            <p className="page__lead">
              Recebi sua ideia, {form.name.split(" ")[0]}. O orçamento será respondido pelo WhatsApp{" "}
              <strong>{form.whatsapp}</strong> assim que possível. Fique de olho nas mensagens.
            </p>
            <div className="hero__actions" style={{ justifyContent: "center" }}>
              <Link to="/portfolio" className="btn btn--primary">Ver portfólio</Link>
              <Link to="/" className="btn btn--ghost">Voltar ao início</Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const field = (key) => ({
    id: key,
    value: form[key],
    onChange: set(key),
    "aria-invalid": errors[key] ? "true" : undefined,
    "aria-describedby": errors[key] ? `${key}-err` : undefined,
  });

  const Err = ({ k }) =>
    errors[k] ? (
      <span className="field__error" id={`${k}-err`} role="alert">
        {errors[k]}
      </span>
    ) : null;

  return (
    <section className="page">
      <div className="container container--narrow">
        <header className="page__head">
          <p className="eyebrow">Orçamento</p>
          <h1>
            Conte sua <span className="blackletter accent">ideia</span>
          </h1>
          <p className="page__lead">
            Preencha os dados abaixo. A resposta com valor e disponibilidade chega no seu WhatsApp.
          </p>
        </header>

        <form className="form" onSubmit={onSubmit} noValidate>
          <div className="form__row">
            <div className="field">
              <label htmlFor="name">Seu nome</label>
              <input type="text" autoComplete="name" placeholder="Como posso te chamar?" {...field("name")} />
              <Err k="name" />
            </div>
            <div className="field">
              <label htmlFor="whatsapp">Seu WhatsApp</label>
              <input
                type="tel"
                inputMode="tel"
                autoComplete="tel-national"
                placeholder="(87) 99999-9999"
                {...field("whatsapp")}
              />
              <Err k="whatsapp" />
            </div>
          </div>

          <div className="form__row">
            <div className="field">
              <label htmlFor="style">Estilo</label>
              <select {...field("style")}>
                <option value="">Selecione</option>
                <option>Lettering</option>
                <option>Realismo</option>
                <option>Boldline</option>
                <option>Não sei / outro</option>
              </select>
              <Err k="style" />
            </div>
            <div className="field">
              <label htmlFor="bodyPart">Local do corpo</label>
              <select {...field("bodyPart")}>
                <option value="">Selecione</option>
                {BODY_PARTS.map((b) => (
                  <option key={b}>{b}</option>
                ))}
              </select>
              <Err k="bodyPart" />
            </div>
          </div>

          <div className="field">
            <label htmlFor="size">Tamanho aproximado</label>
            <select {...field("size")}>
              <option value="">Selecione</option>
              {SIZES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
            <Err k="size" />
          </div>

          <div className="field">
            <label htmlFor="description">Descreva a tatuagem</label>
            <textarea
              rows={5}
              placeholder="O que você quer tatuar? Tem frase, nome, significado, referência de cor ou sombra?"
              {...field("description")}
            />
            <Err k="description" />
          </div>

          <div className="field">
            <label>
              Imagens de referência <span className="muted">(opcional, até {MAX_FILES})</span>
            </label>
            <label className={`dropzone ${files.length >= MAX_FILES ? "is-disabled" : ""}`}>
              <UploadIcon width={24} height={24} />
              <span>Toque para escolher fotos</span>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={onFiles}
                disabled={files.length >= MAX_FILES}
                hidden
              />
            </label>
            {errors.files && <span className="field__error">{errors.files}</span>}
            {files.length > 0 && (
              <ul className="thumbs">
                {files.map((f, i) => (
                  <li key={f.name + i}>
                    <img src={previews[i]} alt={`Referência ${i + 1}`} />
                    <button
                      type="button"
                      aria-label={`Remover referência ${i + 1}`}
                      onClick={() => setFiles((fs) => fs.filter((_, j) => j !== i))}
                    >
                      <CloseIcon width={14} height={14} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* honeypot */}
          <input
            type="text"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            className="hp"
            value={form.website}
            onChange={set("website")}
            name="website"
          />

          {serverError && <p className="alert alert--error">{serverError}</p>}

          <button className="btn btn--primary btn--lg btn--block" disabled={status === "sending"}>
            {status === "sending" ? "Enviando…" : "Enviar pedido de orçamento"}
          </button>
          <p className="form__note">
            Seus dados são usados apenas para responder ao orçamento.
          </p>
        </form>
      </div>
    </section>
  );
}
