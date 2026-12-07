# Roadmap

Cada fase termina com verificação executada (typecheck, build e fluxos no navegador) e
limitações registradas. Nenhuma fase entrega conteúdo simulado.

## Fase 0 — Análise e planejamento ✅

Workspace inspecionado (vazio, Node 24, sem git), stack escolhida e justificada, modelo de
dados planejado, módulos e dependências definidos, integrações externas mapeadas.
Documentação: `README.md`, `knowledge.md`, `docs/*`.

## Fase 1 — Fundação ✅

**Entregue**

- Estrutura modular, TypeScript estrito.
- Banco (Prisma/SQLite) com migração e seed.
- Cadastro, login, logout, recuperação de senha, sessões revogáveis.
- RBAC por tipo de conta; rotas protegidas no servidor.
- Onboarding em três passos, perfil editável, privacidade por campo.
- Design system com tema claro/escuro persistido, responsivo, navegação desktop e mobile.
- Cabeçalhos de segurança, rate limiting, auditoria, proteção de menores.
- Páginas de estado honesto para os módulos futuros.

**Verificado** — typecheck e build limpos; fluxos no navegador: cadastro → onboarding →
perfil → privacidade → logout → login → recuperação → nova senha → tema; rotas protegidas
redirecionam; senha antiga rejeitada; auditoria registrada.

**Pendências conhecidas** — e-mail, CSP, rate limit distribuído, verificação de e-mail,
exclusão/exportação de conta, revisão jurídica.

## Fase 2 — Núcleo social ✅

**Entregue**

- Perfis públicos respeitando visibilidade por campo; perfil privado fora da busca e do
  acesso direto de terceiros.
- Feed com recomendação (interesses, quem a pessoa segue e suas comunidades) — não é apenas
  cronologia.
- Publicações: projeto, conquista, pergunta, material e notícia.
- Curtir, comentar (simples, sem threads), salvar, compartilhar o link, denunciar.
- Seguir perfis, com contagem de seguidores.
- Explorar com busca e filtros (pessoas, publicações, comunidades e área do conhecimento).
- Comunidades com regras, participação e publicações internas visíveis apenas a membros.
- Conversas de comunidade restritas a participantes, com remoção pela autoria, por quem
  administra a comunidade ou pela equipe NEXA, e denúncia para a moderação.
- Calendário privado de prazos e eventos, agrupado por mês, com criação e remoção.
- Notificações de curtida, comentário, seguidor, entrada em comunidade e remoção de
  mensagem, com preferências.
- Moderação básica: fila restrita à equipe, decisão com nota e registro de auditoria;
  remoção de publicações, comentários e mensagens por autor/moderação.

**Pendências conhecidas**

- Busca de instituições (depende dos perfis institucionais da Fase 4).

**Verificado** — typecheck e build limpos; suíte E2E permanente (Playwright, banco
`prisma/test.db`) aprovada em 29/11/2026, cobrindo três contas, publicar, curtir, comentar,
seguir, notificar, salvar, calendário, competências, denunciar, comunidade, conversas
moderadas, privacidade e moderação. Rode `npm run test:e2e` após mudanças nessas áreas.

**Critério de saída:** duas contas reais interagindo, denúncia gerando registro,
visibilidade respeitada em busca e feed, moderação básica funcional.

## Fase 3 — Desenvolvimento (em andamento)

**Entregue nesta etapa**

- Passaporte de competências: catálogo curado por área, nível, descrição opcional, edição
  do nível, remoção e visibilidade `skills` por perfil (padrão para membros, opção privada).
- Exibição das competências no perfil próprio e no perfil público, com os rótulos
  "Autodeclarada" e "Validada".
- Validação por professores convidados: convite do estudante a um professor ativo, fila em
  `/validacoes`, aceite ou recusa com observação, notificação para ambos os lados e
  auditoria. Aprovar registra `validatedBy`/`validatedAt` na competência e recusa outros
  convites pendentes para a mesma competência; mudar o nível reinicia as validações.

- Comprovação por link em cada competência: título, tipo (certificado, curso, projeto,
  publicação ou outra) e URL http(s) validada no servidor, com limite de 10 por competência.
  As comprovações aparecem no passaporte e no perfil público (respeitando a visibilidade
  `skills`) e são removíveis pela pessoa dona.
- Portfólio com cursos, certificados e conquistas: título, instituição, data, descrição e
  link opcionais, com limite de 40 itens e agrupamento por tipo em “Meu desenvolvimento”. O
  perfil público exibe o portfólio conforme a visibilidade `portfolio` (padrão para membros).
