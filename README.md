# NEXA

**Conecte-se ao seu futuro.**

Plataforma de desenvolvimento acadêmico e profissional que conecta estudantes, professores,
empresas e universidades. Reúne perfil acadêmico, competências, projetos colaborativos,
comunidades, oportunidades e inteligência artificial em uma experiência única.

> **Estado atual: Fases 1 a 4 entregues; Fase 5 iniciada.**
> Autenticação, permissões, design system, onboarding, perfil, feed, publicações, comunidades,
> conversas, calendário, notificações, moderação básica e passaporte de competências com
> validação por professores convidados, comprovações por link, portfólio com cursos,
> certificados e conquistas, projetos colaborativos com tarefas, marcos, arquivos privados
> e conclusão registrada no perfil dos participantes, gerador de currículo com exportação
> em PDF, oportunidades (verificação de organização, publicação, busca, recomendações,
> salvar, candidatura com elegibilidade no servidor, moderação de anúncios, diretório de
> instituições e comprovação documental privada), verificação em duas etapas por app
> autenticador e chat da NEXA AI com streaming e limite diário (quando o provedor está
> configurado no servidor) são funcionais. A separação entre gratuito e Premium (limite
> diário da NEXA AI por plano) já está preparada, mas a cobrança e os preços ainda não
> existem — e a interface **informa isso explicitamente** em vez de simular uma
> assinatura.

---

## Stack

| Camada | Tecnologia | Motivo resumido |
| --- | --- | --- |
| Framework | Next.js 16 (App Router) + React 19 | Server Components, Server Actions e proteção de rota no servidor em um só runtime |
| Linguagem | TypeScript 5.9 (strict, `noUncheckedIndexedAccess`) | Erros de autorização e de dados aparecem em tempo de compilação |
| Estilo | Tailwind CSS v4 com tokens CSS | Design system com tema claro/escuro sem CSS duplicado |
| Banco | Prisma + PostgreSQL (todos os ambientes) | Mesmo dialeto em dev, teste e produção; migrações versionadas |
| Autenticação | Sessões opacas no banco + bcrypt (custo 12) | Revogação real de sessão, sem JWT de longa duração no cliente |
| Validação | Zod | Regras únicas compartilhadas entre formulário e servidor |
| Ícones | lucide-react | Conjunto simples e consistente (sem emojis como ícones) |

Decisões e alternativas descartadas: [`docs/DECISIONS.md`](docs/DECISIONS.md).

---

## Como rodar

```bash
docker compose up -d        # PostgreSQL local (cria nexa e nexa_test)
npm install                 # dependências
cp .env.example .env        # configuração local (sem segredos reais)
npx prisma migrate dev      # cria o schema e aplica as migrações
npm run db:seed             # (opcional) contas de demonstração
npm run dev                 # http://localhost:3000
```

Contas criadas pelo seed (senha `NexaDemo2026`, **apenas desenvolvimento**):

| E-mail | Tipo de conta |
| --- | --- |
| `estudante@nexa.local` | Estudante |
| `professor@nexa.local` | Professor |
| `empresa@nexa.local` | Empresa |
| `universidade@nexa.local` | Universidade |

### Scripts

| Comando | Função |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` / `npm start` | Build e execução em produção |
| `npm run typecheck` | Verificação de tipos (`tsc --noEmit`) |
| `npm run db:migrate` | Cria/aplica migrações |
| `npm run db:seed` | Contas de demonstração |
| `npm run db:studio` | Prisma Studio |
| `npm run test:e2e` | Suíte E2E (Playwright) com banco de teste isolado |

A suíte E2E sobe o build de produção na porta 3105, recria um PostgreSQL de teste
(`nexa_test`, por padrão o do `docker-compose.yml`) e executa os fluxos social e de
oportunidades com três contas. Requer Google Chrome instalado (canal `chrome`). Nunca toca
no banco de desenvolvimento.

### Deploy

O caminho padrão é o Render: `render.yaml` cria o serviço web e o PostgreSQL gerenciado, e
o build aplica as migrações antes de compilar. Passo a passo, variáveis obrigatórias e
limitações em [`docs/DEPLOY.md`](docs/DEPLOY.md).

---

## Estrutura

```
app/
  (auth)/            entrar, cadastro, recuperar-senha, redefinir-senha
  (app)/             área autenticada (inicio, explorar, publicacao/[id], pessoas/[id],
                     comunidades, comunidades/[slug], projetos, projetos/[id], calendario,
                     salvos, notificacoes, moderacao, perfil, configuracoes, oportunidades,
                     oportunidades/[id], oportunidades/gerenciar, oportunidades/acompanhar,
                     instituicoes, admin/organizacoes, desenvolvimento, nexa-ai,
                     nexa-ai/uso, premium)
  api/               currículo em PDF, arquivos privados de projeto e
                     documentos privados de organização, chat da NEXA AI
  actions/           Server Actions (auth, perfil, onboarding, social, communities,
                     notifications, moderation, calendar, skills, skill-validations,
                     portfolio, projects, opportunities, organization-documents, ai)
  boas-vindas/       onboarding em três passos
  legal/, ajuda/     páginas públicas
