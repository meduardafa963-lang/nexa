# Deploy no Render

Este documento cobre o caminho padrão: **um serviço web Node** + **PostgreSQL
gerenciado**, definidos em `render.yaml` (Blueprint). O build aplica as migrações
do Prisma e compila o Next; o start roda `next start`.

## O que você precisa ter em mãos

| Item | Para quê | Onde obter |
| --- | --- | --- |
| Conta no Render + repositório no GitHub | Criar o Blueprint | render.com |
| Chave do provedor de IA | NEXA AI | Google AI Studio (`AI_API_KEY`) |
| Bucket S3-compatível | Anexos privados de projeto | Cloudflare R2 (10 GB grátis) |
| Domínio (opcional) | URL final | Registrador de sua escolha |

## 1. Subir o repositório

`render.yaml` já está na raiz. Faça commit e push do projeto para o GitHub —
o Render lê esse arquivo para criar serviço, banco e variáveis.

## 2. Criar o Blueprint

1. Render Dashboard → **New** → **Blueprint**.
2. Selecione o repositório. O Render mostra o serviço `nexa` e o banco `nexa-db`.
3. Ele pede os valores marcados `sync: false` (não versionados):
   - `NEXT_PUBLIC_SITE_URL` — a URL pública, ex.: `https://nexa.onrender.com`.
     **Precisa estar correta antes do primeiro build**, porque o Next inlina essa
     variável em tempo de compilação.
   - `AI_API_KEY` — a chave do Gemini.
   - `STORAGE_*` — ver seção 3 (pode deixar em branco no primeiro deploy).
4. **Apply**. O build roda `npm ci && npm run db:deploy && npm run build`.

O `AUTH_SECRET` é gerado pelo Render automaticamente (`generateValue: true`).
`DATABASE_URL` é injetada a partir do banco criado no mesmo Blueprint.

## 3. Anexos e documentos privados (storage de objetos)

Sem `STORAGE_BUCKET`, os anexos de projeto **e** os documentos de organização vão
para o disco local — que é **efêmero** no Render e some a cada deploy/reinício.
Para Cloudflare R2:

1. R2 → **Create bucket** (ex.: `nexa-files`), mantenha **privado**.
2. R2 → **Manage API Tokens** → criar token com permissão *Object Read & Write*
   limitada a esse bucket.
3. Preencha no Render:
   - `STORAGE_BUCKET` = `nexa-files`
   - `STORAGE_ENDPOINT` = `https://<account-id>.r2.cloudflarestorage.com`
   - `STORAGE_REGION` = `auto`
   - `STORAGE_ACCESS_KEY_ID` / `STORAGE_SECRET_ACCESS_KEY` = do token
   - `STORAGE_FORCE_PATH_STYLE` = `false`

O bucket nunca é público: os downloads passam pelas rotas autenticadas do app,
que conferem a participação no projeto ou a organização dona do documento. O
mesmo adapter serve AWS S3, Backblaze B2 e MinIO (neste último,
`STORAGE_FORCE_PATH_STYLE=true`).

## 4. Primeiro administrador

O seed (`prisma/seed.ts`) é **somente para desenvolvimento** e não roda no deploy.
Crie sua conta pela interface e promova-a com o SQL abaixo (Render → banco →
**Connect** → `psql`, ou Shell do serviço):

```sql
UPDATE "User" SET "isPlatformAdmin" = true WHERE email = 'seu@email.com';
```

Contas administrativas exigem verificação em duas etapas (TOTP) no próximo login.

## 5. Domínio próprio

1. Render → serviço → **Settings** → **Custom Domains** → siga o DNS indicado.
2. Atualize `NEXT_PUBLIC_SITE_URL` com a URL final e faça um **Manual Deploy**
   (o valor é inlinado no build). Sem isso, links de redefinição de senha apontam
   para o endereço antigo.
3. Cookies de sessão usam `Secure` porque `NODE_ENV=production`; o site precisa
   ser servido por HTTPS (o Render já faz isso).

## 6. Verificações depois do deploy

- `GET /` responde 200.
- Login com uma conta criada na hora funciona (banco migrado).
- `/nexa-ai` responde de verdade quando `AI_*` está configurado; sem chave, a
  tela explica que o recurso está desligado.
- Envio e download de um anexo de projeto e de um documento de organização
  funcionam (confirma o bucket).
- Logs do serviço sem erro de Prisma (`P1001` = banco inacessível).

## Limitações conhecidas deste deploy

- **Plano free**: a instância hiberna sem tráfego e o Postgres gratuito tem
  limites/expiração definidos pelo Render no momento da criação — confira no
  painel. Para uso real, plano pago.
- **E-mail transacional não existe** (Fase 6): redefinição de senha grava o link
  no log do servidor.
- **Instância única**: rate limit e limites da IA usam o banco, mas uploads em
  disco (sem bucket) não sobrevivem a múltiplas instâncias.
- **Testes E2E** precisam de um Postgres separado:

  ```bash
  TEST_DATABASE_URL="postgresql://user:pass@host:5432/nexa_test?sslmode=require" npm run test:e2e
  ```

  `tests/e2e/setup-db.cjs` recria esse banco com `prisma migrate reset` — nunca
  aponte `TEST_DATABASE_URL` para desenvolvimento ou produção.

## Desenvolvimento local

O schema é PostgreSQL em todos os ambientes. Suba o banco local com
`docker compose up -d` (cria `nexa` e `nexa_test`), aponte `DATABASE_URL` do
`.env` para ele — ou para Neon / a URL externa do próprio Render — e rode:

```bash
npm run db:migrate   # aplica/cria migrações
npm run db:seed      # contas de demonstração (somente local)
npm run dev
```
