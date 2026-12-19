# Legado na Pele — site e painel para estúdio de tatuagem

> **EN —** Full-stack website for a real tattoo studio in Serra Talhada, Brazil (live in production). Visitors browse a filterable portfolio and request quotes online; the tattoo artist signs in to an admin panel to publish photos, manage requests and reply to each client on WhatsApp. React + Vite front-end, TypeScript API on Cloudflare Pages Functions, D1 (SQLite) and R2 for storage, JWT auth. Runs entirely on Cloudflare's free tier. Documentation below is in Portuguese.

**Site no ar:** https://legado-na-pele.pages.dev

Projeto real, feito sob encomenda para o estúdio **Legado na Pele** (Serra Talhada, PE), em uso pelo tatuador. O cliente vê o portfólio e pede orçamento pelo site; o tatuador responde pelo WhatsApp.

<!-- Adicione os prints em docs/screenshots/ e descomente as linhas abaixo:
![Página inicial](docs/screenshots/home.png)
![Portfólio](docs/screenshots/portfolio.png)
![Painel de orçamentos](docs/screenshots/admin.png)
-->

## O que o sistema faz

**Para o cliente**
- Portfólio de trabalhos com filtro por estilo (Lettering, Realismo, Boldline e Cicatrizadas) e visualização ampliada das fotos.
- Formulário de orçamento: nome, WhatsApp, estilo, local do corpo, tamanho, descrição da ideia e até 3 fotos de referência.
- Layout responsivo, pensado primeiro para o celular.

**Para o tatuador (painel `/admin`, protegido por senha)**
- Lista de pedidos de orçamento, com filtro por status (novo, respondido, fechado).
- Botão **Responder no WhatsApp**: abre a conversa com o cliente, com a mensagem já escrita, e marca o pedido como respondido.
- Publicar e excluir fotos do portfólio, sem depender de um programador.

## Tecnologias

| Camada | O que foi usado |
| --- | --- |
| Front-end | React 18, Vite 5, React Router 6, JavaScript (JSX), CSS próprio |
| API | TypeScript em Cloudflare Pages Functions (rotas REST em `/api`) |
| Banco de dados | Cloudflare D1 (SQLite) |
| Armazenamento de imagens | Cloudflare R2 |
| Autenticação | JWT (HS256) com WebCrypto, senha única do admin guardada como secret |
| Hospedagem e deploy | Cloudflare Pages, com deploy automático a cada `git push` |

## Como as partes se conectam

```mermaid
flowchart LR
  A[Navegador<br/>React] -->|"/api/*"| B[Pages Functions<br/>TypeScript]
  B --> C[(D1<br/>portfólio, pedidos,<br/>limite de tentativas)]
  B --> D[(R2<br/>fotos)]
  A -->|"/api/files/*"| B
```

Site e API ficam **no mesmo endereço**, então não há CORS nem URL de API para configurar. As fotos não ficam em um bucket público: toda imagem passa pela API (`/api/files/...`), que decide o cache e a privacidade de cada tipo.

## Decisões técnicas

- **Tudo no plano gratuito da Cloudflare.** O estúdio é pequeno e o custo mensal precisava ser zero. Pages, Functions, D1 e R2 cobrem o uso esperado com folga (limites dos planos gratuitos conferidos na documentação em dez/2026).
- **Autenticação sem bcrypt.** O plano gratuito dos Workers dá cerca de 10 ms de CPU por requisição, e um hash de senha "caro" estouraria esse limite. Como existe um único admin e a senha fica num secret fora do código e do banco, ela é comparada em tempo constante (SHA-256 de cada lado) e o token é um JWT HS256 assinado com WebCrypto. Veja [`functions/_lib/auth.ts`](legado-na-pele/legado-na-pele/functions/_lib/auth.ts).
- **Imagens reduzidas no navegador.** Bibliotecas como `sharp` não rodam em Workers, então o front redimensiona a foto (canvas) e a reenvia como JPEG. Isso também remove os metadados da foto, inclusive a localização GPS.
- **O servidor não confia no cliente.** A API confere o tipo real do arquivo pelos primeiros bytes (JPEG, PNG ou WebP), limita a 8 MB, descarta o nome enviado e grava com um UUID. Veja [`functions/_lib/images.ts`](legado-na-pele/legado-na-pele/functions/_lib/images.ts).
- **Limite de tentativas no D1.** Login: 10 tentativas por IP a cada 15 minutos. Formulário de orçamento: 5 por IP por hora. O contador é incrementado numa única instrução SQL, sem corrida entre requisições simultâneas. Veja [`functions/_lib/rate-limit.ts`](legado-na-pele/legado-na-pele/functions/_lib/rate-limit.ts).
- **Gravação consistente.** O pedido e suas fotos de referência entram no banco numa operação "tudo ou nada" (`batch`). Se algo falha, as imagens já enviadas ao R2 são apagadas, sem deixar arquivos órfãos.
- **Fotos de clientes são privadas.** As referências enviadas no orçamento são servidas com cache privado e `noindex`. Só as fotos do portfólio têm cache público longo.
- **Modo de teste local.** Em `npm run dev`, a camada de dados (`src/services/api.js`) usa o `localStorage` do navegador. Dá para ver o site e o painel funcionando sem backend nem conta na Cloudflare.
- **Primeira versão em Node.js, Express e MySQL.** O backend começou assim (com bcrypt, `sharp` e `zod`), mas exigia um servidor pago para rodar. Migrei para Cloudflare Pages Functions, D1 e R2 para manter o custo em zero, o que levou às mudanças acima: autenticação com WebCrypto e imagens reduzidas no navegador.

