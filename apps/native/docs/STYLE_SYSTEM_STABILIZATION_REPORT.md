# Relatório de estabilização do sistema de estilos

Data: 2026-10-26. Escopo: `apps/native` no commit inicial `8ba06e2`.

## Baseline e diagnóstico

- O worktree estava limpo; nenhuma alteração local foi sobrescrita.
- O lockfile confirma Expo 57, React Native 0.86.3, React 19.2.3, TypeScript 6.0.3, Uniwind 1.3.2, Reanimated 4.5.1 e FlashList 2.0.2. Tamagui não está instalado nem é importado pelo produto atual.
- Não há pares `.ts/.js`, `.tsx/.js` ou `.tsx/.jsx` nos diretórios de fonte, nem diretórios ativos `mobile-native`, `mobile-tamagui` ou `ui-tamagui`. Os arquivos `.js` restantes são configurações legítimas.
- A configuração Metro efetiva mantém as extensões padrão com `ts`, `tsx`, `mjs`, `js`, `jsx`, `json`, `cjs`, `scss`, `sass` e `css`. `withUniwindConfig` instala internamente um `resolveRequest` para suportar `className`; o aplicativo não adiciona um segundo resolver nem substitui `react-native` por shim. Assim, remover fontes JS concorrentes — e não alterar a precedência global — é a correção durável.
- O tema já era funcionalmente claro, mas `userInterfaceStyle: automatic` contradizia `Uniwind.setTheme("light")`. Essa inconsistência foi corrigida.

## Arquitetura final

Uniwind + React Native StyleSheet é o padrão para código novo. As primitives Uniwind estão concentradas em `lib/primitives.ts`; componentes canônicos estão em `components/ui` e `components/mobile`; `semanticLightTokens` é o adaptador para StyleSheet e as variáveis equivalentes são verificadas em `global.css`. HeroUI Native permanece como provider de compatibilidade. A ponte Tamagui foi retirada antes deste trabalho e a documentação histórica foi marcada como tal.

Componentes preservados e ativos incluem `DeliveryStats` (reexportado como `SummaryStats` por compatibilidade), `ParticipantListItem`, confirmação de retirada, scanner, modais de edição/criação, fila offline, cartões de evento, pareamento, auditoria e `AppShell`. Nenhuma regra de negócio, contrato de API, sync, WebSocket ou persistência foi alterada.

## Alterações realizadas

- `tsconfig.json`: adiciona `noEmit`.
- `package.json`: adiciona `typecheck` e `check:style-system`; `lint` deixa de mascarar erros com `|| echo`.
- `app.json` e `AppThemeProvider`: formalizam inicialização light-only sem uma segunda operação concorrente de `Uniwind.setTheme`.
- Contratos Metro agora percorrem todos os diretórios relevantes, distinguem duplicatas que sombreiam TS/TSX e verificam que a configuração preserva as extensões padrão. Um novo contrato compara tokens Uniwind e StyleSheet.
- O guia operacional foi criado em `STYLE_SYSTEM.md`.

## Hipóteses descartadas

Não foi encontrada evidência de shim local ativo, artefato JS sombreando uma fonte recente, nem de Tamagui participando da renderização. O `resolveRequest` efetivo é fornecido pelo Uniwind, não por configuração local. Consequentemente, nenhum shim foi removido e nenhuma migração visual ampla foi feita: ambos seriam mudanças sem causa ativa comprovada.

## Validação e limitações

Passaram `pnpm --dir apps/native typecheck`, `check:style-system` (2 suítes, 9 testes) e Jest serial completo (47 suítes, 179 testes). O export Android também concluiu e produziu um bundle Hermes de 6,526,907 bytes em `dist/_expo/static/js/android`; a metadata confirma Metro como bundler. O lint passou sem erros, mas relatou 66 avisos e 23 informações preexistentes, sobretudo convenções `node:` e non-null assertions em testes; eles não são ocultados pelo script.

Não havia emulador ou dispositivo Android acessível nesta sessão, portanto nenhuma aprovação visual manual ou screenshot é alegada. O fluxo a testar manualmente é pareamento, evento, scanner, confirmação, offline/pending/conflict, auditoria e modais.
