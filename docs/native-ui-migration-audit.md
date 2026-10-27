# Auditoria da migração de UI Native

## Baseline Git

- Branch inicial: `master`.
- HEAD inicial: `30b441e9d8d453189e9a7a613ecc2e355639b41` (`docs: alinhar documentação ao fluxo Electron atual`).
- `origin/master`: `6850f24ab0c937303398e8782893a3ea3e0008fa`.
- `HEAD` está dois commits à frente de `origin/master`; `merge-base` coincide com `origin/master`.
- Worktree inicial limpo: nenhum arquivo unstaged, staged ou não rastreado.
- As divergências locais são commits existentes, incluindo mudanças operacionais em `apps/native/lib`, contexto/realtime/queue, testes, `apps/desktop`, `packages/api` e documentação. Esses arquivos foram tratados como protegidos.

## Pontos protegidos

Não serão alterados funcionalmente os serviços de API, WebSocket, outbox, SQLite, contexto de conexão, queue processor, contratos compartilhados, desktop ou server. Em telas mistas, somente imports de UI, JSX e estilos serão adaptados; hooks e callbacks operacionais permanecem com a mesma semântica.

## Auditoria visual

- A aplicação possui uma camada nativa existente em `apps/native/components/ui` e `apps/native/components/mobile`, baseada em Uniwind/HeroUI, enquanto várias rotas ainda usam `ui-tamagui` e `mobile-tamagui`.
- O modal de confirmação em `components/mobile/audit/confirm-takeout-modal.tsx` ainda possui JSX Tamagui, embora a lógica de confirmação já esteja no estado local protegido.
- `apps/native/metro.config.js` já integra Uniwind e Reanimated; não será substituído.
- A referência HTML foi encontrada em `C:\Users\ASSEEMG Design\Downloads\Thevent_Takeout_Light.html`. Ela contém dados e fluxos demonstrativos; serão usados apenas hierarquia, espaçamento e direção visual light.

## Design System

- Pacote oficial encontrado em `apps/desktop/node_modules/@thevent/ds`, versão `1.0.1`.
- O pacote exporta `tokens.css`; os tokens light oficiais incluem superfície `#f7f4ef`, texto `#13131a`, vermelho institucional `#c02232`, vermelho bright `#d42b3a`, âmbar `#c87800`, sucesso `#3a8c5c` e neutros derivados.
- A adaptação nativa será estática e reproduzível: dependência declarada no native, gerador Node para converter `tokens.css` em tokens TypeScript, e semantic tokens light para Uniwind/StyleSheet. Nenhuma leitura de arquivo ocorrerá no runtime React Native.

## Baseline de validação

- `pnpm --dir apps/native exec tsc --noEmit`: falha preexistente em componentes Tamagui, `lib/primitives.ts`, tipos HeroUI/Uniwind, theme toggle e ícones do drawer.
- `pnpm --dir apps/native test -- --runInBand`: o script repassou `--runInBand` como padrão do Jest e terminou com “No tests found”; o comando correto será `pnpm --dir apps/native exec jest --runInBand`.
- `pnpm --dir apps/native exec biome lint .`: falha preexistente com centenas de diagnósticos, principalmente imports Node sem `node:` e dívida em testes. O lint será reexecutado sem formatar o repositório inteiro.

## Estratégia de preservação

As mudanças serão aplicadas sobre o checkout atual, sem reset, restore, stash, rebase, merge, push ou cópia de `origin/master`. Depois de cada etapa serão revisados `git diff --check`, status e diffs dos arquivos que contêm lógica operacional.

## Resultado da migração

- `TamaguiProvider`, `tamagui.config.*`, imports runtime e dependências diretas Tamagui foram removidos do native.
- A UI usa componentes React Native, Uniwind e `StyleSheet`; os wrappers em `components/ui` preservam props públicas, loading, disabled, callbacks e `testID`.
- As telas de eventos, atendimento, pareamento, auditoria, configurações, scanner, edição, cadastro legado e modal de confirmação foram migradas visualmente.
- A lógica de API, busca indexada, outbox, locks, confirmação, realtime e providers operacionais não foi alterada. A auditoria final confirmou os arquivos nativos protegidos sem diff.
- O adaptador Thevent usa `@thevent/ds@1.0.1`, gera `theme/official-light-tokens.css` pelo script `tokens:generate` e expõe tokens TypeScript para `StyleSheet`. O tema de runtime permanece light.

## Validação final