## Estrutura do projeto

```
legado-na-pele/legado-na-pele/
├── src/                    # site (React)
│   ├── pages/              # Home, Portfolio, Quote, Admin, AdminLogin
│   ├── components/         # Navbar, Footer, Gallery, Lightbox...
│   ├── services/api.js     # única camada de dados (API real ou modo de teste)
│   └── config.js           # dados do estúdio, estilos, listas do formulário
├── functions/              # API (Cloudflare Pages Functions)
│   ├── api/                # rotas: auth, portfolio, quotes, files, health
│   └── _lib/               # autenticação, limite de tentativas, imagens, utilitários
└── migrations/0001_init.sql  # tabelas do D1
```

## Rotas da API

| Método | Rota | Acesso | Função |
| --- | --- | --- | --- |
| POST | `/api/auth/login` | público | troca a senha por um token (7 dias) |
| GET | `/api/portfolio?category=` | público | lista as fotos do portfólio |
| POST / DELETE | `/api/portfolio`, `/api/portfolio/:id` | admin | publica e remove fotos |
| POST | `/api/quotes` | público | envia um pedido de orçamento |
| GET | `/api/quotes` | admin | lista os pedidos |
| PATCH / DELETE | `/api/quotes/:id` | admin | muda o status e exclui |
| GET | `/api/files/...` | público | entrega as imagens do R2 |
| GET | `/api/health` | público | confere se banco, bucket e secrets estão configurados |

## Como rodar localmente

Precisa do [Node.js](https://nodejs.org) 18 ou superior.

```bash
cd legado-na-pele/legado-na-pele
npm install
npm run dev
```

Abra o endereço mostrado no terminal. Em modo de teste os dados ficam só no seu navegador e a senha do painel (`/admin`) é `legado123`. Essa senha vale somente localmente: o site publicado usa outra, guardada como secret na Cloudflare.

A API real (`functions/`) roda no ambiente da Cloudflare. Para testá-la, faça o deploy e use o endereço `.pages.dev`.

## Deploy na Cloudflare Pages

1. Crie um projeto Pages ligado a este repositório, com **Root directory** `legado-na-pele/legado-na-pele`, comando de build `npm run build` e saída `dist`.
2. Crie um banco **D1** e execute o conteúdo de `migrations/0001_init.sql` no console.
3. Crie um bucket **R2** com acesso público desativado.
4. Em *Settings → Bindings*, ligue o D1 com o nome `DB` e o R2 com o nome `BUCKET`.
5. Em *Settings → Variables and Secrets*, crie os secrets `ADMIN_PASSWORD` e `JWT_SECRET` (32 caracteres ou mais).
6. Faça um novo deploy e confira `/api/health`: todos os campos devem vir `true`.

## Limitações e próximos passos

- Há um único administrador, sem contas de usuário.
- O token fica no `localStorage` do navegador, o que é prático, mas é menos resistente a XSS do que um cookie `HttpOnly`.
- Ainda não há testes automatizados. Os candidatos mais valiosos são a validação de imagens e o limite de tentativas.
- Os backups do banco e das fotos são manuais.

## Sobre

Projeto desenvolvido por **Isabela Miranda** para o estúdio Legado na Pele. O nome e a logo pertencem ao estúdio e são usados com autorização. O código está aqui para fins de portfólio.
