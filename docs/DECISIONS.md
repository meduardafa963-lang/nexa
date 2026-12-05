# Decisões técnicas (ADR)

Formato: contexto → decisão → consequências. Reverter uma decisão exige registrar outra.

---

## D-01 — Next.js 16 (App Router) como framework full-stack

**Contexto.** O produto precisa de interface rica, SEO em páginas públicas e autorização
confiável com custo inicial baixo. Separar front e back em dois deploys dobraria operação.

**Decisão.** Next.js com Server Components e Server Actions em um único runtime Node.

**Consequências.** (+) Um deploy, tipos compartilhados, autorização no mesmo lugar onde a
página é renderizada. (−) Acoplamento ao ecossistema Next; processo Node sempre ativo (não
é estático). As regras de domínio ficam em `lib/`, fora do framework, para permitir
extração futura.

---

## D-02 — Sessões opacas persistidas no banco (não JWT)

**Contexto.** É necessário encerrar sessões em outros dispositivos, bloquear contas
suspensas imediatamente e atender público menor de idade.

**Decisão.** Cookie `httpOnly` com token aleatório; banco guarda apenas o hash SHA-256 com
pepper (`AUTH_SECRET`).

**Consequências.** (+) Revogação imediata, rastreio de dispositivo/IP, vazamento do banco
não expõe cookies válidos. (−) Uma consulta ao banco por requisição autenticada — aceitável
nesta escala e mitigada por `cache()` por requisição.

---

## D-03 — Prisma + PostgreSQL em todos os ambientes

**Contexto.** O ambiente precisa rodar localmente sem depender de banco gerenciado;
produção precisa de concorrência, tipos e backup.

**Decisão.** Prisma com `provider = "postgresql"` em desenvolvimento, testes e produção. O
banco local sobe por `docker-compose.yml`; o de produção é gerenciado pelo Render. Valores
enumerados continuam em `lib/constants/domain.ts`, validados por Zod, em vez de enums
nativos — a conversão é opcional e incremental.

**Consequências.** (+) Um único dialeto, sem divergência entre dev e produção, e migrações
versionadas desde a baseline `20261205120000_postgres_baseline`. (−) Desenvolvimento exige
Docker (ou um Postgres acessível) — não há mais banco em arquivo. Ver `docs/DATABASE.md`.

---

## D-04 — Tailwind CSS v4 com tokens em variáveis CSS

**Contexto.** Temas claro e escuro, paleta própria e componentes reutilizáveis sem
biblioteca de componentes pesada.

**Decisão.** Tokens semânticos em `:root`/`.dark` mapeados via `@theme inline`; componentes
em `components/ui` consomem apenas tokens (`bg-surface`, `text-ink`, `border-line`).

**Consequências.** (+) Troca de tema sem duplicar classes, nenhuma dependência de UI de
terceiros, controle total da estética. (−) O design system é mantido pelo projeto; novas
variantes exigem código.

---

## D-05 — Zod para validação compartilhada

**Decisão.** Um schema por fluxo em `lib/validation`, usado por formulários e ações.

**Consequências.** (+) Fonte única de verdade, mensagens em português, erros mapeados por
campo. (−) Duplicação leve de `name` de campos entre JSX e schema.

---

## D-06 — Autorização em layout/página, sem middleware

**Contexto.** Middleware roda no edge e não consulta o banco de sessões; usá-lo para
autorização daria uma falsa sensação de segurança ou exigiria outro banco.

**Decisão.** `app/(app)/layout.tsx` e cada ação chamam `requireUser()`. Não há
`middleware.ts`/`proxy.ts` nesta fase.

**Consequências.** (+) Verificação real, com estado do banco, em toda rota protegida.
(−) Rotas protegidas são dinâmicas (sem cache estático) — correto para conteúdo privado.

---

## D-07 — NEXA AI por provedor compatível com OpenAI, configurado por ambiente

**Contexto.** A Fase 5 exige integração real, troca de provedor e controle de custo. A
recomendação de pesquisa apontou **Z.ai (GLM)** como opção de baixo custo com API
compatível com OpenAI; OpenAI, Groq e OpenRouter seguem o mesmo formato.

**Decisão.** Interface única (`AI_API_KEY`, `AI_BASE_URL`, `AI_MODEL`) falando o protocolo
`/chat/completions`; chaves somente no servidor; limites diários por conta; camada de
adaptação para trocar de provedor sem tocar na interface.

**Consequências.** (+) Nenhum lock-in, custo controlado, recurso desligado de forma
transparente quando não configurado. (−) Recursos específicos de cada provedor exigirão
adaptação. Nenhuma credencial foi criada: a integração permanece desligada até a
configuração.

---

## D-08 — Ausência de e-mail é explícita, não simulada

**Contexto.** Recuperação de senha depende de entrega de e-mail, ainda não implementada.

**Decisão.** O token é gerado e o link vai para o log do servidor. Com
`EXPOSE_RESET_LINK="true"` (somente dev/demonstração) o link também aparece na interface,
com aviso claro de que o e-mail não foi enviado. Padrão: desligado.

**Consequências.** (+) Fluxo testável e honesto, sem "e-mail enviado" falso. (−) Em
produção sem provedor, a recuperação de senha fica inoperante — bloqueador conhecido para
o lançamento (ver `docs/ROADMAP.md`).

---

## D-09 — Proteção de menores na camada de dados, não na interface

**Contexto.** A plataforma atende pessoas a partir de 10 anos e não pode depender de
checkbox no cliente.

**Decisão.** Data de nascimento obrigatória no cadastro, idade mínima validada no servidor,
registro de ciência do responsável (`guardianAcknowledgedAt`) para menores, visibilidade
restrita por padrão e ausência total de mensagens privadas individuais na v1.

**Consequências.** (+) Controles verificáveis no banco. (−) A verificação do responsável é
uma declaração, não uma confirmação por e-mail — confirmação real exige provedor de e-mail
(Fase 6) e revisão jurídica.
