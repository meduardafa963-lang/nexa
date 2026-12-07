# Segurança e privacidade

A NEXA atende menores de idade. Segurança é requisito de arquitetura, não etapa final.

## 1. Modelo de ameaças (resumo)

| Ameaça | Superfície | Mitigação atual |
| --- | --- | --- |
| Roubo de credenciais por força bruta | `/entrar` | bcrypt custo 12, rate limit por IP e por e-mail, mensagem genérica, tempo de resposta equalizado |
| Sequestro de sessão | cookie | `httpOnly`, `SameSite=Lax`, `Secure` em produção, token 256 bits, hash no banco, expiração |
| Escalada de privilégio | tipo de conta | tipo vem do banco, RBAC no servidor, `isPlatformAdmin` inalterável pela aplicação |
| Enumeração de contas | cadastro/recuperação | recuperação sempre responde de forma genérica; cadastro informa duplicidade por necessidade de UX |
| CSRF | Server Actions | verificação de origem do Next + cookies `SameSite=Lax` |
| Injeção | consultas | Prisma parametriza; nenhuma query crua com entrada de usuário |
| XSS | publicações, comentários, perfis | React escapa por padrão; texto renderizado como texto puro, sem HTML/Markdown; nenhum `dangerouslySetInnerHTML` com dado de usuário (o único uso é o script de tema, constante) |
| Abuso de automação | cadastro/login e ações sociais | rate limit em memória nas rotas e ações sensíveis |
| Denúncia em massa / duplicada | moderação | limite de 5 denúncias/5min por conta e uma denúncia aberta por pessoa e alvo |
| Acesso indevido à moderação | `/moderacao` | `isPlatformAdmin` verificado no servidor; conta comum recebe 404 |
| Vazamento da agenda pessoal | `/calendario` | consultas e exclusão filtram pelo `userId` da sessão; não há agenda pública |
| Abuso em conversas de comunidade | mensagens | só membros leem e escrevem; limite de 20 mensagens/min; remoção lógica por autoria/moderação |
| Vazamento de segredos | cliente | chaves apenas em variáveis de ambiente no servidor; `server-only` em `lib/auth` |
| Reuso de link de recuperação | e-mail | token de uso único, hash no banco, 1 hora, invalidação dos anteriores |
| Roubo de senha de conta administrativa/institucional | `/entrar` | segundo fator TOTP obrigatório; nenhuma sessão é criada antes da verificação; 5 tentativas por desafio; código não pode ser reutilizado |
| Vazamento de documento institucional | upload privado | armazenamento fora de `public/`, nome aleatório, download só para o dono e a equipe, 404 para terceiros, `attachment` + `no-store` |
| Abuso de IA / custo | `/api/ai/chat` | sessão e `ai.use` no servidor, limite diário por conta, limite por minuto, chave só no servidor, contexto do perfil apenas com opt-in |
| Clickjacking / sniffing | headers | `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, HSTS |

## 2. Controles implementados

- Senhas com bcrypt (custo 12) e política mínima de 8 caracteres, letra e número.
- Sessões e tokens de redefinição guardados apenas como `SHA-256(AUTH_SECRET:token)`.
- `requireUser()` em todas as rotas autenticadas e em toda Server Action sensível.
- Validação Zod no servidor para cada campo, com limites de tamanho.
- Auditoria de eventos de autenticação e de alteração de dados, com IP.
- Rate limit: login 15/5min por IP e 6/10min por conta; cadastro 8/h; recuperação 6/h por
  IP e 10/h na confirmação; publicações 8/min; comentários 15/min; denúncias 5/5min;
  criação de comunidades 3/10min.
- Visibilidade aplicada no servidor: feed, post individual, perfil e busca usam a mesma
  regra de `lib/social.ts`; publicações de comunidade só aparecem para membros.
- Moderação: fila apenas para `isPlatformAdmin`, decisão com nota, `resolvedById`/`resolvedAt`
  e evento `report.reviewed` na auditoria; remoção de publicação/comentário/mensagem usa
  exclusão lógica e gera `post.removed`, `comment.removed` ou `community_message.removed`.
- Verificação em duas etapas (TOTP): obrigatória para `isPlatformAdmin`, `COMPANY` e
  `UNIVERSITY` — a exigência é conferida no login, no servidor, e uma conta que ainda não
  ativou recebe a tela de ativação antes de qualquer sessão. O segredo TOTP é guardado
  cifrado com AES-256-GCM (chave derivada de `AUTH_SECRET`), o último contador aceito é
  registrado para impedir replay, e os códigos de recuperação existem apenas como hash
  (pepper `AUTH_SECRET`) e são consumidos no primeiro uso. O desafio vive em cookie
  `httpOnly` de 10 minutos, com no máximo 5 tentativas, e cada falha gera auditoria.
- Anúncios denunciados: só a equipe oculta ou restaura (eventos `opportunity.hidden` e
  `opportunity.restored`); o anúncio oculto retorna 404 para terceiros e some da busca, mas
  a organização e a moderação continuam vendo o registro, o motivo e as candidaturas.
- Documentos de organização: o upload exige `opportunity.publish` e uma organização já
  cadastrada; o servidor limita a 6 documentos e 10 MB, aceita apenas PDF/PNG/JPG e confere
  a assinatura do arquivo (um executável renomeado é recusado). Os bytes ficam em bucket
  S3-compatível privado com nome aleatório ou, sem bucket configurado, em
  `.data/organization-documents` fora de `public/`. O download em
  `/api/organizacoes/documentos/[id]` exige sessão e só permite o dono da organização ou
  `isPlatformAdmin`; qualquer outra conta recebe 404. A remoção é restrita ao dono e a
  documentos ainda pendentes; cada operação gera auditoria.
- NEXA AI: a chave existe só no ambiente do servidor e nunca é enviada ao navegador. O
  Route Handler exige sessão e `ai.use`, valida a mensagem com Zod, aplica limite de 8
  mensagens/minuto e o limite diário antes de chamar o provedor. A conversa pertence à conta
  (consulta e exclusão filtram por `userId`), o contexto do perfil só é montado quando a
  pessoa marca a opção e a resposta é gravada pelo servidor. Erros do provedor são
  convertidos em mensagem genérica, sem ecoar corpo de resposta nem credencial; uma falha no
  meio do streaming interrompe o texto e informa isso, em vez de inventar continuação.
- Conversas de comunidade: associação verificada no servidor antes de listar ou gravar;
  remoção permitida à autoria, ao dono/moderador e à equipe NEXA, com aviso à autoria.
- Calendário: cada item pertence a uma conta; a exclusão usa `deleteMany({ id, userId })`,
  então um id de outra pessoa não remove nada.
- Competências: a exibição no perfil público respeita a visibilidade `skills` (padrão para
  membros); o servidor monta a projeção e o cliente não recebe o que está restrito.
  Competências autodeclaradas nunca aparecem como validadas.
- Validação de competências: o convite verifica no servidor que a competência pertence à
  pessoa autenticada e que o convidado é professor ativo; a decisão exige a permissão
  `competency.validate`, ser o professor convidado e o status `PENDING`. O status
  `VALIDATED` e `validatedById` são gravados pela ação, nunca aceitos do formulário;
  cada convite/decisão gera `AuditLog` (`skill.validation.*`) e notificação.
- Comprovações de competência são links, não arquivos: o servidor exige URL absoluta
  `http(s)` e limita a 10 por competência; a remoção usa `deleteMany` filtrado pelo dono da
  competência. A exibição pública reaproveita a visibilidade `skills` e abre o link em nova aba
  com `rel="noopener noreferrer"`. Nenhum arquivo é enviado ou armazenado nesta etapa.
- Portfólio: cada item é gravado com `userId` da sessão e a remoção usa
  `deleteMany({ id, userId })`. A exibição no perfil público exige a visibilidade `portfolio`
  diferente de privada; datas são normalizadas em UTC e links aceitam apenas `http(s)`.
  O limite de 40 itens por conta é verificado no servidor.
- Projetos: criar exige `project.create` e aderir exige `project.join`, sempre revalidados no
  servidor. A página do projeto é visível a contas autenticadas, mas tarefas, marcos e
  arquivos só são enviados a participantes. Concluir, excluir e remover participantes exigem
  ser o criador; ações de tarefa e de marco exigem participação. O status e `completedAt` são
  gravados pela ação, nunca aceitos do formulário. Concluir notifica os demais participantes e
  a exibição no perfil público respeita a visibilidade `projects`.
- Arquivos de projeto: bytes são gravados em bucket S3-compatível privado ou, sem bucket,
  fora de `public/` em `.data/project-files`, com nome aleatório sem entrada do usuário; a
  extensão (lista fechada) define o tipo e o arquivo
  não é servido publicamente. O download passa por `app/api/projetos/[id]/arquivos/[fileId]`,
  que exige sessão e participação e responde 404 para quem não participa (nem confirma a
  existência do id). A resposta usa `Content-Disposition: attachment`, `nosniff` e
  `Cache-Control: private, no-store`. O limite é de 10 MB por arquivo e 25 por projeto,
  verificado no servidor; remover exige ser quem enviou ou o criador. O conteúdo não passa
  por varredura de malware, e isso é dito na interface.
- Currículo em PDF: a rota não aceita id; gera apenas o documento da sessão. A resposta é
  `application/pdf` com `Content-Disposition: attachment`, `nosniff` e
  `Cache-Control: private, no-store`; sem sessão responde 401. Textos livres passam por
  sanitização de caracteres antes de entrar no PDF.
- Erros de servidor não expõem detalhes ao usuário final (mensagem genérica + log).
- Cookies de tema apenas em `localStorage` (não são dado sensível).
- Proteção de menores: idade mínima validada no servidor, ciência do responsável,
  visibilidade restrita por padrão, ausência de mensagens privadas individuais.
- Cabeçalhos de segurança em `next.config.ts`; `poweredByHeader: false`.

## 3. Limitações conhecidas (bloqueadores de lançamento)

1. **CSP por nonce ainda não existe.** Requer a camada de proxy/route handler e revisão das
   origens de fontes e scripts. Próxima fase: Fase 6.
2. **Rate limit em memória.** Per-instance; reiniciar zera. Migrar para Redis/Upstash com
   contadores compartilhados antes de escalar.
3. **E-mail não implementado.** Recuperação de senha depende do log do servidor ou de
   `EXPOSE_RESET_LINK` (apenas dev). Confirmação de conta e verificação de responsável
   também dependem disso.
4. **Sem verificação de e-mail.** `emailVerifiedAt` existe no modelo, não é preenchido.
5. **MFA apenas por app autenticador (TOTP).** Não há SMS, e-mail como segundo fator nem
   chave física (WebAuthn/passkeys). Quem perde o aparelho depende dos códigos de
   recuperação; não há fluxo automático de redefinição com a equipe. `AUTH_SECRET` passa a
   proteger também o segredo TOTP, então trocá-lo exige reativação das contas.
6. **Sem exclusão/exportação de conta.** Direitos LGPD ainda não operacionalizados.
7. **Moderação básica, não completa.** Existem fila de denúncias com decisão auditada e
   remoção por autoria/dono/moderador da comunidade, mas ainda faltam suspensão automática,
   revisão proativa e histórico público de decisões.
8. **Antivírus/scanner de upload** não existe para arquivos privados de projeto nem para
   documentos de organização: tipo/assinatura, tamanho e armazenamento privado são
   validados, mas a varredura de conteúdo fica pendente.
9. **Sem CAPTCHA.** Rate limit cobre o caso básico; avaliar em caso de abuso distribuído.
10. **Revisão jurídica pendente.** Termos e política são minutas técnicas.
11. **NEXA AI sem ferramentas e sem contrato de operador.** O chat envia o texto da
    conversa (e o contexto do perfil, se autorizado) ao provedor configurado; o contrato de
    tratamento de dados com esse operador e a política de retenção ainda precisam ser
    formalizados. Não há ferramentas que alterem dados nem medição de custo em moeda; a
    separação configurável entre gratuito e Premium já está preparada (limite diário por
    plano), sem cobrança nem preços definidos.

## 4. LGPD

- **Minimização:** coletamos apenas nome, e-mail, senha (hash), data de nascimento e o que
  a pessoa escolhe preencher.
- **Finalidade:** operação da conta, adequação de oportunidades à idade/escolaridade,
  segurança e obrigações legais.
- **Transparência:** cada campo tem visibilidade explícita; nada é público por padrão.
- **Segurança:** controles da seção 2.
- **Não venda de dados:** nenhum plano prevê venda ou cessão comercial de dados pessoais.
- **Operadores:** provedor de IA e de e-mail atuarão como operadores, com escopo limitado e
  contrato; contexto do perfil só na IA com autorização.
- **Direitos:** confirmação, acesso, correção, portabilidade, eliminação. Implementação
  operacional na Fase 6, com canal e encarregado publicados antes do lançamento.
- **Incidentes:** plano de resposta, registro e comunicação à ANPD e aos titulares.

## 5. Menores de idade

- Idade mínima 10 anos.
- Abaixo de 18: declaração de ciência do responsável registrada com data/hora; confirmação
  real por e-mail é pendência da Fase 6.
- Visibilidade inicial restrita; localização privada.
- Sem contato privado individual — conversas apenas em comunidades públicas moderadas.
- Oportunidades com restrição de idade/escolaridade são filtradas no servidor antes de
  gravar a candidatura; a interface apenas repete o motivo.
- Candidaturas mostram à organização somente nome público e a mensagem escrita pela pessoa;
  a NEXA não envia currículo, e-mail nem telefone.
- Dados de menores não serão usados para publicidade comportamental.

## 6. Segredos e ambientes

- `.env` no `.gitignore`; apenas `.env.example` versionado, sem valores reais.
- `AUTH_SECRET` deve ser aleatório (32 bytes) e diferente por ambiente. Em produção sua
  ausência causa erro explícito em `hashToken`.
- Chaves de IA e e-mail nunca em `NEXT_PUBLIC_*`.
- Rotação: gerar novo `AUTH_SECRET` invalida todas as sessões e tokens pendentes — é o
  procedimento de emergência documentado.

## 7. Resposta a incidentes (procedimento mínimo)

1. Revogar todas as sessões afetadas (`Session.revokedAt`) e, se necessário, trocar
   `AUTH_SECRET`.
2. Preservar `AuditLog` e logs de servidor.
3. Avaliar escopo de dados pessoais e risco aos titulares.
4. Comunicar conforme LGPD/ANPD com apoio jurídico.
5. Corrigir a causa e registrar a decisão em `docs/DECISIONS.md`.
