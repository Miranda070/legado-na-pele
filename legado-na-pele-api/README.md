# Legado na Pele — API (primeira versão)

> **Atenção:** esta é a primeira versão do backend (Node.js, Express e MySQL). Ela **não é usada no site publicado**, que foi migrado para Cloudflare Pages Functions, D1 e R2 (veja o README na raiz do repositório). Mantida aqui como histórico e estudo.

API com portfólio, pedidos de orçamento e login do tatuador. Node.js + TypeScript + Express + MySQL.

## Rotas

| Método | Rota | Acesso | O que faz |
| --- | --- | --- | --- |
| POST | `/api/auth/login` | público | `{ password }` → `{ token }` (JWT de 7 dias) |
| GET | `/api/portfolio` | público | lista fotos (filtro opcional `?category=`) |
| POST | `/api/portfolio` | admin | envia uma foto (multipart) |
| DELETE | `/api/portfolio/:id` | admin | remove do banco e apaga o arquivo |
| POST | `/api/quotes` | público | pedido de orçamento, com até 3 referências |
| GET | `/api/quotes` | admin | lista os pedidos |
| PATCH | `/api/quotes/:id` | admin | muda o status |
| DELETE | `/api/quotes/:id` | admin | exclui o pedido e as imagens |

As rotas de admin exigem o header `Authorization: Bearer <token>`.

## Segurança desta versão

- Senha do admin guardada como hash bcrypt; login limitado a 10 tentativas por IP a cada 15 minutos.
- Formulário público limitado a 5 pedidos por IP por hora.
- Uploads passam pelo `sharp`: confirma que é imagem, remove metadados (inclusive GPS), reduz o tamanho e converte para WebP.
- Validação dos campos com `zod` e consultas SQL parametrizadas.
- `helmet` e CORS restrito aos endereços configurados.

## Por que foi substituída

Esta versão precisava de um servidor sempre ligado, um MySQL e um disco persistente para as fotos, ou seja, custo mensal. A versão publicada roda inteira no plano gratuito da Cloudflare.

## Rodar localmente

Precisa de Node.js 18+ e MySQL 8. Copie `.env.example` para `.env`, preencha com os seus valores e use `npm install`, `npm run db:migrate` e `npm run dev`.
