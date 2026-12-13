/**
 * Camada de dados do site.
 *
 * Dois modos:
 *
 * - SITE PUBLICADO (npm run build, Cloudflare Pages): fala com a API em "/api"
 *   (a pasta functions/, no mesmo endereço do site). Não precisa configurar nada.
 *
 * - DESENVOLVIMENTO LOCAL (npm run dev): MODO MOCK, tudo salvo no localStorage
 *   do navegador, para testar o visual e o painel sem backend.
 *   Para forçar outra API no dev, crie .env com VITE_API_URL=https://seu-site.pages.dev/api
 *
 * Contrato esperado do backend:
 *   POST   /auth/login            { password }                  -> { token }
 *   GET    /portfolio             ?category=                    -> [PortfolioItem]
 *   POST   /portfolio             multipart: image, title, category (admin)
 *   DELETE /portfolio/:id                                       (admin)
 *   POST   /quotes                multipart: campos + references[] (público)
 *   GET    /quotes                                              (admin) -> [Quote]
 *   PATCH  /quotes/:id            { status }                    (admin)
 *   DELETE /quotes/:id                                          (admin)
 *
 * PortfolioItem: { id, title, category, imageUrl, createdAt }
 * Quote: { id, name, whatsapp, style, bodyPart, size, description,
 *          references: [url], status: "novo"|"respondido"|"fechado", createdAt }
 */

// Em produção o padrão é "/api": esquecer a variável nunca joga o site no modo de teste.
const API_URL = import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? "/api" : "");
export const USE_MOCK = !API_URL;

const LS = {
  portfolio: "lnp:portfolio",
  quotes: "lnp:quotes",
  token: "lnp:token",
};

const read = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

const write = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    throw new Error(
      "Armazenamento do navegador cheio. No modo de teste, remova algumas imagens. Com o backend isso não acontece."
    );
  }
};

const uid = () =>
  (crypto.randomUUID && crypto.randomUUID()) ||
  `${Date.now()}-${Math.random().toString(16).slice(2)}`;

/* ------------------------------------------------------------------ */
/* Imagens                                                             */
/* ------------------------------------------------------------------ */

/** Reduz e comprime a imagem para caber no localStorage (modo mock). */
async function fileToDataUrl(file, maxSize = 1100, quality = 0.82) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", quality);
}

/**
 * Modo real: reduz a foto no navegador e a reenvia como JPEG.
 * Isso diminui o upload e remove os metadados da foto (inclusive a localização GPS).
 */
async function prepareImage(file, maxSize = 1600, quality = 0.85) {
  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("Não foi possível ler uma das imagens. Tente outro arquivo (JPG ou PNG).");
  }
  const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff"; // PNG com transparência não vira preto no JPEG
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close?.();

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
  if (!blob) throw new Error("Não foi possível processar uma das imagens.");
  return new File([blob], "foto.jpg", { type: "image/jpeg" });
}

/** Imagem de exemplo (SVG) para o portfólio não aparecer vazio antes do upload real. */
function placeholder(label, hue) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 750">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="hsl(${hue},12%,16%)"/>
        <stop offset="1" stop-color="hsl(${hue},8%,6%)"/>
      </linearGradient>
    </defs>
    <rect width="600" height="750" fill="url(#g)"/>
    <g fill="none" stroke="hsl(${hue},10%,38%)" stroke-width="3" opacity=".55">
      <circle cx="300" cy="320" r="120"/>
      <path d="M180 320 Q300 160 420 320 Q300 480 180 320Z"/>
    </g>
    <text x="300" y="560" text-anchor="middle" font-family="Georgia,serif" font-size="34" fill="hsl(${hue},14%,70%)" letter-spacing="6">${label.toUpperCase()}</text>
    <text x="300" y="606" text-anchor="middle" font-family="Arial,sans-serif" font-size="18" fill="hsl(${hue},8%,45%)" letter-spacing="4">FOTO DE EXEMPLO</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function seedPortfolio() {
  const seed = [
    ["Lettering gótico", "lettering", 20],
    ["Retrato realista", "realismo", 200],
    ["Cristo em realismo", "realismo", 210],
    ["Boldline fechamento", "boldline", 0],
    ["Lettering cursivo", "lettering", 30],
    ["Fechamento de perna", "realismo", 190],
    ["Boldline clássico", "boldline", 10],
    ["Cicatrizada braço", "cicatrizadas", 40],
    ["Cicatrizada costas", "cicatrizadas", 50],
  ].map(([title, category, hue], i) => ({
    id: `seed-${i}`,
    title,
    category,
    imageUrl: placeholder(title, hue),
    isExample: true,
    createdAt: new Date(Date.now() - i * 86400000).toISOString(),
  }));
  write(LS.portfolio, seed);
  return seed;
}

