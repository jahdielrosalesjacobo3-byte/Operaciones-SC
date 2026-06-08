# Operaciones SC

Plataforma operacional interna para consulta, captura, planeacion y analisis de servicios de campo.

**Estado actual:** BiS 2026 baseline established.

Este README funciona como portal operacional y contrato publico del proyecto.
Puede existir documentacion interna local bajo `docs/`, pero esa carpeta no se
versiona.

Nota de versionado: este README es el unico documento de proyecto que debe
permanecer trackeado. La documentacion interna en `docs/`, datos locales,
playbooks de agentes, memoria operativa y configuracion de herramientas IA son
conocimiento de workspace y quedan excluidos por `.gitignore`.

## Stack principal

- Next.js App Router
- TypeScript
- Prisma ORM
- SQLite
- Tailwind CSS v4
- React 19

## Modulos principales

- Dashboard: entrada ejecutiva operacional, KPIs y drill-throughs.
- Validacion: captura de inventario tecnico y estado operativo; historial URL-backed.
- Vehiculos: catalogo operacional `Vehicle` y vista 360 por placa.
- Mantenimientos: consulta y filtros de actividad historica.
- Instalaciones: consulta y filtros de actividad historica.
- Carriers: unidades carrier, credenciales, regiones y estado derivado.
- Planeacion: planificacion operativa.
- CEDIS: inteligencia operacional por centro.
- Rutas: estimacion operacional con CEDIS georreferenciados.
- Mapa: vista Leaflet con catalogo CEDIS controlado.
- Concentrado: administracion de ODS, servicios, equipos y facturacion.
- Viaticos: captura y catalogos de OT/medios de pago.
- Tecnicos: tablero y consulta de tecnicos.
- Catalogos: administracion de catalogos maestros.

## Arquitectura high-level

```text
src/
|-- app/        # rutas App Router y route handlers delgados
|-- features/   # composicion UI feature-first
|-- server/     # queries, actions, analytics y reglas de dominio
|-- shared/     # primitivas UI y utilidades cross-feature
|-- config/     # navegacion y configuracion operacional
|-- components/ # shell/shared legacy-compatible
|-- legacy/     # codigo preservado fuera del runtime activo
`-- types/      # tipos globales

