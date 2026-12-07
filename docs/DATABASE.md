# Banco de dados

PostgreSQL em todos os ambientes (desenvolvimento, testes e produção), por meio do
Prisma. Localmente, o banco vem de `docker-compose.yml`; em produção, do serviço gerenciado
do Render (`render.yaml`). A migração inicial é `20261205120000_postgres_baseline`.

## 1. Modelo atual (Fases 1 a 4)

```
User 1───1 Profile
User 1───N Session
User 1───N PasswordResetToken
User 1───N AuditLog (actor opcional)

User 1───N Follow (follower / following)
User 1───N Post 1───N PostLike
              1───N Comment
              1───N SavedPost
Community 1───N CommunityMember
Community 1───N Post (publicações internas)
User 1───N Notification (recipient / actor opcional)
User 1───1 NotificationPreference
User 1───1 Resume
User 1───N Report (reporter / resolver opcionais)
User 1───N CalendarEvent
User 1───N UserSkill
User 1───N SkillValidation (professor convidado / quem pediu)
UserSkill 1───N SkillValidation
UserSkill 1───N SkillEvidence
User 1───N PortfolioItem
Community 1───N CommunityMessage
User 1───1 Organization (dono)
Organization 1───N Opportunity
User 1───N Opportunity (criador)
User 1───N SavedOpportunity
User 1───N OpportunityApplication
User 1───1 UserMfa
UserMfa 1───N MfaRecoveryCode
User 1───N MfaChallenge
Organization 1───N OrganizationDocument
User 1───N AiConversation
AiConversation 1───N AiMessage
```

### User

| Campo | Tipo | Notas |
| --- | --- | --- |
| `id` | String (cuid) | PK |
| `email` | String unique | normalizado em minúsculas na validação |
| `passwordHash` | String? | bcrypt; nulo se o acesso for apenas por provedor externo no futuro |
| `displayName` | String | nome de exibição |
| `accountType` | String | STUDENT / TEACHER / COMPANY / UNIVERSITY |
| `status` | String | ACTIVE / SUSPENDED / PENDING_REVIEW |
| `isPlatformAdmin` | Boolean | nunca definido por ação pública |
| `birthDate` | DateTime | obrigatório; elegibilidade e proteção de menores |
| `guardianAcknowledgedAt` | DateTime? | preenchido quando menor de 18 |
| `termsAcceptedAt` | DateTime | registro do aceite |
| `emailVerifiedAt` | DateTime? | reservado para a Fase 6 (verificação por e-mail) |
| `lastLoginAt`, `onboardingCompletedAt` | DateTime? | estado de conta |
| `createdAt`, `updatedAt` | DateTime | auditoria básica |

Índice: `accountType` (filtros de descoberta).

### Profile

Dados acadêmicos e de apresentação, com visibilidade por campo.

| Campo | Tipo | Notas |
| --- | --- | --- |
| `headline`, `bio` | String? | limitados na validação (120 / 1000) |
| `educationLevel` | String? | etapa de ensino |
| `institution`, `course` | String? | instituição e curso |
| `graduationYear` | Int? | 1950–2100 |
| `city`, `state`, `country` | String? | localização, privada por padrão |
| `interests`, `knowledgeAreas`, `goals` | String (JSON) | arrays validados e serializados |
| `privacy` | String (JSON) | `{profile, bio, institution, city, interests} → PUBLIC/MEMBERS/PRIVATE` |
| `avatarUpdatedAt` | DateTime? | preparado para upload (Fase 3) |

### Session

`tokenHash` unique (SHA-256 com pepper), `expiresAt`, `revokedAt`, `ip`, `userAgent`,
`lastSeenAt`. Índices em `userId` e `expiresAt`. Sessões expiradas são removidas
oportunisticamente no login.

### PasswordResetToken

`tokenHash` unique, `expiresAt` (1 hora), `usedAt`. Apenas um token ativo por usuário.

### AuditLog

`action`, `targetType`, `targetId`, `metadata` (JSON sem segredos), `ip`, `createdAt`.
Append-only pela aplicação. Eventos atuais: `auth.register`, `auth.login`,
`auth.login.failed`, `auth.login.blocked`, `auth.logout`, `auth.password_reset.requested`,
`auth.password_reset.completed`, `auth.password_changed`, `onboarding.completed`,
`onboarding.skipped`, `profile.updated`, `community.created`, `community_message.removed`,
`post.removed`, `comment.removed`, `report.created`, `report.reviewed`,
`organization.submitted`, `organization.reviewed`, `opportunity.published`,
`opportunity.closed`, `opportunity.reopened`, `opportunity.application.created`,
`opportunity.application.withdrawn`, `opportunity.hidden`, `opportunity.restored`,
`organization.document.uploaded`, `organization.document.removed`,
`organization.document.reviewed`, `ai.conversation.deleted`.

