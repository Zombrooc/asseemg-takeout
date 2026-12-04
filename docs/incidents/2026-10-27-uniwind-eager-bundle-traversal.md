# Falha de bundle eager do Uniwind em monorepo pnpm

## Sintoma

O preview Android do EAS falhava em `expo export:embed --eager` com
`Invariant Violation: Unexpectedly escaped traversal`, a partir de
`uniwind/dist/metro/index.cjs`.

## Causa

No primeiro pedido de resolução, o export eager do Expo pode fornecer ao
resolver do Uniwind um módulo de origem na raiz do monorepo, acima da raiz
indexada pelo Metro (`apps/native`). O Uniwind 1.3.2 tentava descobrir a sua
própria instalação chamando o resolver do Metro para `uniwind/components`.
Essa chamada fazia o Metro percorrer acima da árvore permitida.

## Correção

`patches/uniwind@1.3.2.patch`, registrado em `pnpm.patchedDependencies`, usa
`require.resolve("uniwind/package.json")` para obter a raiz da própria
instalação sem usar o contexto do módulo de origem. O patch é versionado no
lockfile e, portanto, é reaplicado no ambiente limpo do EAS.

## Verificação

Execute:

```powershell
pnpm --dir apps/native exec jest __tests__/regression/metro-resolution.contract.test.ts --runInBand
pnpm --dir apps/native typecheck
pnpm --filter native exec expo export --platform android --clear
```

Não remova o patch ao atualizar o Uniwind sem confirmar que a versão nova não
resolve mais `uniwind/components` por meio do resolver do Metro durante a
inicialização eager.