/* ------------------------------------------------------------------ */
/* HTTP helper                                                         */
/* ------------------------------------------------------------------ */

const getToken = () => localStorage.getItem(LS.token);

async function http(path, { method = "GET", body, auth = false, isForm = false } = {}) {
  const headers = {};
  if (auth) headers.Authorization = `Bearer ${getToken()}`;
  if (body && !isForm) headers["Content-Type"] = "application/json";

  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
  });

  if (res.status === 401 && auth) {
    localStorage.removeItem(LS.token);
    throw new Error("Sessão expirada. Entre novamente.");
  }
  if (!res.ok) {
    let msg = "Algo deu errado. Tente novamente.";
    try {
      msg = (await res.json()).message || msg;
    } catch {
      /* resposta sem JSON */
    }
    throw new Error(msg);
  }
  return res.status === 204 ? null : res.json();
}

/* ------------------------------------------------------------------ */
/* Auth                                                                */
/* ------------------------------------------------------------------ */

export const auth = {
  isLoggedIn: () => Boolean(getToken()),

  async login(password) {
    if (USE_MOCK) {
      const expected = import.meta.env.VITE_ADMIN_PASSWORD || "legado123";
      await new Promise((r) => setTimeout(r, 400));
      if (password !== expected) throw new Error("Senha incorreta.");
      localStorage.setItem(LS.token, "mock-token");
      return;
    }
    const { token } = await http("/auth/login", { method: "POST", body: { password } });
    localStorage.setItem(LS.token, token);
  },

  logout: () => localStorage.removeItem(LS.token),
};

/* ------------------------------------------------------------------ */
/* Portfólio                                                           */
/* ------------------------------------------------------------------ */

export const portfolio = {
  async list(category) {
    if (USE_MOCK) {
      const items = read(LS.portfolio, null) ?? seedPortfolio();
      const sorted = [...items].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      return category && category !== "todas"
        ? sorted.filter((i) => i.category === category)
        : sorted;
    }
    const q = category && category !== "todas" ? `?category=${category}` : "";
    return http(`/portfolio${q}`);
  },

  async create({ file, title, category }) {
    if (USE_MOCK) {
      const items = read(LS.portfolio, null) ?? seedPortfolio();
      const item = {
        id: uid(),
        title: title || "Tatuagem",
        category,
        imageUrl: await fileToDataUrl(file),
        createdAt: new Date().toISOString(),
      };
      write(LS.portfolio, [item, ...items]);
      return item;
    }
    const form = new FormData();
    form.append("image", await prepareImage(file, 1600));
    form.append("title", title || "");
    form.append("category", category);
    return http("/portfolio", { method: "POST", body: form, isForm: true, auth: true });
  },

  async remove(id) {
    if (USE_MOCK) {
      write(LS.portfolio, read(LS.portfolio, []).filter((i) => i.id !== id));
      return;
    }
    return http(`/portfolio/${id}`, { method: "DELETE", auth: true });
  },
};

/* ------------------------------------------------------------------ */
/* Orçamentos                                                          */
/* ------------------------------------------------------------------ */

export const quotes = {
  /** Público: enviado pelo formulário do site. */
  async create({ name, whatsapp, style, bodyPart, size, description, files = [] }) {
    if (USE_MOCK) {
      const references = await Promise.all(files.map((f) => fileToDataUrl(f, 700, 0.7)));
      const quote = {
        id: uid(),
        name,
        whatsapp,
        style,
        bodyPart,
        size,
        description,
        references,
        status: "novo",
        createdAt: new Date().toISOString(),
      };
      write(LS.quotes, [quote, ...read(LS.quotes, [])]);
      await new Promise((r) => setTimeout(r, 500));
      return quote;
    }
    const form = new FormData();
    Object.entries({ name, whatsapp, style, bodyPart, size, description }).forEach(([k, v]) =>
      form.append(k, v)
    );
    for (const f of files) form.append("references", await prepareImage(f, 1400));
    return http("/quotes", { method: "POST", body: form, isForm: true });
  },

  /** Admin. */
  async list() {
    if (USE_MOCK) return read(LS.quotes, []);
    return http("/quotes", { auth: true });
  },

  async setStatus(id, status) {
    if (USE_MOCK) {
      write(
        LS.quotes,
        read(LS.quotes, []).map((q) => (q.id === id ? { ...q, status } : q))
      );
      return;
    }
    return http(`/quotes/${id}`, { method: "PATCH", body: { status }, auth: true });
  },

  async remove(id) {
    if (USE_MOCK) {
      write(LS.quotes, read(LS.quotes, []).filter((q) => q.id !== id));
      return;
    }
    return http(`/quotes/${id}`, { method: "DELETE", auth: true });
  },
};
