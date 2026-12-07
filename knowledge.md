# NEXA — conhecimento do projeto

Documento de contexto para quem continuar o desenvolvimento. Leia antes de alterar código.

## Identidade

- **Produto:** NEXA — plataforma acadêmica e profissional.
- **Slogan:** Conecte-se ao seu futuro.
- **Público:** estudantes do 6º ano ao doutorado, professores, empresas e universidades.
- **Estética:** minimalista e sofisticada. Roxos/lilases/azuis neutros, tipografia serifada
  (Instrument Serif) só em títulos; Manrope no restante. Nada de gamer, neon ou excesso de
  gradientes. Ícones Lucide, nunca emojis.
- **Idioma da interface:** português do Brasil. Código e nomes técnicos em inglês.

## Estado atual (Fases 1 a 4 entregues; Fase 5 com o núcleo entregue; deploy preparado)

**Fase 1 — fundação (verificada no navegador):** cadastro, onboarding, login, logout,
recuperação de senha, perfil, privacidade, tema, sessões, rate limit, auditoria e rotas
protegidas.

**Fase 2 — núcleo social (implementada; typecheck, build e E2E limpos):** feed recomendado,
publicações em cinco tipos, curtir, comentar, salvar, compartilhar link, denunciar, seguir
perfis, explorar com busca e filtros, perfis públicos com visibilidade por campo,
notificações com preferências, comunidades com publicações e conversas internas, calendário
privado de prazos/eventos, e moderação básica restrita à equipe.

**Fase 3 — desenvolvimento (entregue):** passaporte de competências com catálogo curado
por área, nível, descrição opcional, edição e remoção; visibilidade própria (`skills`) no
perfil; validação por professores convidados, com fila `/validacoes`, aceite/recusa com
observação e registro de quem validou; comprovação por link em cada competência; portfólio
com cursos, certificados e conquistas; projetos colaborativos com adesão, tarefas, prazos e
conclusão exibida no perfil dos participantes; marcos de projeto e arquivos privados de
projeto; gerador de currículo com prévia, personalização e exportação em PDF.

**Fase 4 — oportunidades (entregue):** organização institucional única por conta de
empresa/universidade, com envio para análise, aprovação/recusa pela equipe em
`/admin/organizacoes`, observação e auditoria; publicação de oportunidades apenas por
organização aprovada, com categoria, modalidade, local, requisitos, escolaridade, faixa de
idade e prazo; busca com filtros; diretório de instituições em `/instituicoes`; recomendações
explicáveis a partir do perfil; salvar; candidatura com mensagem, elegibilidade de idade e
escolaridade conferida no servidor, prazo criado no calendário e retirada que remove o prazo;
painel da organização com candidaturas recebidas; comprovação documental privada com
conferência pela equipe; moderação individual de anúncios (denúncia, ocultação, restauração,
notificação); verificação em duas etapas TOTP obrigatória para contas administrativas e
institucionais, com códigos de recuperação de uso único e segredo cifrado em repouso.

**Deploy (preparado):** PostgreSQL em todos os ambientes (local via `docker-compose.yml`,
produção via Render), baseline `20261205120000_postgres_baseline`, `render.yaml` com banco
gerenciado e migrações no build, e armazenamento de objetos S3-compatível (`STORAGE_*`)
para anexos privados — projeto e documentos de organização — com fallback para disco local
em desenvolvimento. Passo a passo em `docs/DEPLOY.md`.

**Fase 5 — NEXA AI (núcleo entregue):** provedor OpenAI-compatible configurado por ambiente
(`AI_API_KEY`, `AI_BASE_URL`, `AI_MODEL`), chat com streaming em `POST /api/ai/chat`,
histórico de conversas, contexto do perfil apenas com autorização explícita, limite diário e
por minuto no servidor, painel de consumo em `/nexa-ai/uso` e desligamento transparente sem
chave. Ferramentas estruturadas do chat ainda não existem. A separação configurável entre gratuito e Premium (limite diário da NEXA AI por plano) já está preparada. O catálogo de planos e preços provisórios agora vive no banco (`Plan`); a cobrança real permanece pendente.

