# Sistema de estilos do Native

## Fonte de verdade

- Código de produto é TypeScript/TSX. Nunca deixe `.js` ou `.jsx` compilado ao lado de uma fonte `.ts`/`.tsx` em `app`, `components`, `contexts`, `lib`, `theme` ou `utils`.
- `tsconfig.json` usa `noEmit`; use `pnpm --dir apps/native typecheck` para validar tipos. Arquivos JavaScript de configuração (`metro.config.js` e configurações Jest) são legítimos.
- Metro usa a configuração padrão do Expo, envolvida uma vez por Reanimated e Uniwind. O wrapper do Uniwind instala internamente um `resolveRequest` para suportar `className`; não acrescente outro resolver, shim global de `react-native` nem reordene `sourceExts` para tentar mascarar duplicatas.

## Componentes e estilos

- Rotas importam componentes de `components/mobile`; controles compartilhados ficam em `components/ui`.
- Para `className`, importe primitives de `@/lib/primitives`. Para estilos somente nativos, importe de `react-native`. Nunca aplique `withUniwind` a uma primitive que já venha de `@/lib/primitives`.
- Novos componentes próprios preferem Uniwind para valores estáticos e `StyleSheet`/`style` para valores dinâmicos, animações e APIs nativas. Um `style` vence `className`; não tente sobrescrever um pelo outro.
- Use `semanticLightTokens` em `@/theme/tokens` para cores em StyleSheet. As variáveis equivalentes do Uniwind estão em `global.css` e são protegidas por contrato. Não introduza hexadecimais repetidos em telas novas.
- `components/mobile-native`, `components/mobile-tamagui` e `components/ui-tamagui` são legados removidos. Não restaure imports deles.

## Tema, layout e estados

- O produto é explicitamente **light-only**. `app.json` e a inicialização Uniwind usam `light`; não crie toggle escuro sem desenhar e testar ambos os temas.
- Use `AppShell` nas telas operacionais e `ScreenContainer` para os modos `static`, `scroll` ou `flatlist`. Não aplique safe area manual extra dentro de uma tela já hospedada pelo shell.
- `YStack` é coluna e `XStack` é linha. Quando necessário, use `flexDirection` na API do Stack, não utilities conflitantes.
- Não use clipping em cards, linhas virtualizadas ou modais com estado dinâmico. Preserve a geometria entre loading, pending, conflict e failed.

## Validação obrigatória

```powershell
pnpm --dir apps/native typecheck
pnpm --dir apps/native lint
pnpm --dir apps/native check:style-system
pnpm --dir apps/native exec jest --runInBand
pnpm --filter native exec expo export --platform android
```

Para uma mudança visual, valide também os estados loading, vazio, offline, pending e conflict no Android. Limpar cache é diagnóstico (`expo start --clear`), nunca a correção.