### Fase 2 — social

| Tabela | Campos principais | Regras |
| --- | --- | --- |
| `Follow` | `followerId`, `followingId` | único por par; índices nos dois lados |
| `Post` | `authorId`, `communityId?`, `kind`, `title?`, `body`, `area?`, `visibility`, `deletedAt?` | `kind`: POST/PROJECT/ACHIEVEMENT/QUESTION/MATERIAL/NEWS; exclusão lógica |
| `PostLike` | `postId`, `userId` | único por par |
| `Comment` | `postId`, `authorId`, `body`, `deletedAt?` | sem threads e sem marcação de pessoas |
| `SavedPost` | `postId`, `userId` | único por par; lista em `/salvos` |
| `Community` | `slug` unique, `name`, `description`, `rules?`, `area?`, `ownerId` | criação exige permissão `community.create` (professor/universidade) |
| `CommunityMember` | `communityId`, `userId`, `role` | único por par; dono entra como OWNER |
| `Notification` | `userId`, `actorId?`, `type`, `href?`, `preview?`, `readAt?` | tipos de interação social, comunidade, validação de competência e projeto |
| `NotificationPreference` | `likes`, `comments`, `follows`, `communities` | uma linha por usuário; padrão ligado |
| `Report` | `targetType`, `targetId`, `reason`, `details?`, `status`, `resolvedById?`, `resolutionNote?`, `resolvedAt?` | alvo POST/COMMENT/PROFILE/COMMUNITY/COMMUNITY_MESSAGE/OPPORTUNITY; status OPEN/RESOLVED/DISMISSED; uma denúncia aberta por pessoa e alvo |
| `CommunityMessage` | `communityId`, `authorId`, `body`, `deletedAt?`, `createdAt` | conversa única por comunidade; leitura restrita a membros; exclusão lógica por autoria/moderação |
| `CalendarEvent` | `userId`, `title`, `notes?`, `kind`, `startsAt`, `sourceType?`, `sourceId?` | agenda estritamente pessoal; `kind` EVENT/DEADLINE; `startsAt` guarda a hora de parede em UTC |

Publicações de comunidade não têm tabela própria: usam `Post.communityId` e são sempre
visíveis apenas para membros na Fase 2. As conversas usam `CommunityMessage`, também
restritas a membros.

### Fase 3 — desenvolvimento (entregue)

| Tabela | Campos principais | Regras |
| --- | --- | --- |
| `UserSkill` | `userId`, `skillKey`, `level`, `status`, `description?`, `validatedById?`, `validatedAt?` | catálogo em `lib/constants/skills.ts`; único por `(userId, skillKey)`; `status` SELF_DECLARED/VALIDATED; validação só por professor convidado |
| `SkillValidation` | `userSkillId`, `teacherId`, `requestedById`, `message?`, `status`, `note?`, `respondedAt?` | único por `(userSkillId, teacherId)`; status PENDING/APPROVED/DECLINED; convite exige competência própria e professor ativo; decisão exige o professor convidado |
| `SkillEvidence` | `userSkillId`, `title`, `url`, `kind` | comprovação por link; `kind` CERTIFICATE/COURSE/PROJECT/PUBLICATION/OTHER; URL absoluta http(s) validada; limite de 10 por competência; sem armazenamento de arquivo |
| `PortfolioItem` | `userId`, `kind`, `title`, `issuer?`, `completedAt?`, `url?`, `description?` | portfólio pessoal; `kind` COURSE/CERTIFICATE/ACHIEVEMENT; data-only em UTC; URL http(s) opcional; limite de 40 itens |
| `Project` | `ownerId`, `title`, `description`, `area?`, `status`, `completedAt?` | status OPEN/IN_PROGRESS/COMPLETED; criador é o único que conclui/exclui; tarefas e membros em cascata |
| `ProjectMember` | `projectId`, `userId`, `role`, `joinedAt` | único por par; criador entra como OWNER; adesão aberta até a conclusão |
| `ProjectTask` | `projectId`, `title`, `done`, `dueAt?`, `createdAt` | tarefas visíveis apenas a participantes; prazo data-only em UTC |
| `ProjectMilestone` | `projectId`, `title`, `description?`, `done`, `completedAt?`, `dueAt?`, `createdAt` | marcos visíveis apenas a participantes; prazo data-only em UTC; congelados após a conclusão |
| `ProjectFile` | `projectId`, `uploaderId`, `name`, `storedName`, `mimeType`, `size`, `createdAt` | anexo privado; bytes em bucket S3-compatível (`STORAGE_*`) ou, sem bucket, em `.data/project-files`; nome aleatório; download exige participação; limite de 25 por projeto e 10 MB por arquivo |
| `Resume` | `userId` unique, `objective?`, `includeContact`, `includeSkills`, `includePortfolio`, `includeProjects` | personalização do currículo; o documento em si não é persistido e é montado a partir de `Profile`, `UserSkill`, `PortfolioItem` e `Project` concluídos; uma linha por usuário |

