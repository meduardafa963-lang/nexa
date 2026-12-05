# Design system

Estética: minimalista e sofisticada. Espaço em branco generoso, hierarquia clara, poucos
elementos decorativos. Nada de gradientes fortes, sombras pesadas, bordas em tudo ou emojis.

## 1. Princípios

1. **Conteúdo primeiro.** Cor e ornamento não competem com o texto.
2. **Uma ação primária por área.** Botões secundários são discretos.
3. **Silêncio visual.** Cartões só quando agrupam informação; sem card dentro de card.
4. **Previsibilidade.** Mesmos componentes, mesmos estados, mesmos espaçamentos.
5. **Honestidade.** Estados vazios explicam o que falta, sem dados de exemplo.

## 2. Cor

Tokens semânticos definidos em `app/globals.css` (`:root` e `.dark`), expostos ao Tailwind
via `@theme inline`. Componentes usam apenas tokens.

| Token | Claro | Escuro | Uso |
| --- | --- | --- | --- |
| `canvas` | `#FEFEFF` | `#0C0918` | fundo da página |
| `surface` | `#FFFFFF` | `#141024` | cartões, menus |
| `surface-muted` | `#F7F5FC` | `#1A1530` | blocos secundários |
| `surface-strong` | `#EFEBF9` | `#221B3B` | trilhas de progresso, chips |
| `line` / `line-strong` | `#E8E3F3` / `#D6CFE8` | `#2A2344` / `#3A3160` | divisórias e bordas |
| `ink` / `ink-soft` / `ink-faint` | `#160C3D` / `#5B5578` / `#8B85A3` | `#F5F2FF` / `#B4ADCC` / `#847DA3` | texto |
| `primary` | `#504D9C` | `#A79BF0` | ações primárias |
| `primary-soft` | `#EDE9FB` | `#241D3F` | estado ativo, destaque discreto |
| `accent` | `#AA5DC6` | `#C77DE0` | realces pontuais |
| `info` / `success` / `warning` / `danger` | `#195699` / `#1F7A5A` / `#A15C0A` / `#B3261E` | tons claros equivalentes | estados |

Regras: máximo de um tom de destaque por tela; `primary` só em ação principal e estado
ativo; nunca texto colorido sobre cor de mesmo matiz.

## 3. Tipografia

- **Display:** Instrument Serif (400) — títulos `h1`/`h2` e números de destaque.
- **Texto:** Manrope (400–600) — interface, corpo, rótulos.
- Escala: `h1` 2–4.1rem (display, `tracking` negativo leve), `h2` 1.5–2.4rem, corpo 13–15.5px,
  rótulos 11–13px, micro-rótulos 10.5px com `tracking` 0.1em e maiúsculas.
- Entrelinha 1.5–1.7 no corpo; títulos 1.02–1.15.
- Nunca justificar texto; largura de leitura ≤ 65 caracteres.

## 4. Espaçamento e forma

- Grade base 4px; seções com 20–28px internos, 48–80px entre blocos.
- Raio: cartões `1.125rem` (`rounded-card`), botões e campos `0.625rem`, avatares círculo.
- Borda padrão `1px solid line`; sombras só em sobreposições (drawer, popover).
- Container principal: `max-w-6xl`; leitura: `max-w-3xl`.

## 5. Componentes (`components/ui`)

| Componente | Variantes / observações |
| --- | --- |
| `Button` | primary, secondary, ghost, danger; sm/md/lg; `buttonStyles()` para links |
| `SubmitButton` | usa `useFormStatus`; desabilita e mostra progresso real |
| `Field` | rótulo, opcional, dica ou erro (nunca os dois), `aria-describedby` |
| `Input`, `Textarea`, `Select` | estado `aria-invalid` visível |
| `Card` (+ Header/Title/Description/Content/Footer) | agrupamento, sem aninhamento |
| `Badge` | neutral, brand, accent, success, warning, danger |
| `Alert` | info, success, warning, danger; `role` adequado |
| `Avatar` | iniciais, cor determinística pelo nome |
| `Progress` | barra 1.5px com `aria-valuenow` |
| `EmptyState` | ícone, título, descrição, ação opcional |
| `TagPicker` | seleção múltipla com limite e contador |

Composições de produto: `components/app` (shell, navegação, cabeçalho de página, cartão de
fase), `components/settings`, `components/profile`.

## 6. Layout

- **Desktop:** sidebar fixa de 264px, conteúdo central, painel auxiliar opcional à direita.
- **Mobile:** barra superior, navegação inferior com 5 áreas principais, drawer para o
  restante, `pb-24` no conteúdo para não colidir com a barra.
- Breakpoints do Tailwind (`sm` 640, `lg` 1024, `xl` 1280). Tudo legível em 360px.

## 7. Estados e movimento

- Hover: mudança de fundo ou cor de texto, sem deslocamento.
- Focus: anel de 2px `ring` com offset — visível em ambos os temas.
- Transições 150–200ms em cor; 500ms apenas em barra de progresso.
- `prefers-reduced-motion` desliga animações.
- Carregamento: `aria-busy`, ícone girando, rótulo de progresso.

## 8. Acessibilidade

- Contraste mínimo 4.5:1 no texto (tokens escolhidos para isso).
- Todo campo tem `label` associado; erros com `role="alert"`.
- Link "Pular para o conteúdo" em todas as páginas; `#conteudo` no `<main>`.
- Navegação com `aria-current="page"`; drawer com `aria-modal`, fechamento por Esc.
- Ícones decorativos com `aria-hidden`; ícones de ação com `aria-label`.
- Nenhuma informação transmitida apenas por cor.

## 9. Tema

Classe `dark` no `<html>`, aplicada por script inline antes da primeira pintura
(`themeScript`) para evitar flash. Preferência em `localStorage` (`nexa-theme`): claro,
escuro ou sistema. Componentes usam tokens — nenhum componente precisa de lógica de tema.

## 10. Como adicionar um componente

1. Criar em `components/ui` usando apenas tokens.
2. Prever hover, focus, disabled e erro.
3. Usar em pelo menos uma tela real para evitar componente especulativo.
4. Documentar aqui se introduzir variante nova.
