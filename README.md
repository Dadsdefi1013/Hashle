# Hashle

A daily five-letter crypto word game on Base. Guess the word in six tries, build your streak, and claim soulbound badge NFTs. Built by DADS DeFi Space.

> Status: **Phase 2: daily word, checked on the server.** See [`HASHLE_BUILD.md`](./HASHLE_BUILD.md) for the full build plan.

## Run it locally

1. Install **Node.js 24** (LTS). If you use nvm: `nvm use`.
2. Install packages:
   ```bash
   npm install
   ```
3. Copy the env template and set a secret salt (decides the daily word order):
   ```bash
   cp .env.example .env.local
   openssl rand -hex 32   # paste the result after ANSWER_SALT= in .env.local
   ```
   `npm run dev` works without a salt (uses a dev one). `npm start` / Vercel **require** it.
4. Start the dev server:
   ```bash
   npm run dev
   ```
   Open http://localhost:3000. If port 3000 is busy: `npm run dev -- -p 3001`.

## Checks

| Command             | What it does                                        |
| ------------------- | --------------------------------------------------- |
| `npm run check`     | Lint + type check + tests (run before every commit) |
| `npm run lint`      | ESLint                                              |
| `npm run typecheck` | TypeScript                                          |
| `npm test`          | Vitest unit tests                                   |
| `npm run format`    | Auto-format with Prettier                           |
| `npm run build`     | Production build                                    |

## Folder layout

```
app/          Next.js pages and API routes
components/   UI pieces (board, keyboard, modals)
lib/          Game logic (scoring, day number, streaks)
              lib/answer.ts, lib/words/answers.ts, lib/guess-service.ts are server-only
contracts/    Foundry project for the badge NFT (Phase 6)
tests/        Unit tests
```

## Stack

Next.js (App Router) · TypeScript · Tailwind CSS · Vitest · wagmi/viem/RainbowKit (Phase 3) · Supabase (Phase 4) · Foundry + OpenZeppelin (Phase 6) · Base