O catálogo não é uma tabela: é uma lista curada e versionada no código. Assim o ambiente de
desenvolvimento e o de teste não dependem de seed para exibir opções válidas.

### Fase 4 — oportunidades (entregue nesta etapa)

| Tabela | Campos principais | Regras |
| --- | --- | --- |
| `Organization` | `ownerId` unique, `legalName`, `description`, `website?`, `city?`, `state?`, `status`, `reviewNote?`, `reviewedById?`, `reviewedAt?` | uma organização por conta de empresa/universidade; `status` PENDING/APPROVED/REJECTED; reenviar depois de recusada volta para PENDING; só `isPlatformAdmin` decide; toda decisão gera auditoria e notificação |
| `Opportunity` | `organizationId`, `createdById`, `title`, `description`, `category`, `modality`, `location?`, `requirements?`, `educationLevels` (JSON), `minAge?`, `maxAge?`, `deadline`, `status`, `hiddenAt?`, `hiddenReason?`, `hiddenById?` | `category` INTERNSHIP/SCHOLARSHIP/OLYMPIAD/COURSE/EVENT/PROGRAM; `modality` REMOTE/HYBRID/ONSITE; `status` PUBLISHED/CLOSED; publicação exige organização APPROVED; prazo data-only em UTC; elegibilidade por idade e escolaridade conferida no servidor; `hiddenAt` marca ocultação pela moderação sem apagar o anúncio nem as candidaturas |
| `SavedOpportunity` | `opportunityId`, `userId`, `createdAt` | único por par; lista privada em `/oportunidades/acompanhar` |
| `OpportunityApplication` | `opportunityId`, `userId`, `message?`, `status`, `createdAt`, `updatedAt` | único por par; `status` APPLIED/WITHDRAWN; candidatura cria `CalendarEvent` com `sourceType="OPPORTUNITY"` e `sourceId`; retirar remove o evento |
| `OrganizationDocument` | `organizationId`, `uploaderId`, `name`, `storedName`, `mimeType`, `size`, `status`, `reviewNote?`, `reviewedAt?` | comprovação privada da organização; `status` PENDING/APPROVED/REJECTED; bytes no mesmo bucket S3-compatível ou, sem bucket, em `.data/organization-documents`; nome aleatório; assinatura do arquivo conferida (PDF/PNG/JPG); 10 MB e 6 por organização; download exige dono ou `isPlatformAdmin` |

### Fase 5 — NEXA AI (núcleo entregue)

| Tabela | Campos principais | Regras |
| --- | --- | --- |
| `AiConversation` | `userId`, `title?`, `createdAt`, `updatedAt` | uma conversa pertence a uma conta; listada e apagada apenas pelo dono; o título é o começo da primeira mensagem |
| `AiMessage` | `conversationId`, `role`, `content`, `promptTokens?`, `completionTokens?`, `createdAt` | `role` USER/ASSISTANT; tokens são apenas o que o provedor reportou (nulo quando não há informação); o limite diário conta mensagens USER desde 00:00 UTC |

Não há tabela de consumo agregado: os totais do painel são calculados por `COUNT`/`SUM`
sobre `AiMessage`. Em PostgreSQL, isso pode virar uma view materializada se o volume exigir.
A chave e o modelo vêm do ambiente; nada de credencial no banco.

### Fase 4 — verificação em duas etapas (entregue nesta etapa)

| Tabela | Campos principais | Regras |
| --- | --- | --- |
| `UserMfa` | `userId` unique, `secretEncrypted`, `lastStep`, `enabledAt`, `lastUsedAt` | uma por conta; segredo TOTP cifrado com AES-256-GCM (chave derivada de `AUTH_SECRET`); `lastStep` é o maior contador aceito e bloqueia replay do mesmo código |
| `MfaRecoveryCode` | `userMfaId`, `codeHash` unique, `usedAt?` | 10 códigos por ativação; guarda só o hash com pepper; uso único; recriados apenas em nova ativação |
| `MfaChallenge` | `tokenHash` unique, `userId`, `purpose`, `pendingSecretEncrypted?`, `recoveryCodes?`, `verifiedAt?`, `attempts`, `expiresAt` | `purpose` VERIFY/ENROLL; token bruto só no cookie `httpOnly`; 10 minutos; no máximo 5 tentativas; a ativação usa `pendingSecretEncrypted` e mostra os códigos uma vez em `recoveryCodes`, apagados ao confirmar |

