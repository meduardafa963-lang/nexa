# Arquitetura

## 1. Visão geral

A NEXA é um monólito modular em Next.js. Um único deploy serve as páginas, as Server
Actions e o acesso ao banco, o que reduz custo e superfície de erro na fase inicial. Os
módulos são separados por responsabilidade e podem ser extraídos depois (ex.: serviço de
IA ou de e-mail) sem reescrever a interface.

```
Navegador
  │  HTML/RSC + eventos
  ▼
Next.js (Node runtime)
  ├── Server Components ......... leitura de dados com sessão verificada
  ├── Server Actions ............ escrita validada (Zod) + autorização + auditoria
  ├── Route Handlers ............ streaming da NEXA AI, PDF e downloads privados
  └── lib/ ...................... sessão, rbac, domínio, validação
        │
        ▼
   Prisma → PostgreSQL (todos os ambientes)
   Storage → bucket S3-compatível (ou disco local em desenvolvimento)
```

## 2. Camadas e regras de dependência

| Camada | Local | Pode importar | Não pode |
| --- | --- | --- | --- |
| Domínio | `lib/constants`, `lib/utils`, `lib/profile` | nada de UI | Prisma, React |
| Validação | `lib/validation` | domínio, Zod | Prisma, UI |
| Infra | `lib/db`, `lib/auth/*` | Prisma, Node, Next | componentes |
| Aplicação | `app/actions/*` | todas acima | JSX |
| Interface | `app/**`, `components/**` | aplicação e infra de leitura | acessar o banco em componente cliente |

Componentes cliente **nunca** importam `lib/db` nem `lib/auth/session` (protegidos por
`server-only`).

## 3. Ciclo de uma requisição autenticada

1. `app/(app)/layout.tsx` chama `requireUser()`.
2. `getCurrentUser()` lê o cookie `nexa_session`, calcula o hash e busca a sessão incluindo
   o usuário. Sessão revogada, expirada ou de conta suspensa → `null`.
3. Sem sessão: `redirect("/entrar")`. Sem onboarding: `redirect("/boas-vindas")`.
4. A página consulta o Prisma com o `user.id` da sessão (nunca com id vindo do cliente).
5. Escritas passam por Server Action: validar → autorizar → gravar → auditar → revalidar.

O resultado de `getCurrentUser` é memoizado com `cache()` do React por requisição, então
layout e página compartilham uma única consulta.

## 4. Autenticação

- **Senha:** bcrypt, custo 12, limite de 72 bytes. Login de conta inexistente executa um
  compare falso para equalizar o tempo de resposta.
- **Sessão:** token de 32 bytes (`randomBytes`) em cookie `httpOnly`, `SameSite=Lax`,
  `Secure` em produção, validade configurável (padrão 7 dias). O banco armazena
  `sha256(AUTH_SECRET + ":" + token)`, então um vazamento do banco não permite reuso de
  cookies.
- **Revogação:** `revokedAt` — usada no logout, na troca de senha e na redefinição.
- **Recuperação:** token de uso único, validade de 1 hora, armazenado como hash; invalidar
  tokens anteriores ao gerar um novo; ao concluir, atualizar a senha e revogar todas as
  sessões.
- **Por que não JWT:** revogação e "desconectar outros dispositivos" exigem estado no
  servidor. Um JWT de acesso curto sem refresh adicionaria complexidade sem benefício
  nesta fase.

## 5. Autorização

`lib/rbac.ts` define permissões por tipo de conta (`STUDENT`, `TEACHER`, `COMPANY`,
`UNIVERSITY`) e a flag de equipe `isPlatformAdmin`, que só pode ser definida no banco.
Regras:

- O tipo de conta vem do banco na sessão, nunca do formulário.
- Toda ação sensível futura (publicar oportunidade, moderar comunidade, validar
  competência) deve chamar `can()` no servidor antes de gravar.
- A fila de moderação (`/moderacao`) e a fila de organizações (`/admin/organizacoes`)
  exigem `isPlatformAdmin` verificado no servidor; contas comuns recebem 404.
- Publicar oportunidade exige `opportunity.publish` **e** organização com status APPROVED
  conferida no banco; o cliente nunca decide isso.

## 6. Módulos e dependências

