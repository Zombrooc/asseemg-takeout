# Rule 030: Style System (Mobile)

## Política

1. A stack autoritativa é **React Native + Uniwind + HeroUI Native**, com componentes operacionais em `apps/native/components/mobile` e wrappers em `apps/native/components/ui`.
2. Componentes que usam `className` importam `Text`, `View`, `Pressable` e demais primitives de `@/lib/primitives`. Imports diretos de `react-native` ficam reservados a componentes que usam somente `style`/`StyleSheet`.
3. Uma primitive Uniwind nunca pode receber um segundo `withUniwind`. O Metro não deve substituir globalmente o módulo `react-native`.
4. Tokens e estados visuais compartilhados devem ser centralizados em `apps/native/theme/tokens.ts`; evitar hexadecimais duplicados em componentes operacionais.
5. `style` tem precedência sobre `className`. Eixos de `Card`, `YStack` e `XStack` devem ser definidos pela primitive ou por `flexDirection` explícito, nunca por utilities conflitantes.
6. Itens virtualizados não podem retornar `null` durante hidratação: devem preservar altura e apresentar placeholder não interativo.

## Validação

1. Mudanças de estilo base devem atualizar `docs/react-native.md` e os guards em `apps/native/__tests__/regression`.
2. Executar `pnpm --dir apps/native lint:ui`, TypeScript, Jest serial e export Android.