- Projetos colaborativos: criação por estudantes e professores, adesão aberta enquanto o
  projeto não está concluído, tarefas e marcos com prazo opcional restritos a participantes,
  conclusão e exclusão exclusivas do criador. Concluir registra `completedAt`, notifica os
  demais participantes e exibe o projeto no perfil público de todos, conforme a visibilidade
  `projects` (padrão para membros).
- Arquivos privados de projeto: tipos em lista fechada, 10 MB por arquivo e 25 por projeto,
  armazenados fora de `public/` com nome aleatório. Download apenas pela rota autenticada que
  confere participação (404 para quem não participa), com `attachment`, `nosniff` e
  `no-store`; remoção por quem enviou ou pelo criador. Sem varredura de malware nesta etapa.
- Gerador de currículo: prévia em `/curriculo`, objetivo editável e escolha das seções
  (contato, competências, portfólio e projetos concluídos). O PDF é gerado no servidor a
  partir dos dados reais, com várias páginas, e a rota só o entrega à sessão em
  `attachment`/`no-store`. Seções sem dados são omitidas; nada é inventado.

**Verificado** — `npm run typecheck` e `npm run test:e2e` aprovados em 29/11/2026, com o E2E
cobrindo convite, validação pelo professor, notificação, atribuição no perfil público,
  comprovação por link, portfólio com os três tipos, privacidade do portfólio, remoção em
  cascata do histórico, criação de projeto, adesão de outra conta, conclusão de tarefa e de
  marco, envio de arquivo, download pelo participante (404 para não participante), projeto
  concluído refletido nos perfis dos dois participantes e currículo personalizado baixado
  em PDF (401 sem sessão).

**Ainda nesta fase**

- Varredura de malware nos arquivos enviados (o armazenamento privado já existe).
- Metas e histórico acadêmico estruturado.
- Convites direcionados em projetos (a base com tarefas, marcos, arquivos, prazos e adesão
  aberta já existe).
- Modelos adicionais de currículo e histórico acadêmico estruturado.

**Critério de saída (parcial):** comprovação por link, projeto concluído refletido no perfil
de dois participantes e currículo exportado a partir de dados reais já estão cobertos.

## Fase 4 — Oportunidades ✅

**Entregue nesta etapa**

- Perfil institucional por conta de empresa/universidade, com envio para análise,
  aprovação ou recusa pela equipe em `/admin/organizacoes`, observação registrada,
  auditoria e notificação. Reenviar após recusa volta para a fila.
- Publicação apenas por organização aprovada, com categoria, modalidade, local,
  requisitos, escolaridade aceita, faixa de idade e prazo. Encerrar e reabrir o anúncio.
- Busca com filtros por termo, categoria, modalidade e escolaridade; salvar; painel com as
  candidaturas recebidas pela organização.
- Elegibilidade por idade (na data limite) e escolaridade conferida no servidor antes de
  gravar a candidatura; a interface apenas informa o motivo do bloqueio.
- Candidatura única por pessoa e oportunidade, com mensagem opcional, prazo criado no
  calendário pessoal e retirada que remove o evento do calendário.
- Acompanhamento privado de candidaturas e oportunidades salvas.
- Moderação individual de anúncios: denúncia de uma oportunidade pela fila já existente,
  ocultação pela equipe (sai da lista e do acesso de terceiros, sem apagar candidaturas),
  motivo visível para a organização, restauração, notificação e auditoria.
- Verificação em duas etapas (TOTP, RFC 6238), obrigatória para contas administrativas e
  institucionais: ativação guiada no primeiro acesso, código do app autenticador a cada
  entrada, códigos de recuperação de uso único exibidos uma única vez, segredo cifrado em
  repouso (AES-256-GCM), rejeição de replay do mesmo código e eventos de auditoria. Contas
  comuns podem ativar e desativar nas configurações (a desativação exige a senha).
- Diretório `/instituicoes` com busca por nome, descrição, cidade e estado, contagem de
  oportunidades em aberto e link para a lista filtrada por instituição.
- Recomendações personalizadas na lista de oportunidades, calculadas no servidor a partir
  de interesses, áreas do conhecimento, escolaridade e categorias de oportunidades salvas
  ou com candidatura. Oportunidades inelegíveis são descartadas antes da pontuação e cada
  sugestão exibe os motivos que a colocaram ali.
- Comprovação documental da organização: PDF/PNG/JPG de até 10 MB (máximo de 6), com
  conferência de assinatura do arquivo e armazenamento privado em
  `.data/organization-documents`. Download apenas pelo dono e pela equipe; conferência por
  documento com observação; remoção enquanto pendente; auditoria em cada operação. Sem
  varredura de malware nesta etapa, e a interface informa isso.