Entregue (Fase 6 parcial): catálogo de planos e preços provisórios no banco (`Plan`), assinaturas preparadas (`Subscription`), página `/planos` e `/premium` refletindo os valores do banco. Checkout fictício em `/premium/checkout` simula a ativação de assinatura (provedor `SIMULATED`), concedendo Premium e registrando auditoria. Ainda não implementado: cobrança real (provedor de pagamentos), varredura de malware nos uploads, ferramentas da IA, e-mail transacional, CSP por nonce e histórico acadêmico estruturado.

## Regras invioláveis

1. **Não simular funcionalidade.** Nenhum conteúdo estático apresentado como dado real.
   Se algo não existe, a interface diz que não existe e em qual fase entra.
2. **Autorização no servidor.** `requireUser()` / `can()` sempre; nunca confiar no cliente.
3. **Nada público por padrão.** Visibilidade começa restrita; localização começa privada.
4. **Menores protegidos.** Idade mínima 10 anos, declaração do responsável abaixo de 18,
   sem mensagens privadas individuais entre adultos e menores (não há DMs na v1).
5. **Segredos só no servidor.** Chaves em variáveis de ambiente, nunca em componentes
   cliente nem em `NEXT_PUBLIC_*`.
6. **Não sobrescrever** arquivos de configuração ou credenciais sem analisar.
7. **Nenhum preço ou regra comercial** definido sem validação do proprietário.

## Arquitetura em uma tela

- Next.js 16 App Router; páginas protegidas em `app/(app)/` com `layout.tsx` que valida a
  sessão (não há middleware: a verificação consulta o banco).
- Server Actions em `app/actions/*` recebem `FormData`, validam com Zod, gravam no Prisma,
  revalidam o caminho e retornam `ActionState` (`ok`, `message`, `fieldErrors`, `devHint`).
  Ações de alternância (curtir, salvar, seguir, entrar/sair de comunidade) não têm estado de
  formulário e revalidam a rota.
- Moderação: `Report` guarda alvo, motivo e status; a fila `/moderacao` exige
  `isPlatformAdmin` no servidor (conta comum recebe 404) e cada decisão gera `AuditLog`.
  Mensagens de comunidade podem ser denunciadas como qualquer outro conteúdo.
- Visibilidade social centralizada em `lib/social.ts`: feed, post individual e perfis
  aplicam a mesma regra; componente cliente nunca decide o que é visível.
- Conversas de comunidade são checadas no servidor: só membros leem e escrevem; remoção é
  exclusão lógica permitida à autoria, ao dono/moderador da comunidade e à equipe NEXA.
- Calendário é estritamente pessoal (`userId` na consulta e na exclusão). `datetime-local` é
  interpretado como UTC para preservar a hora digitada; formatação também em UTC.
- Competências: catálogo estático em `lib/constants/skills.ts`; `UserSkill` é único por
  `(userId, skillKey)` e tem status `SELF_DECLARED`/`VALIDATED`. A visibilidade `skills` faz
  parte do mapa de privacidade (padrão `MEMBERS`). Registrar de novo a mesma competência
  atualiza nível e descrição, sem duplicar; mudar o nível apaga validações e convites.
- Validação: `SkillValidation` é único por `(userSkillId, teacherId)`. O convite só é aceito
  se a competência pertence à sessão e o convidado é professor ativo; a decisão só é aceita
  pelo professor convidado e enquanto `PENDING`. Aprovar marca `UserSkill` como `VALIDATED`
  com `validatedById`/`validatedAt` e recusa automaticamente outros convites pendentes da
  mesma competência. Toda transição gera `AuditLog` e notificação.
- Comprovações: `SkillEvidence` pertence a uma competência e guarda título, tipo e URL
  absoluta http(s), validada com Zod; o limite é 10 por competência. Só a pessoa dona anexa
  ou remove. Não há upload nem armazenamento de arquivo — links são exibidos com
  `rel="noopener noreferrer"` e respeitam a visibilidade `skills` no perfil público.
