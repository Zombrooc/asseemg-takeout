# React Native (Expo/Metro) no Monorepo

## Objetivo

Manter configuração Metro mínima e estável para Expo + Uniwind + monorepo.

## Regras práticas

1. Não bloquear paths de `node_modules/.../dist/...` no `blockList`.
2. Alterações de Metro/Expo exigem teste de invariantes/contrato.
3. Dependências críticas de resolução devem ficar explícitas em `apps/native/package.json`.
4. Não usar shim global para transformar imports de `react-native`; imports com `className` passam por `@/lib/primitives` exatamente uma vez.
5. `FlashList`/`FlatList` devem renderizar placeholder estável quando a entidade ainda não estiver hidratada.

## Comandos úteis

```bash
pnpm --filter native run dev
pnpm --filter native run test
pnpm --dir apps/native lint:ui
pnpm --dir apps/native typecheck
pnpm --dir apps/native check:style-system
node scripts/test-harness/run-bundle-check.mjs
```

## Troubleshooting rápido

1. Limpar cache: `expo start --clear`.
2. Reinstalar deps: `pnpm install --frozen-lockfile`.
3. Validar patch do metro-runtime em `patches/`.
4. Conferir invariantes: `apps/native/__tests__/config`.
