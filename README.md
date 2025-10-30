# iDos Runner – Solana Game (Vite + React + TS)

Production-ready starter to build and ship a Solana game with iDos Games SDK integration points.

### Quick start

1) Install deps

```bash
npm install
```

2) Configure environment (create `.env` in project root)

```bash
VITE_SOLANA_NETWORK=devnet
VITE_SOLANA_RPC_ENDPOINT=https://api.devnet.solana.com
VITE_IDOS_API_KEY=YOUR_IDOS_API_KEY
VITE_IDOS_ENV=development
```

3) Run

```bash
npm run dev
```

Open the app, connect Phantom/Solflare, play the runner, submit score, mint reward.

### iDos SDK integration

All iDos logic is isolated in `src/idos/idosClient.ts`. Replace the dynamic import placeholder with the real SDK when available:

```ts
// const mod = await import('@idosgames/sdk');
// this.sdk = new mod.Idos({ apiKey: options.apiKey, env: options.environment });
```

Then wire real calls for `authenticate`, `submitScore`, `mintReward`.

### Build and ship

```bash
npm run build
```

Static output is in `dist/`. A production Docker image is included:

```bash
docker build -t idos-runner .
docker run -p 8080:80 idos-runner
```

### Tech

- React + TypeScript + Vite
- Tailwind v4 (CSS `@import "tailwindcss";`)
- Solana Wallet Adapter (Phantom, Solflare)