- Portfólio: `PortfolioItem` pertence a uma conta e guarda `kind`
  COURSE/CERTIFICATE/ACHIEVEMENT, título, instituição, data, URL e descrição opcionais.
  Datas são gravadas em UTC a partir de `YYYY-MM-DD`; URL é http(s). O limite é 40 itens. A
  exibição pública usa a visibilidade `portfolio` (padrão `MEMBERS`).
- Projetos: `Project` pertence a um criador (`ownerId`) e tem status
  OPEN/IN_PROGRESS/COMPLETED. O criador entra como `ProjectMember` OWNER; aderir exige
  `project.join`, move OPEN para IN_PROGRESS e notifica o criador. Tarefas (`ProjectTask`)
  têm prazo opcional em UTC e ficam visíveis apenas para membros. Concluir, excluir e remover
  participantes são exclusivos do criador; concluir grava `completedAt`, notifica os demais
  e faz o projeto aparecer na visibilidade `projects` (padrão `MEMBERS`) de todos os
  participantes. Marcos (`ProjectMilestone`) têm prazo opcional, conclusão própria e ficam
  congelados com o projeto. Arquivos (`ProjectFile`) são privados: bytes em
  `.data/project-files`, extensão em lista fechada, 10 MB por arquivo e 25 por projeto, e
  download apenas pela rota autenticada que confere participação (404 para quem não
  participa). Não há varredura de malware — a interface diz isso. As constantes de arquivo
  ficam em `lib/constants/projects.ts`; o módulo `server-only` cuida do disco.
- Oportunidades: `Organization` é única por conta (`ownerId`) e nasce `PENDING`; só
  `isPlatformAdmin` decide, com `reviewNote`/`reviewedAt`, auditoria e notificação. Publicar
  exige `opportunity.publish` **e** organização `APPROVED`. `Opportunity` guarda categoria,
  modalidade, local, requisitos, escolaridade (JSON), faixa etária e prazo data-only em UTC;
  `deadline` vale até o fim do dia UTC. A elegibilidade é calculada no servidor com a idade
  na data limite e a escolaridade do perfil; a interface apenas repete o motivo.
  `OpportunityApplication` é única por `(opportunityId, userId)`, usa status
  `APPLIED`/`WITHDRAWN` e cria/remove um `CalendarEvent` com
  `sourceType="OPPORTUNITY"`/`sourceId`; o dono da organização vê nome público e mensagem,
  sem envio externo de currículo ou contato. Salvar usa `SavedOpportunity`. A denúncia de
  um anúncio usa o `Report` existente com `targetType="OPPORTUNITY"`; a equipe pode
  ocultar (`hiddenAt`/`hiddenReason`/`hiddenById`, evento `opportunity.hidden`) e restaurar.
  Anúncio oculto some da lista e retorna 404 para terceiros, mas o dono e a moderação o
  veem, as candidaturas continuam e a organização é notificada.
- Currículo: `Resume` guarda apenas o objetivo e as seções escolhidas (contato,
  competências, portfólio, projetos concluídos). O conteúdo é sempre montado a partir do
  perfil, competências, portfólio e projetos concluídos em que a pessoa participa; seções
  sem dados são omitidas e a bio substitui o objetivo vazio. A prévia em `/curriculo` e o
  PDF de `/api/curriculo/pdf` usam `getResumeData`; o PDF é gerado com `pdf-lib` e fontes
  padrão Helvetica, com quebra de linha, várias páginas e caracteres Latin-1 sanitizados. A
  rota não recebe id: só gera o documento da sessão, como `attachment` e `no-store`.
- Diretório de instituições: `/instituicoes` lista apenas organizações `APPROVED`, com busca
  por nome/descrição/cidade/estado e contagem de oportunidades publicadas em aberto; o link
  aplica `/oportunidades?instituicao=<id>`.
- Recomendações: `lib/opportunities-recommendations.ts` é uma função pura. Filtra
  inelegíveis com `evaluateOpportunityEligibility`, pontua por interesses/áreas presentes no
  texto, escolaridade compatível e categorias já salvas/candidatadas, e devolve os motivos.
  A página só exibe a seção quando não há filtros ativos; sem motivos, não recomenda nada.
