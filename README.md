# Auraflux-Beacon

Auraflux-Beacon is the frontend for Auraflux. It hosts the user-facing apps
and shared UI packages, and is structured so new services can be added as new
apps without reworking the existing ones.

## Apps

| App | Description |
| :--- | :--- |
| `apps/chess` | Knowledge-graph canvas: nodes, edges, inspector panel, agent actions (Explore/Probe) with loading state and Toast result messages. Built on VueFlow 2.0 (`@xyflow/vue`), store-controlled from Pinia. |
| `apps/auth` | Authentication app. |
| `apps/storybook` | Component stories. |

## Packages

| Package | Description |
| :--- | :--- |
| `packages/design-system` | Atoms, molecules, organisms, theme tokens. Molecules compose atoms only; generic components live here. |
| `packages/shared-core` | Shared stores (auth, provider, toast), services, and interfaces used across apps. |

## Technical Stack

* Vue 3 (Composition API), TypeScript, Vite
* Pinia for state, Vue Router for routing
* Tailwind CSS with design-system theme tokens
* VueFlow 2.0 (`@xyflow/vue`) for the canvas

## Getting Started

```bash
npm install
npm run dev
```

`npm run dev` starts the chess app. From the repository root,
`npm run lint` runs ESLint and `npm run typecheck` runs `vue-tsc` in every
workspace.

Each app can also be run from its own directory. Backend services are
configured per app through environment variables, so additional Auraflux
services can be wired in as they appear.

## Contributing

Open an issue first for major changes. PR descriptions should carry complete
context for readers who were not present during the work.

## License

[Apache 2.0](LICENSE)