**Verificado** — typecheck e build limpos; suíte E2E com verificação de organização,
  aprovação administrativa, publicação, busca, recomendação com motivo, busca de
  instituições, envio e download privado de documento com conferência pela equipe,
  candidatura, prazo no calendário, visão da organização, retirada, bloqueio de faixa etária
  incompatível, denúncia, ocultação, restauração e notificação da organização; ativação
  obrigatória da verificação em duas etapas no primeiro acesso da conta institucional, código
  TOTP real, exibição dos códigos de recuperação e novo login com o segundo fator.

**Limitação registrada** — não há varredura de malware nos documentos de organização; o
  tipo é validado pela assinatura do arquivo e o acesso é privado, mas a análise de conteúdo
  fica para a Fase 6.

**Critério de saída:** organização publica somente após aprovação; oportunidade
incompatível com a idade é bloqueada no servidor; candidatura aparece no calendário. Os três
itens estão cobertos pelo fluxo entregue.

## Fase 5 — NEXA AI (núcleo entregue)

**Entregue nesta etapa**

- Provedor OpenAI-compatible configurado por ambiente (D-07), chave apenas no servidor;
  sem as três variáveis obrigatórias o chat fica desligado e a interface explica o motivo.
- Chat com streaming via `POST /api/ai/chat`, histórico de conversas por conta, título
  automático, exclusão de conversa pelo dono e mensagens persistidas.
- Contexto do perfil somente com autorização explícita na conversa (escolaridade,
  competências, portfólio, projetos); sem a opção marcada, nada do perfil é enviado.
- Limite diário por conta e limite por minuto aplicados no servidor, com contador visível;
  painel `/nexa-ai/uso` com mensagens, respostas, conversas e tokens reportados pelo
  provedor. Nenhum valor em dinheiro é inventado.
- Tratamento de erro, indisponibilidade e interrupção do streaming sem simular resposta.

**Ainda nesta fase**

- Ferramentas estruturadas do chat (ações sobre competências, projetos e currículo).
- Separação configurável entre gratuito e Premium, sem presumir preço — **entregue**: campo `plan` no modelo de conta, limite diário da NEXA AI configurável por plano (`AI_DAILY_MESSAGE_LIMIT` / `AI_PREMIUM_DAILY_MESSAGE_LIMIT`) e página Premium refletindo o plano da conta. Cobrança e preços permanecem pendentes (Fase 6).
- Medição de custo em moeda depende de preço do provedor, ainda não definido.

**Critério de saída:** resposta real transmitida de ponta a ponta (verificada no E2E com um
provedor compatível local); limite aplicado; consumo por conta mensurável em mensagens e
tokens; recurso desligado de forma transparente sem chave.

## Fase 6 — Evolução e lançamento

**Entregue (planos e preços)**

- Catálogo de planos no banco (`Plan`) com valores provisórios para estudantes, professores, empresas e universidades, incluindo periodicidade, recursos e limites; assinaturas preparadas (`Subscription`) com campos para provedor de pagamentos.
- Página `/planos` lista os planos por segmento lendo do banco; `/premium` exibe os planos de estudante com preços. Valores editáveis sem alterar código (Prisma Studio/SQL).
- Nenhuma cobrança real é realizada; `isProvisional` marca os valores como provisórios.

**Entregue (preparação de deploy)**

- PostgreSQL em todos os ambientes: baseline `20261205120000_postgres_baseline`, banco local
  por `docker-compose.yml` (com `nexa_test` separado) e `prisma migrate deploy` no build.
- `render.yaml` com serviço web + banco gerenciado, `AUTH_SECRET` gerado pelo provedor e
  variáveis sensíveis pedidas no painel; passo a passo em `docs/DEPLOY.md`.
- Anexos privados em bucket S3-compatível (R2, S3, B2, MinIO), com fallback para disco local
  em desenvolvimento, para arquivos de projeto e documentos de organização.

**Pendente**

- Premium com provedor de pagamentos (catálogo e assinaturas preparados; cobrança real pendente).
- E-mail transacional (recuperação, confirmação, verificação de responsável).
- LGPD operacional: exportação, exclusão, consentimentos, encarregado.
- CSP com nonce, rate limit distribuído, revisão de dependências.
- Acessibilidade (WCAG 2.2 AA), testes automatizados, acessibilidade mobile.
- Observabilidade: logs estruturados, métricas, alertas de erro e custo.
- Preparação de deploy com PostgreSQL, backups e plano de resposta a incidentes.
- Revisão jurídica e de segurança especializada antes de abrir ao público.

## Fora de escopo na primeira versão

Mensagens privadas individuais, trendings, respostas encadeadas em comentários, marcação
de pessoas em comentários, múltiplas reações além de "curtir".