- Documentos de organização: `OrganizationDocument` guarda metadados; bytes ficam em
  `.data/organization-documents` com nome aleatório. `lib/storage/organization-documents.ts`
  aceita PDF/PNG/JPG, confere a assinatura do arquivo, limita a 10 MB e 6 por organização.
  Download por `/api/organizacoes/documentos/[id]` exige dono ou `isPlatformAdmin` (404 para
  os demais). A equipe marca cada documento como conferido ou com problema, com observação.
  Não há varredura de malware.
- NEXA AI: `lib/ai/config.ts` lê o ambiente e aplica limites; `lib/ai/provider.ts` fala com
  qualquer endpoint OpenAI-compatible e repassa apenas o texto gerado, capturando `usage`
  quando o provedor informa. `app/api/ai/chat/route.ts` valida com Zod, exige `ai.use`,
  aplica limite diário (contagem de mensagens do usuário desde 00:00 UTC) e por minuto,
  persiste `AiConversation`/`AiMessage` e responde em texto puro com streaming. O contexto do
  perfil vem de `lib/ai/context.ts` apenas quando `includeContext` é verdadeiro. Nenhum preço
  ou custo em moeda é calculado.
- E2E permanente em `tests/e2e` (Playwright): sobe o build de produção na porta 3105 e usa
  um PostgreSQL de teste (`nexa_test`, `TEST_DATABASE_URL`), recriado pelo `setup-db.cjs`
  antes de cada execução. A suíte da IA usa um provedor OpenAI-compatible falso local,
  configurado por variável de ambiente do teste.
- Sessão: cookie `nexa_session` httpOnly com token aleatório; o banco guarda apenas o
  SHA-256 do token (`hashToken`). Revogação = `revokedAt`.
- RBAC: `lib/rbac.ts` mapeia permissões por tipo de conta. Novas features devem consultar
  `can()` no servidor.
- Validação: Zod em `lib/validation/*`; mensagens em português.
- Domínio: valores enumerados em `lib/constants/domain.ts`, validados por Zod; enums
  nativos do Prisma são opcionais, não requisito.

## Convenções de código

- Componentes de UI em `components/ui`, sem estado de negócio.
- Formulários são componentes cliente com `useActionState` + `SubmitButton` (que usa
  `useFormStatus`).
- Campos de identidade (e-mail, nome) são **controlados**: o React 19 reseta o formulário
  após uma Server Action, e um erro não deve apagar o que a pessoa digitou.
- Server Components por padrão; `"use client"` só quando há interação.
- Textos de interface: frases curtas, sem exclamações, sem promessas vazias.

## Decisões que não devem ser revertidas sem discussão

D-01 Next.js full-stack · D-02 sessões no banco · D-03 Prisma/PostgreSQL ·
D-04 Tailwind com tokens · D-05 Zod · D-06 sem middleware para autorização ·
D-07 provedor de IA OpenAI-compatible via env · D-08 e-mail não implementado é dito na UI.
Detalhes em `docs/DECISIONS.md`.

## Verificação antes de dizer "pronto"

```bash
npm run typecheck && npm run build && npm run test:e2e
```

Fluxos já verificados em navegador real (Chromium) na Fase 1: cadastro → onboarding → perfil →
privacidade → logout → login → recuperação de senha → nova senha → tema persistido.

A suíte `npm run test:e2e` cobre três contas e os fluxos de publicar, curtir, comentar,
seguir, notificações, salvar, calendário, competências com validação por professor e
comprovação por link, portfólio com os três tipos e privacidade por campo, projetos com
tarefas, marcos e arquivo privado baixado por participante (404 para não participante),
currículo personalizado com PDF (401 sem sessão), denunciar, comunidade, conversas
moderadas, privacidade, moderação e oportunidades (verificação de organização, aprovação
admin, publicação, recomendação, diretório de instituições, documento privado, candidatura
com prazo no calendário, retirada, denúncia e ocultação/restauração de anúncio), além do
chat da NEXA AI com provedor falso local (streaming, persistência, limite e consumo). Ela compila o app (`next build`), sobe na porta 3105 e usa um banco
PostgreSQL exclusivo (`nexa_test`). Requer Chrome e Postgres local. Repita os fluxos afetados após
mudanças de autenticação, permissões ou visibilidade.