A verificação é da organização, não de cada anúncio. O selo público só aparece para
organizações APPROVED. Nenhuma candidatura é enviada por e-mail: o registro é interno e o
prazo entra no calendário pessoal. Um anúncio denunciado pode ser ocultado pela equipe:
sai da lista e do acesso direto de terceiros (404), mas a linha, as candidaturas e o motivo
permanecem para a organização e a moderação, e o anúncio pode ser restaurado.

## 2. Modelo planejado para as próximas fases

Nomes e relações são o contrato para as próximas fases; nenhuma dessas tabelas existe
ainda (e por isso a interface não as simula).

**Fase 3 — desenvolvimento**
`SkillEvidenceFile` (upload privado, tipo/tamanho e varredura),
`ProjectUpdate` (histórico de andamento),
`PortfolioAttachment` (upload privado ligado a um item do portfólio),
`Education`, `Experience`, `Goal`, `ResumeTemplate` (modelos adicionais).

**Fase 4 — restante de oportunidades**
`OpportunityQuestion` (perguntas da organização na candidatura). O núcleo
(`Organization`, `Opportunity`, `SavedOpportunity`, `OpportunityApplication`,
`OrganizationDocument`) já existe; prazos reaproveitam `CalendarEvent` com
`sourceType="OPPORTUNITY"`.

**Fase 5 — restante de IA**
`AiUsage(userId, day, tokensIn, tokensOut, requests)` apenas se for necessário agregar antes
que o volume justifique; hoje o painel soma `AiMessage`. Ferramentas estruturadas podem
gerar tabelas próprias quando existirem.

**Fase 6 — evolução**
`Subscription`, `PaymentEvent`, `ConsentRecord`, `DataRequest` (LGPD), `EmailToken`.

### Fase 6 — planos e assinaturas (entregue nesta etapa)

| Tabela | Campos principais | Regras |
| --- | --- | --- |
| `Plan` | `key` unique, `name`, `accountTypes` (JSON), `kind`, `priceCents`, `currency`, `period`, `priceOnRequest`, `isProvisional`, `isActive`, `features` (JSON), `limits` (JSON), `providerPriceId?` | catálogo de planos comerciais; valores provisórios e editáveis sem alterar código; `kind` FREE/PAID/INSTITUTIONAL/CUSTOM; preço em centavos |
| `Subscription` | `userId`, `planId`, `status`, `startedAt`, `currentPeriodEnd?`, `canceledAt?`, `provider?`, `providerSubscriptionId?`, `providerCustomerId?` | assinatura de uma conta a um plano; preparada para provedor de pagamentos (sem cobrança real); `status` ACTIVE/TRIALING/PAST_DUE/CANCELED/EXPIRED |

O campo `User.plan` ("FREE"/"PREMIUM") permanece para o limite diário da NEXA AI e é compatível com a chave do plano de estudante. A tabela `Plan` é a fonte de verdade para preços e recursos; a tabela `Subscription` registra a adesão quando o pagamento for ativado.

## 3. Convenções

- IDs `cuid()`; nunca sequenciais expostos.
- Todo dado pessoal tem finalidade declarada na política de privacidade.
- Datas em UTC; formatação em `pt-BR` apenas na interface.
- JSON continua em `String` mesmo em PostgreSQL: a forma é definida e validada com Zod em
  um único lugar. Migrar para `jsonb` é melhoria opcional, não requisito.
- Exclusão de usuário em cascata para sessões, tokens e perfil; `AuditLog` usa
  `onDelete: SetNull` para preservar o registro de segurança.

## 4. PostgreSQL (estado atual)

O provider é `postgresql` em todos os ambientes e a migração
`20261205120000_postgres_baseline` cria o schema do zero. O banco de desenvolvimento local
vem de `docker-compose.yml`; o de testes é um banco separado (`nexa_test`) recriado por
`tests/e2e/setup-db.cjs`; o de produção é o serviço gerenciado do Render, aplicado no build
com `prisma migrate deploy`.

Tipos nativos ainda não são usados: enums e listas continuam `String` validada no
servidor. Isso é intencional — a conversão para enum nativo, `jsonb` e `citext` pode ser
feita depois, migração a migração, sem tocar nas ações. Antes de um lançamento público ainda
faltam backup automático testado, pooling (`connection_limit`/PgBouncer) e
`sslmode=require` fora da rede do provedor.
