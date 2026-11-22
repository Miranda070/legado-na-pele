# Legado na Pele — Frontend

Site do estúdio de tatuagem **Legado na Pele** (Serra Talhada - PE). React + Vite + React Router.

## Rodar

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # gera a pasta dist/
```

## Antes de publicar

1. Em `src/config.js`, troque `whatsapp` pelo número real (só dígitos, com 55 + DDD).
2. Confira os links de Instagram e a cidade no mesmo arquivo.
3. Troque a senha do admin de teste (`VITE_ADMIN_PASSWORD` no `.env`) ou conecte o backend.

## Páginas

| Rota            | O que é                                                    |
| --------------- | ---------------------------------------------------------- |
| `/`             | Home: hero, especialidades, trabalhos recentes, processo   |
| `/portfolio`    | Galeria com filtro por estilo e lightbox                   |
| `/orcamento`    | Formulário de orçamento (nome, WhatsApp, ideia, referências) |
| `/admin/login`  | Login do tatuador                                          |
| `/admin`        | Painel: **Orçamentos** (responder via WhatsApp) e **Portfólio** (upload/remoção) |

## Modo de teste x backend

`src/services/api.js` é a única camada que fala com dados.

- **Sem `VITE_API_URL`** → modo mock: tudo é salvo no `localStorage`. Senha do admin: `legado123`.
- **Com `VITE_API_URL`** → usa fetch no backend. Contrato esperado (também descrito no topo do arquivo):

```
POST   /auth/login      { password }            -> { token }
GET    /portfolio       ?category=              -> [{ id, title, category, imageUrl, createdAt }]
POST   /portfolio       multipart: image, title, category        (admin)
DELETE /portfolio/:id                                            (admin)
POST   /quotes          multipart: name, whatsapp, style, bodyPart, size, description, references[]
GET    /quotes                                                   (admin)
PATCH  /quotes/:id      { status: "novo" | "respondido" | "fechado" }   (admin)
DELETE /quotes/:id                                               (admin)
```

Rotas de admin recebem `Authorization: Bearer <token>`.

## Notas

- As fotos do portfólio inicial são **placeholders de exemplo** (marcados no painel). Apague-as depois de subir os trabalhos reais.
- O botão "Responder no WhatsApp" abre `wa.me/<número do cliente>` com uma mensagem pronta e marca o pedido como "respondido".
- O formulário tem campo honeypot anti-robô; no backend, adicione também rate limit e validação.
