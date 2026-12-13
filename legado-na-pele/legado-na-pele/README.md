# Legado na Pele — site (Cloudflare Pages)

React + Vite no front, e a API em `functions/` (Pages Functions) com banco D1 e fotos no R2.
Tudo roda no mesmo endereço do site, então não há CORS nem URL de API para configurar.

## Estrutura

- `src/` — o site (React)
- `functions/api/` — rotas da API (`/api/auth/login`, `/api/portfolio`, `/api/quotes`, `/api/files/...`, `/api/health`)
- `functions/_lib/` — código de apoio das rotas
- `migrations/0001_init.sql` — tabelas do banco D1

## Desenvolvimento local

```bash
npm install
npm run dev     # modo de teste: dados só no navegador, senha do admin: legado123
```

A API real (functions/) só roda no Cloudflare. Teste-a no endereço `.pages.dev` depois do deploy.

## Configuração no painel da Cloudflare (resumo)

| Onde                              | O quê                                                        |
| --------------------------------- | ------------------------------------------------------------ |
| Build                             | Root `site`, comando `npm run build`, saída `dist`           |
| Settings > Bindings               | D1 com nome `DB`, R2 com nome `BUCKET`                       |
| Settings > Variables and Secrets  | `ADMIN_PASSWORD` e `JWT_SECRET` (32+ caracteres), com Encrypt |

Depois de mudar bindings ou secrets, faça um novo deploy. Teste em `/api/health`.

## Antes de divulgar

- Troque o número de WhatsApp em `src/config.js`.
- Não crie o arquivo `404.html` na raiz do site: ele desliga o redirecionamento automático das páginas internas.
