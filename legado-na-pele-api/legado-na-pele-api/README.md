# Legado na Pele — API

Backend do site: portfólio, pedidos de orçamento e login do tatuador.
Node.js + TypeScript + Express + MySQL.

## Requisitos

- Node.js 18+
- MySQL 8 (ou MariaDB 10.5+)

## Primeira vez

```bash
cd legado-na-pele-api
npm install

# 1. Crie o banco no MySQL
mysql -u root -p -e "CREATE DATABASE legado_na_pele CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"

# 2. Configure o ambiente
cp .env.example .env
#    edite o .env: DB_USER, DB_PASSWORD, JWT_SECRET (openssl rand -hex 32)

# 3. Gere o hash da senha do admin e cole no .env em ADMIN_PASSWORD_HASH
npm run hash-password -- "sua-senha-forte"

# 4. Crie as tabelas
npm run db:migrate

# 5. Rode
npm run dev        # http://localhost:3333/api/health
```

## Ligar ao frontend

No projeto do site, crie/edite o arquivo `.env`:

```
VITE_API_URL=http://localhost:3333/api
```

Reinicie o `npm run dev` do frontend. A partir daí o painel `/admin` usa a senha
definida aqui (a `legado123` do modo de teste deixa de valer) e tudo fica salvo no MySQL.

## Rotas

| Método | Rota                | Acesso  | O que faz                                              |
| ------ | ------------------- | ------- | ------------------------------------------------------ |
| POST   | `/api/auth/login`   | público | `{ password }` → `{ token }` (JWT de 7 dias)            |
| GET    | `/api/portfolio`    | público | Lista fotos. Filtro opcional `?category=realismo`       |
| POST   | `/api/portfolio`    | admin   | multipart: `image`, `title`, `category`                 |
| DELETE | `/api/portfolio/:id`| admin   | Remove do banco e apaga o arquivo                       |
| POST   | `/api/quotes`       | público | multipart: campos do formulário + até 3 `references`   |
| GET    | `/api/quotes`       | admin   | Lista pedidos com links das referências                 |
| PATCH  | `/api/quotes/:id`   | admin   | `{ status: "novo" \| "respondido" \| "fechado" }`        |
| DELETE | `/api/quotes/:id`   | admin   | Exclui pedido e as imagens dele                         |

Rotas de admin exigem o header `Authorization: Bearer <token>`.
As imagens ficam disponíveis em `/uploads/...`.

## Segurança já incluída

- Senha do admin guardada só como hash bcrypt; login limitado a 10 tentativas / 15 min por IP.
- Formulário público limitado a 5 pedidos / hora por IP.
- Todo upload passa pelo `sharp`: confirma que é imagem de verdade, remove metadados
  (inclusive localização GPS das fotos), reduz o tamanho e converte para WebP.
- Validação de todos os campos com `zod`; consultas SQL parametrizadas.
- `helmet` e CORS restrito aos endereços de `CORS_ORIGINS`.

## Colocar no ar

- Defina `NODE_ENV=production`, `PUBLIC_URL` (endereço público da API, com https),
  `CORS_ORIGINS` (endereço do site) e `TRUST_PROXY=1` se usar nginx/Cloudflare.
- `npm run build && npm start`.
- **A pasta `uploads/` precisa ficar num disco persistente** e entrar no backup, junto com o banco.
  Em hospedagens que apagam o disco a cada deploy (Heroku, Render free etc.), as fotos somem:
  use um volume persistente ou troque `src/lib/images.ts` por um armazenamento em nuvem (S3/R2).
- Sirva tudo por HTTPS.