- `pnpm --dir apps/native exec tsc --noEmit`: passou.
- `pnpm --dir apps/native exec jest --runInBand`: passou; 31 suites e 136 testes.
- `pnpm --dir apps/native exec expo export --platform android`: passou; bundle Android exportado.
- `rg -n -i 'tamagui|@tamagui' apps/native`: nenhuma referência.
- `git diff --check`: passou; apenas avisos de conversão LF/CRLF do Git.
- `pnpm --dir apps/native exec biome lint .`: continua falhando por dívida preexistente em testes, artefatos JavaScript gerados e regras de estilo; não foram aplicadas correções oportunistas fora do escopo.

Não foi executado teste manual em dispositivo Android/iOS ou tablet neste ambiente.

## Hardening de runtime Uniwind e listas virtualizadas

- O antigo resolver Metro que substituía todo import aplicativo de
  `react-native` por `uniwind/components` foi removido. A fronteira única passa a
  ser `apps/native/lib/primitives.ts`, evitando wrappers Uniwind duplicados.
- Linhas de participante e histórico exibem placeholder estável quando um
  snapshot ainda não está disponível, em vez de deixar uma célula reciclada
  visualmente vazia.
- ACKs locais confirmados são preservados contra snapshots HTTP atrasados; undo
  continua sendo aplicado por evento realtime ordenado.
- Guards automatizados verificam a fronteira de primitives, a ausência do shim,
  os eixos de Stack e a renderização não nula dos itens virtualizados.

## Segunda passagem visual — alinhamento ao HTML

Após a revisão visual, o native recebeu o app chrome do protótipo: marca Thevent Takeout, status de conexão, navegação inferior em smartphones e lateral em tablets. A tela de eventos agora usa kicker, heading, nota de conexão, cards com data/status/progresso e ação de atendimento. A tela de atendimento foi reorganizada para retorno, título do evento, resumo compacto, busca, QR e cards de participantes; auditoria, ajustes e modal também foram aproximados da hierarquia do HTML.

Essa passagem alterou somente apresentação e layout. Os testes de regressão permaneceram em 31 suites e 136 testes aprovados; TypeScript e exportação Android também passaram novamente.

## Correção de resolução e responsividade

- As cópias JavaScript emitidas ao lado dos fontes TypeScript foram removidas de
  `app`, `components`, `contexts`, `lib` e `utils`. Elas podiam ser escolhidas
  pelo Metro antes dos fontes atuais e renderizar uma versão desatualizada de
  listas, cards e modal de check-in.
- O `.gitignore` e o contrato de regressão do Metro agora proíbem esses
  artefatos nas áreas de aplicação.
- O tema Uniwind passou a mapear seus tokens semânticos ao light theme oficial
  de `@thevent/ds`; os componentes nativos permanecem responsivos por Flexbox
  e `useWindowDimensions`, sem depender de CSS Grid web.
- O resumo do evento fixa as três colunas com `flexBasis: 0`, e a grade de
  eventos usa `flexBasis`/`flexGrow` no tablet para evitar cards empilhados.

## Consolidação da UI canônica

- `apps/native/components/mobile` é a única árvore de componentes das telas
  operacionais. As implementações ainda usadas de participante, edição e
  cadastro legado foram incorporadas diretamente nessa árvore.
- As árvores paralelas `mobile-native`, `mobile-tamagui` e `ui-tamagui` foram
  removidas, assim como tabs e modal demonstrativos do starter Expo.
- `components/ui` permanece como a camada de primitives reutilizáveis e
  `components/takeout/queue-processor.tsx` permanece exclusivamente como worker
  operacional da outbox, sem fornecer uma UI alternativa.
- O teste `mobile-canonical-routes.test.ts` impede o retorno de imports ou
  fontes nessas árvores legadas. Essa consolidação não altera API, WebSocket,
  SQLite, outbox, locks, callbacks ou payloads do aplicativo.

## Historico operacional por participante

- A rota `apps/native/app/(drawer)/audit.tsx` passou a apresentar o evento e a
  lista de participantes, alinhada ao fluxo visual operacional do mobile.
- Os estados visuais (`Entregue`, `A sincronizar`, `Em atendimento`,
  `Conflito` e `Falho`) sao derivados do `participant-store`, incluindo
  projecoes offline, locks e operacoes da outbox.
- A tela continua somente leitura; confirmacao, undo, persistencia e regras de
  autoridade permanecem na tela de evento e nos servicos existentes.