```
auth ──► db
rbac ──► constants
profile ──► utils, validation
social ──► db, constants, utils (feed, visibilidade, perfis públicos)
notify ──► db (respeita NotificationPreference)
actions/auth ──► auth, validation, db, audit
actions/profile ──► auth, validation, db, audit
actions/social, communities, notifications, moderation ──► auth, validation, db, audit, social
calendar ──► auth, validation, db (agenda estritamente pessoal)
skills, skill-validations ──► auth, validation, db, constants/skills, notify, rbac
  (catálogo curado; comprovação por link; validação exige `competency.validate`)
portfolio ──► auth, validation, db, constants/portfolio (itens por conta)
projects ──► auth, validation, db, constants/projects, notify, rbac
resume ──► auth, db, constants/resume, lib/resume, lib/resume-pdf (pdf-lib)
opportunities ──► auth, validation, db, constants/opportunities, lib/opportunities,
  notify, rbac, audit (verificação, publicação, candidaturas)
organization-documents ──► auth, validation, db, storage/organization-documents, audit
ai ──► auth, db, lib/ai (config, provider, prompt, context, usage), rbac
components/ui ◄── qualquer página (sem dependência de domínio além de constantes)
```

Ordem de construção planejada (cada fase depende da anterior):

1. Fundação (auth, sessão, RBAC, design system) — **entregue**.
2. Núcleo social (perfis públicos, feed, comunidades, notificações) — **entregue**, com
   moderação básica; calendário e conversas em comunidades ficaram para depois.
3. Desenvolvimento (competências, portfólio, projetos, currículo) — **entregue**.
4. Oportunidades — **entregue**: verificação de organização, publicação por organização
   aprovada, busca com filtros, diretório de instituições, recomendações explicáveis, salvar,
   candidatura com elegibilidade no servidor, prazo no calendário, comprovação documental
   privada, moderação individual de anúncios e verificação em duas etapas obrigatória para
   contas administrativas e institucionais (TOTP em `lib/auth/totp.ts`, desafio por cookie em
   `lib/auth/mfa.ts`, ações em `app/actions/mfa.ts`).
5. NEXA AI — **núcleo entregue**: provedor OpenAI-compatible via env, chat com streaming no
   Route Handler, histórico, contexto opt-in, limites e painel de consumo. Ferramentas
   estruturadas continuam pendentes; a separação configurável entre gratuito e Premium
   (limite diário da NEXA AI por plano) já está preparada, sem cobrança (Fase 6).
6. Evolução (Premium, acessibilidade, testes completos, LGPD operacional).

## 7. Mutações e concorrência

- Server Actions são serializadas por formulário (`useFormStatus` desabilita o envio).
- Verificações de unicidade são feitas no banco (`@unique`) além da checagem prévia, e o
  erro de chave duplicada é tratado na ação.
- Onde a consistência exige múltiplas escritas, usa-se `prisma.$transaction`.

## 8. Escalabilidade

- Leituras com `select` explícito e índices nos campos de busca previstos.
- Rate limit em memória é adequado a uma instância; ao escalar horizontalmente deve ir para
  Redis/Upstash (ver `docs/SECURITY.md`).
- PostgreSQL é o banco em todos os ambientes (concorrência de escrita, backup gerenciado).
  Localmente sobe por `docker-compose.yml`; produção usa o serviço do Render.
- NEXA AI será chamada por Route Handler com streaming, mantendo a chave no servidor.

## 9. Testes

- `npm run test:e2e` (Playwright com o Chrome instalado) é a verificação de comportamento
  ponta a ponta do projeto.
- O `playwright.config.ts` sobe `npm run build` + `npm start` na porta 3105. Antes, o
  `tests/e2e/setup-db.cjs` recria o banco de teste com `prisma migrate reset` e o seed.
- `DATABASE_URL` aponta para `TEST_DATABASE_URL` (padrão `nexa_test` no Postgres local) e é
  propagado ao servidor e aos workers; o banco de desenvolvimento (`nexa`) nunca é tocado.
- `reuseExistingServer: false`: se algo já estiver na porta 3105, o teste falha em vez de
  validar código desatualizado.
- A suíte usa três contas reais e cobre feed, calendário, comunidades, conversas, denúncias,
  privacidade, moderação, o núcleo de oportunidades (incluindo documentos e instituições) e
  o chat da NEXA AI, conferindo o banco diretamente com Prisma. A IA usa um servidor
  OpenAI-compatible falso iniciado pelo próprio teste, para verificar o streaming de ponta a
  ponta sem depender de chave externa.
- `tsconfig` inclui `tests/**/*.ts`, então a suíte também passa pelo `npm run typecheck`.
