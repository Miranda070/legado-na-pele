# Legado na Pele — código do site

Esta pasta contém o site (React + Vite) e a API (Cloudflare Pages Functions).
A apresentação completa do projeto, as decisões técnicas e o passo a passo de deploy estão no [README da raiz do repositório](../../README.md).

## Estrutura

- `src/` — o site (React)
- `functions/api/` — rotas da API (`/api/auth/login`, `/api/portfolio`, `/api/quotes`, `/api/files/...`, `/api/health`)
- `functions/_lib/` — código de apoio das rotas (autenticação, limite de tentativas, imagens)
- `migrations/0001_init.sql` — tabelas do banco D1

## Rodar localmente

```bash
npm install
npm run dev     # modo de teste: dados só no navegador, senha do admin: legado123
```

A API real (`functions/`) só roda na Cloudflare. Teste-a no endereço `.pages.dev` depois do deploy.

## Lembretes de configuração

- Root directory do projeto no Cloudflare Pages: `legado-na-pele/legado-na-pele`.
- Bindings: D1 com o nome `DB` e R2 com o nome `BUCKET`. Secrets: `ADMIN_PASSWORD` e `JWT_SECRET` (32+ caracteres).
- Depois de mudar bindings ou secrets, faça um novo deploy e confira `/api/health`.
- Não crie um arquivo `404.html` na raiz do site: ele desliga o redirecionamento automático das páginas internas.