prisma/         # schema Prisma y SQLite local
scripts/        # imports, seeds, auditorias y herramientas operativas
docs/           # documentacion local no versionada, si existe en el workspace
```

Reglas base:

- `src/app` debe componer, no contener logica pesada.
- `src/features` contiene UI y helpers feature-local.
- `src/server` es el limite para Prisma, analytics, actions y dominio.
- `src/shared` solo aloja reutilizacion real entre modulos.
- `src/legacy` no debe tener nuevos imports runtime.

## Flujo de datos resumido

```text
Vehicle -> Validation -> Dashboard -> Vehiculos 360
```

- `Vehicle` es el catalogo operacional formal de unidades/placas.
- `ValidationRecord` captura evidencia operativa por unidad.
- `Dashboard` agrega KPIs y links a listas filtradas reales.
- `/vehiculos/[placa]` consolida actividad cross-modulo por snapshots string.

Los historicos `Maintenance.placa`, `Installation.placa` y `ValidationRecord.unidad` siguen siendo snapshots independientes. No hay FK obligatoria hacia `Vehicle`.

## Queries canonicas

Consultar la seccion "Fuentes canonicas" de este README antes de crear queries
nuevas. Si existe documentacion local bajo `docs/`, puede usarse como indice de
trabajo, pero no como contrato versionado.

- Placas/unidades puente: `getKnownUnitPlates()` en `src/server/vehicle/queries.ts`.
- Catalogo Vehicle para selects/listados: `getActiveVehicles()` y `getVehiclesCatalog()` en `src/server/vehicle/queries.ts`.
- Catalogos maestros: `getActiveTechnicians()`, `getActiveCedis()`, `getAllVehicles()` en `src/server/catalogs/queries.ts`.
- OT y medios de pago: `getActiveOtCatalogos()`, `getActiveMediosPago()` en `src/server/viaticos/queries.ts`.
- Regiones carrier: `getCarrierFilters()` en `src/server/carriers/queries.ts`.
- Opciones de Validacion: `getValidationCaptureOptions()` en `src/server/validation/options.ts`.

## No duplicar logica

No crear fuentes nuevas de placas, tecnicos, regiones, OT o CEDIS si ya existe una query canonica.

- Para placas/unidades conocidas, usar `getKnownUnitPlates()` o `Vehicle` segun el caso.
- Para captura y catalogos de unidad, usar `Vehicle`.
- Para tecnicos, usar catalogos maestros.
- Para regiones, usar `CarrierUnit.region` via queries de carriers.
- Para OT, usar `OtCatalogo`.
- Para dashboard/drill-throughs, solo crear links con filtros existentes y reales.

## Fuentes canonicas

| Dominio | Fuente canonica | Query oficial |
| --- | --- | --- |
| Vehiculos/unidades | `Vehicle` | `getActiveVehicles()`, `getVehiclesCatalog()` en `src/server/vehicle/queries.ts` |
| Placas conocidas puente | `Maintenance`, `Installation`, `CarrierUnit` | `getKnownUnitPlates()` en `src/server/vehicle/queries.ts` |
| Tecnicos | `Technician` | `getActiveTechnicians()` en `src/server/catalogs/queries.ts` |
| CEDIS | `Cedis` y actividad historica | `getActiveCedis()` y queries de CEDIS |
| OT | `OtCatalogo` | `getActiveOtCatalogos()` en `src/server/viaticos/queries.ts` |
| Medios de pago | `MedioPago` | `getActiveMediosPago()` en `src/server/viaticos/queries.ts` |
| Regiones | `CarrierUnit.region` | `getCarrierFilters()` en `src/server/carriers/queries.ts` |
| Validacion | `ValidationRecord` | `getValidacionRecords()`, `getValidacionKpis()` en `src/server/validation/queries.ts` |

## Estado UX BiS 2026

Baseline visual y operativo cerrado:

- Foundations visuales resumidas en este README; los detalles pueden existir en docs locales no versionados.
- Estrategia UX operacional: UI densa, clara, desktop-first y sin decoracion sin dato.
- Shared primitives oficiales: `PageHeader`, `KpiCard`, `EmptyState`, `FormBanner`, `StatusBadge`.
- Sidebar agrupado en Operacional, Logistica y Administracion.
- Dashboard alineado como entrada ejecutiva operacional.
- Filtros URL-backed en modulos principales.
- Baseline de accesibilidad en filter-bars con labels visibles o `sr-only`.

## Comandos operacionales

### Desarrollo

```powershell
npm run dev
npm run build
npm run start
```

### Validacion

```powershell
npx.cmd tsc --noEmit --incremental false
npm.cmd run lint
npm.cmd run deadcode
npm run check
```

`npm run check` ejecuta lint, typecheck, build, analyze y deadcode.

### Prisma

```powershell
npm run db:generate
npm run db:status
npm run db:seed
```

No correr migraciones ni `db:push` salvo que la tarea lo pida explicitamente.

### Seeds e imports

```powershell
npm run seed:catalogs
npm run seed:concentrado
npm run db:seed-vehicles:audit
npm run db:seed-vehicles:dry
npm run db:seed-vehicles
npm run import
npm run import:installations
npm run import:planning
```

### Auditorias y carriers

```powershell
npm run analyze
npm run deadcode
npm run carriers:backup
npm run carriers:audit:pre
npm run carriers:import:dry
npm run carriers:import:t3b
```

## Datos operativos

- Runtime operacional: Prisma/SQLite.
- Base local: `prisma/dev.db`.
- Coordenadas CEDIS: `data/cedis-locations.json`.
- Excel y archivos importados: fuente de carga/auditoria, no runtime.
- Carriers: import y auditoria desde scripts dedicados.

No permitido en runtime:

- geocoding
- lectura de Excel
- coordenadas hardcodeadas en componentes
- queries duplicadas para placas/unidades

## Politica de versionado y secretos

Solo se versiona documentacion publica minima: este `README.md`.

Queda excluido por `.gitignore`:

- entornos locales y dev: `.env*`, `.vscode/`, `.idea/`, `.cursor/`, `.devcontainer/`, `.nvmrc`, configs npm/yarn/pnpm locales
- API keys, tokens y credenciales: archivos `*.key`, `*.pem`, `*token*.json`, `*credential*.json`, `*secret*.json` y equivalentes
- configuracion Claude, Agents, Codex y memoria: `.claude/`, `.agents/`, `.codex/`
- documentacion interna y readmes secundarios: `docs/`, `design-system/`, `scripts/memory/`, `tools/agents/README.md`, `*.md`, `*.mdx`, salvo `/README.md`
- datos locales, snapshots, SQLite, Excel, preview y backups: `data/`, `prisma/*.db`, `*.db`, `*.xlsx`, `.preview/`, `preview-data/`, `backups/`

Los ejemplos de variables sensibles no deben vivir en archivos versionados.
Cuando haga falta documentar una variable, describir el nombre y el proposito
en este README sin incluir valores reales.

## Deuda consolidada

Alta:

- ninguna

Media:

- timeline unificado cross-modulo en Vehiculos 360
- analytics mas profundos de Validacion
- detail route `/validacion/[id]`

Baja:

- sidebar collapse
- health dot real
- paginacion `/vehiculos` cuando supere 1000 registros o degrade
- FK opcional futura `vehicleId`

## Requisitos

- Node.js 20+
- npm 10+

## Instalacion local

```powershell
npm install
npm run db:generate
```

Variable principal:

```env
DATABASE_URL="file:./dev.db"
```

## Notas operacionales

- El proyecto es un monolito modular.
- `Vehicle` es el catalogo operacional canonico de unidades/placas desde 2026-05-26.
- Los historicos siguen siendo snapshots string independientes.
- Cualquier sesion nueva debe empezar por este README. Si el workspace local contiene `docs/`, usarlo solo como memoria interna no versionada.