components/
  ui/                design system (botões, campos, cards, badges, alertas…)
  app/               shell, sidebar, navegação, cabeçalhos, estados de fase
  settings/          formulários de conta, senha, privacidade e notificações
  profile/           edição de perfil
  social/            composer, card, comentários, curtir/salvar/compartilhar/denunciar
  community/         criação de comunidade e composer de mensagens
  calendar/          formulário de prazo/evento
  skills/            formulários de competência, comprovação e validação por professor
  portfolio/         formulário de curso, certificado e conquista
  projects/          criação de projeto, tarefa, marco e envio de arquivo
  opportunities/     verificação de organização, documentos, publicação, candidatura e revisão admin
  ai/                chat com streaming, histórico e controles de envio
  moderation/        decisão sobre denúncia
lib/
  auth/              sessão, senha, rate limit, auditoria, TOTP/MFA
  validation/        schemas Zod (auth, perfil, social, oportunidades, IA)
  constants/         vocabulário do domínio (domínio, social, calendário, competências)
  social.ts          feed, visibilidade, perfis públicos, slugs de comunidade
  notify.ts          criação de notificação respeitando preferências
  profile.ts         leitura, completude e privacidade do perfil
  opportunities.ts   elegibilidade por idade/escolaridade e datas de prazo
  opportunities-recommendations.ts  recomendação explicável a partir do perfil
  ai/                configuração por ambiente, provedor OpenAI-compatible, contexto e uso
  rbac.ts            mapa de permissões por tipo de conta
