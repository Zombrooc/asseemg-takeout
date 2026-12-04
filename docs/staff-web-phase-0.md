# Staff Web — fase 0: baseline e fronteiras de segurança

**Data:** 2026-11-02  
**HEAD inspecionado:** `8f99752f433f26907cb7108dae5801427753e38e`

Este documento registra o ponto de partida para o Staff Web. Ele não habilita
nenhuma rota web e não altera a autoridade: `apps/desktop` continua sendo o
único processo que decide e persiste check-ins.

## Decisões desta fase

- O novo cliente será `apps/staff-web`, separado de `apps/web` (legado), e
  consumirá contratos de `@pickup/api`.
- A interface será entregue como assets estáticos pelo processo Electron. Não
  haverá hosting externo, segundo backend, banco adicional ou dependência de
  internet.
- O primeiro marco web suportará pesquisa e check-in manual somente depois da
  migração de autorização. Scanner no Safari fica explicitamente bloqueado até
  existir HTTPS/WSS local confiável, hostname/DNS provisionado e teste em
  iPhone físico.
- A migração deve ser aditiva: o token Android já pareado continuará com papel
  `STAFF`, mas nunca adquirirá papel administrativo implicitamente.
- A credencial administrativa do renderer Electron precisa ser entregue por
  IPC/preload confiável (ou mecanismo equivalente), não pelo IP loopback,
  `Origin: null` ou um token exposto a `file://`.

## Matriz de rotas atual e política-alvo

| Superfície atual | Clientes atuais | Estado atual | Política-alvo |
| --- | --- | --- | --- |
| `GET /health` | diagnóstico | público | público, sem dados sensíveis |
| `GET /network/addresses` | renderer | público | admin local; URL Staff derivada de configuração |
| `GET /pair/info`, `POST /pair/renew` | renderer/native | públicos e expõem/renovam token | admin local; convites web one-time não revelam segredo na URL |
| `POST /pair` | native | token curto, substitui dispositivo | pairing estrito, rate-limit, expiração, papel `STAFF` |
| `/events`, participantes, buscas, `sync/events` | desktop/native | leituras abertas | `STAFF` autenticado e escopado por evento |
| confirmações JSON/legacy e locks | desktop/native | JSON autentica; legacy e locks aceitam identidade do corpo | `STAFF` autenticado; identidade sempre deriva do servidor |
| CRUD de eventos/participantes, reservas, reset, importações, auditoria | renderer | abertas | `ADMIN_DESKTOP` (audit pode receber papel dedicado se necessário) |
| `GET /ws` | renderer/native | bypass para loopback | `connection.hello` autenticado para todos; admin desktop via credencial local |
| `/sync/pull`, `/sync/push` | nenhum | `503` | permanecem `503` |

## Riscos reproduzíveis no código atual

1. `cors({ origin: true })` aceita origens arbitrárias.
2. `GET /pair/info` devolve token de pareamento e `POST /pair/renew` não exige
   autenticação.
3. As rotas de leitura e administrativas não têm middleware de autorização.
4. `legacyCheckin` usa `getIdentity` com fallback de `device_id` controlado
   pelo cliente; locks fazem o mesmo.
5. O upgrade WebSocket concede sessão `desktop` a conexões loopback sem
   `connection.hello`.
6. `paired_devices.access_token` é persistido em texto claro e `INSERT OR
   REPLACE` permite substituir um `device_id` existente.
7. `command.execute` deve validar que o ticket/participante pertence ao
   `eventId` solicitado antes da confirmação.

## Sequência de implementação

1. **Fase 1 — autorização compatível:** introduzir migração aditiva de
   dispositivos/sessões/papéis, middleware central e credencial local do
   renderer; migrar rotas, WS e locks com testes de regressão Android.
2. **Fase 2 — shell Staff Web:** criar e empacotar `apps/staff-web`, feature
   flag local desligada por padrão e rota `/staff` com headers de segurança.
3. **Fase 3 — fluxo online:** pesquisa e confirmação manual por HTTP/WS
   autenticados, sem duplicar domínio de check-in.
4. **Fase 4 — IndexedDB/outbox:** operação e projeção pendente em transação,
   retry com o mesmo `operationId`, UI distinta para pendente/conflito/ACK.
5. **Fase 5 — HTTPS/QR:** depende de decisão operacional para DNS,
   certificado e listener TLS; não pode ser concluída somente por código.

## Evidências de baseline

- `pnpm --dir apps/desktop typecheck` — aprovado.
- `pnpm --dir apps/desktop test` — aprovado: 15 arquivos, 46 testes.
- `pnpm --dir apps/desktop lint` — falha preexistente em código desktop e no
  artefato `release/win-unpacked/LICENSES.chromium.html`; nenhum desses erros
  foi alterado nesta fase.

## Progresso da fase 1 (2026-12-04)

Implementado o primeiro corte de autorização, sem expor o Staff Web:

- `paired_devices` recebeu migração aditiva de `role` (padrão `STAFF`) e
  `revoked_at`; dispositivos existentes continuam operacionais como staff.
- O processo Electron cria uma credencial administrativa efêmera e a entrega
  somente ao renderer que passa pela validação de IPC já existente.
- `GET /pair/info` e `POST /pair/renew` agora exigem `ADMIN_DESKTOP`; uma
  requisição LAN não autenticada recebe `401` e não vê token de pareamento.
- `POST /pair` continua compatível com o Android, mas emite somente papel
  `STAFF` e limpa qualquer revogação ao parear novamente.

Validação após a mudança: `pnpm --dir apps/desktop typecheck` e
`pnpm --dir apps/desktop test` passaram (15 arquivos, 48 testes).

Ainda pendente nesta fase: aplicar o middleware de forma deny-by-default às
demais rotas, derivar identidade dos locks e do legado exclusivamente do
token, remover o bypass WebSocket por loopback, restringir CORS e acrescentar
revogação/auditoria de dispositivos.

## Pré-requisitos externos ainda pendentes

- Definir hostname controlado, DNS local e certificado TLS confiável para a
  fase de câmera/Safari.
- Decidir o fluxo de aprovação administrativa de dispositivos web e o escopo
  de eventos para cada operador.
- Resolver ou isolar as alterações locais em andamento de
  `apps/desktop/package.json` e `apps/desktop/electron.vite.config.ts` antes
  da fase de empacotamento, para evitar sobrescrever trabalho existente.