prisma/              schema, migrações, seed
tests/e2e/           suíte Playwright + preparação do banco de teste
docs/                arquitetura, banco, segurança, roadmap, decisões, design system
```

---

## O que funciona hoje

- Cadastro com e-mail e senha, escolha de tipo de conta e proteção de menores.
- Login, logout, recuperação de senha com token de uso único (1 hora).
- Sessões persistidas no banco, revogáveis; troca de senha encerra outras sessões.
- Rotas protegidas no servidor (`requireUser`) — não no cliente.
- Onboarding em três passos, com opção de pular.
- Perfil acadêmico editável com visibilidade por campo.
- Configurações: tema (claro/escuro/sistema), nome, senha, privacidade e notificações.
- Tema persistido sem flash na primeira pintura.
- Rate limiting em login, cadastro, recuperação, publicações, comentários, denúncias e
  criação de comunidades.
- Registro de auditoria para eventos de segurança e de conteúdo.
- Feed com recomendação por interesses, quem você segue e suas comunidades.
- Publicações em cinco tipos (projeto, conquista, pergunta, material, notícia), com curtir,
  comentar, salvar, compartilhar o link e denunciar.
- Explorar com busca e filtros por aba (pessoas, publicações, comunidades) e área do
  conhecimento.
- Perfis públicos que respeitam a visibilidade por campo; perfil privado fica fora da busca
  e do acesso direto de terceiros.
- Seguir perfis, com contagem de seguidores.
- Notificações de curtida, comentário, novo seguidor e entrada em comunidade, com
  preferências e marcação de leitura.
- Comunidades criadas por professores e universidades, com regras, participação e
  publicações internas visíveis apenas a membros.
- Conversas de comunidade restritas a participantes, com remoção pela pessoa autora, por
  quem administra a comunidade ou pela equipe NEXA, e denúncia para a moderação.
- Calendário privado de prazos e eventos, agrupado por mês, com criação e remoção.
- Passaporte de competências: catálogo por área, nível, descrição opcional, edição do
  nível, remoção e visibilidade própria no perfil.
- Validação por professores convidados: o estudante convida um professor ativo, o professor
  aceita ou recusa em `/validacoes` com observação, e a competência passa a “Validada” com o
  nome de quem validou no perfil. Mudar o nível reinicia as validações.
- Comprovação por link: cada competência aceita até 10 comprovações com título, tipo
  (certificado, curso, projeto, publicação ou outra) e URL http(s), exibidas no passaporte e
  no perfil público e removíveis pela pessoa dona. Arquivos não são aceitos nem armazenados.
- Portfólio com cursos, certificados e conquistas: título, instituição, data, descrição e
  link opcionais, agrupados por tipo em “Meu desenvolvimento” e exibidos no perfil público
  conforme a visibilidade “Portfólio” (padrão para membros). A pessoa dona adiciona e remove.
- Projetos colaborativos: estudantes e professores criam projetos com área e descrição;
  qualquer conta autenticada pode aderir enquanto o projeto não está concluído. Tarefas e
  marcos com prazo opcional ficam visíveis apenas para participantes e podem ser marcados
  como concluídos. Arquivos (PDF, imagens, texto, planilhas, apresentações e ZIP; até 10 MB,
  25 por projeto) são privados e baixados por uma rota autenticada que exige participação;
  não há varredura de malware e a interface avisa. Só quem criou conclui ou exclui o projeto;
  a conclusão aparece na seção “Projetos concluídos” do perfil público de todos os
  participantes, conforme a visibilidade “Projetos concluídos” (padrão para membros).
- Currículo gerado a partir de dados reais: objetivo editável, escolha das seções (contato,
  competências, portfólio e projetos concluídos) e exportação em PDF montada no servidor.
  Seções sem dados são omitidas e nenhuma experiência é inventada.
- Oportunidades: empresas e universidades enviam a organização para verificação; só
  organizações aprovadas publicam. Busca com filtros por categoria, modalidade e
  escolaridade, salvar, candidatura com elegibilidade de idade/escolaridade conferida no
  servidor e prazo adicionado ao calendário, além da fila administrativa de aprovação.
  Anúncios denunciados podem ser ocultados pela moderação (com motivo, notificação ao dono e
  restauração), sem apagar candidaturas.
- Diretório de instituições verificadas com busca por nome, descrição, cidade ou estado;
  cada instituição mostra quantas oportunidades tem em aberto e leva à lista filtrada.
- Recomendações personalizadas na página de oportunidades, calculadas no servidor a partir
  dos interesses, áreas, escolaridade e histórico de salvos/candidaturas. Cada sugestão
  mostra o motivo; oportunidades inelegíveis nunca são recomendadas.
- Comprovação documental da organização: upload privado de PDF/PNG/JPG (até 10 MB, 6
  documentos), com conferência de assinatura do arquivo, download apenas pelo dono e pela
  equipe, decisão por documento com observação e remoção enquanto pendente. Sem varredura
  de malware, e a interface diz isso.
- NEXA AI: chat com streaming real via provedor OpenAI-compatible configurado por ambiente,
  histórico de conversas por conta, opção explícita de incluir dados do perfil, limite
  diário e por minuto aplicados no servidor, painel de consumo (mensagens e tokens
  informados pelo provedor) e desligamento transparente sem chave.
- Moderação básica: fila de denúncias restrita à equipe, decisão com nota registrada em
  auditoria.
- Suíte E2E permanente cobrindo autenticação de três contas, interações sociais, calendário,
  competências com validação por professor e comprovação por link, portfólio, projetos
  colaborativos com marcos e arquivos privados, currículo em PDF, conversas, privacidade,
  moderação, o fluxo de oportunidades (verificação, publicação, candidatura, retirada,
  denúncia e ocultação/restauração de anúncio) e a ativação/entrada com verificação em duas
  etapas (TOTP real, códigos de recuperação exibidos uma vez).
- Páginas de fase com estado honesto para o que ainda não foi construído.

## O que ainda não existe

Varredura de malware nos uploads, ferramentas especializadas da IA, histórico acadêmico
estruturado, Premium, e-mail transacional e CSP por nonce. Ver
[`docs/ROADMAP.md`](docs/ROADMAP.md).

---

## Configuração externa necessária

| Recurso | Situação | Variável |
| --- | --- | --- |
| Provedor de IA (NEXA AI) | Obrigatório para o chat; sem as três variáveis o recurso fica desligado de forma explícita | `AI_API_KEY`, `AI_BASE_URL`, `AI_MODEL`, `AI_DAILY_MESSAGE_LIMIT` |
| Envio de e-mail (recuperação de senha) | Não implementado; sem provedor o link é registrado no log do servidor | `EMAIL_API_KEY`, `EMAIL_FROM` |
| Banco PostgreSQL | Necessário em todos os ambientes; local via `docker-compose.yml`, produção via Render | `DATABASE_URL` |
| Bucket S3-compatível | Necessário para anexos privados em produção (sem ele, os arquivos ficam no disco local e somem no deploy) | `STORAGE_BUCKET`, `STORAGE_ENDPOINT`, `STORAGE_REGION`, `STORAGE_ACCESS_KEY_ID`, `STORAGE_SECRET_ACCESS_KEY` |

`EXPOSE_RESET_LINK="true"` apenas em desenvolvimento/demonstração: exibe o link de
redefinição na tela quando não há e-mail configurado. Nunca use em produção.

---

## Segurança e privacidade

Resumo: senhas com bcrypt, tokens de sessão e de redefinição armazenados apenas como
hash SHA-256, verificação em duas etapas (TOTP) obrigatória para contas administrativas e
institucionais, autorização no servidor, validação de entrada com Zod, cabeçalhos de
segurança, rate limiting e trilha de auditoria. A plataforma atende menores de idade e
não possui mensagens privadas individuais.

Leia [`docs/SECURITY.md`](docs/SECURITY.md) antes de qualquer implantação pública. O
lançamento depende de revisão jurídica e de segurança especializada.
