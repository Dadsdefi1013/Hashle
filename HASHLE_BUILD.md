# Hashle — Build Prompt for Claude Code

Paste everything below this line into Claude Code (or save this file in your project folder as `HASHLE_BUILD.md` and tell Claude Code: "Read HASHLE_BUILD.md and start Phase 0").

---

## ROLE AND WORKING RULES

You are my senior full-stack + smart contract engineer. We are building **Hashle**, a daily five-letter crypto word game (Wordle-style) on **Base**, with wallet login and **non-transferable streak badge NFTs**. There is **no token yet** — do not build any token, staking, or payment logic.

Follow these rules for the whole project:

1. **Work one phase at a time.** At the end of each phase: run the checks listed, show me the results, summarize what changed in plain English, and **stop and wait for my "go"** before starting the next phase.
2. **Explain like I'm a smart beginner.** I'm a teacher and DeFi operator, not a full-time developer. When you ask me to do something (create an account, paste a key, click a button), give exact steps.
3. **Use current stable versions.** Check the latest stable versions of every library before installing. Don't rely on memory for version numbers or APIs — read the installed package docs/types if unsure.
4. **Never commit secrets.** All keys go in `.env.local` (gitignored). Keep an up-to-date `.env.example` with placeholder values. The badge signer private key must only ever be used server-side.
5. **Commit after every phase** with a clear message (`git commit -m "Phase 2: daily word + server validation"`).
6. **Troubleshooting protocol** (use this every time something breaks):
   - Reproduce the error and show me the exact message.
   - State the most likely cause in one sentence.
   - Make the **smallest** fix. Do not rewrite working code to fix an unrelated bug.
   - Add or update a test that would have caught it.
   - Re-run all checks for the current phase.
   - If two fixes fail, stop, list what you tried, and give me 2–3 options.
7. **Mobile first.** Most players will be on phones. Test layouts at 375px wide.

---

## TECH STACK

- **Frontend:** Next.js (App Router) + TypeScript + Tailwind CSS
- **Wallet:** wagmi + viem + RainbowKit (Coinbase Wallet, MetaMask, WalletConnect)
- **Auth:** Sign-In With Ethereum (SIWE) so a wallet proves who it is
- **Database:** Supabase (Postgres) — free tier is fine
- **Contracts:** Foundry + OpenZeppelin (ERC-1155)
- **Chain:** Base Sepolia (testnet) first → Base mainnet at the end
- **Testing:** Vitest (app logic), Foundry tests (contracts), Playwright (one end-to-end smoke test)
- **Hosting:** Vercel

---

## GAME RULES (source of truth)

- One secret five-letter word per day, the **same for every player**.
- Day resets at **00:00 UTC**. Show a countdown to the next word.
- 6 guesses. Each guess must be a valid word from the allowed-guess list.
- Feedback per letter: 🟩 right letter, right spot · 🟨 in the word, wrong spot · ⬛ not in the word.
- **Duplicate letters must be handled correctly** (standard Wordle rules: greens are assigned first, then yellows only up to the number of remaining unmatched copies in the answer).
- Optional **Hard Mode**: revealed hints must be used in later guesses.
- **Share button** copies an emoji grid like:
  `Hashle #42 4/6 🔥7` followed by the colored squares (no letters).
- **Colorblind mode** (orange/blue instead of green/yellow).

### Word lists

- `answers.ts` — at least 365 crypto/finance/tech five-letter words, all real and family-friendly. Examples: BLOCK, CHAIN, TOKEN, STAKE, YIELD, WHALE, NONCE, PROOF, LAYER, MINER, ASSET, VAULT, TRADE, PRICE, SHARE, BONDS, MINTS, NODES. Skip made-up words (e.g. "HASHS") and validate every entry.
- `allowed.ts` — a large general English five-letter list **plus** every answer word.
- Write a test that fails if any answer is not exactly 5 letters A–Z, is duplicated, or is missing from `allowed`.

---

## STREAKS AND BADGES

- A **streak** = consecutive UTC days where the wallet **solved** the daily word. Missing a day or failing resets it to 0. Track `currentStreak` and `maxStreak`.
- Badge milestones (ERC-1155 token IDs):
  - ID 1 — **First Solve**
  - ID 2 — **3-Day Streak**
  - ID 3 — **7-Day Streak**
  - ID 4 — **30-Day Streak**
  - ID 5 — **100-Day Streak**
- Badges are **soulbound** (cannot be transferred or sold) so streaks can't be bought.
- Each wallet can mint each badge **once**.
- **Claim flow:** the server checks the streak in the database → signs an **EIP-712 voucher** `{ wallet, badgeId, deadline }` with a server-only signer key → the player submits it to the contract → the contract checks the signature and mints. The player pays gas (tiny on Base). Gas sponsorship can come later.

---

## SECURITY / ANTI-CHEAT (must-haves)

- **The answer never goes to the browser.** The client sends a guess to `/api/guess`; the server returns only the color result. (If the answer is in client JS, anyone can read it.)
- The **server decides the day number** — never trust the client's clock.
- One game per wallet per day. Store each guess server-side; refuse extra guesses.
- Pick the daily answer with a **secret salt** (env var) so the order of the list can't be predicted from the public code.
- Rate-limit `/api/guess` and the badge voucher endpoint.
- Guests (no wallet) can play with a local anonymous ID, but **only wallet players get streaks and badges**.

---

## BUILD PHASES

### Phase 0 — Project setup

- Scaffold Next.js + TypeScript + Tailwind, ESLint, Prettier, Vitest, git.
- Create folder layout: `/app`, `/components`, `/lib` (game logic), `/contracts` (Foundry), `/tests`.
- Add `.env.example`.

**Done when:** `npm run dev` loads a page at localhost, `npm run lint` and `npm test` pass.

**Common issues:** wrong Node version (use current LTS; add `.nvmrc`), port 3000 in use (`npm run dev -- -p 3001`).

---

### Phase 1 — Core game (offline, fixed test word)

- Build the 6×5 board, on-screen keyboard, physical keyboard support, flip animation, shake on invalid word, win/lose modal.
- Put the scoring logic in a **pure function** `scoreGuess(guess, answer)` in `/lib/score.ts`.
- Keyboard keys show the best color each letter has earned.

**Tests (must pass):**

- `scoreGuess("SASSY","ASSET")` handles repeated S correctly.
- `scoreGuess("LLAMA","HELLO")` → only the correct number of L's are colored.
- Exact match returns all green.
- Invalid-word guesses are rejected.

**Done when:** I can play a full game on my phone screen size with a hard-coded word.

**Common issues:** double letters colored wrong → greens must be assigned in a first pass; keyboard typing doesn't work → event listener not on `window` or not cleaned up in `useEffect`.

---

### Phase 2 — Daily word + server validation

- `lib/day.ts`: day number = whole days since a launch date, in **UTC**.
- `lib/answer.ts` (server-only): pick the answer using day number + secret salt.
- `POST /api/guess` → `{ guess }` → returns `{ result: ["green","yellow",...], solved, gameOver }`. Remove the hard-coded word from the client.
- Countdown timer to next UTC midnight.

**Tests:** day number is correct right before and right after UTC midnight; the same day always gives the same answer; the answer string never appears in any client bundle (search the `.next` build output).

**Done when:** two different browsers get the same daily puzzle, and the answer isn't visible in DevTools.

**Common issues:** **hydration mismatch** errors → anything using dates, `localStorage`, or `window` must run in `useEffect` or a client-only component; off-by-one day → something is using local time instead of UTC.

---

### Phase 3 — Wallet connect + Sign-In With Ethereum

- Add RainbowKit/wagmi configured for **Base Sepolia**.
- "Connect Wallet" button in the header; after connecting, prompt a SIWE signature to start a session (secure, httpOnly cookie).
- Show the short address (0x12…ab) and a disconnect option.
- Walk me step-by-step through getting a **WalletConnect / Reown project ID**.

**Done when:** I can connect with Coinbase Wallet and MetaMask on mobile and desktop, sign in, refresh the page, and stay signed in.

**Common issues:** missing/invalid WalletConnect project ID → modal won't open; SIWE "nonce mismatch" or "domain mismatch" → domain must match the exact site URL (localhost vs. Vercel URL); user on the wrong network → show a "Switch to Base" prompt.

---

### Phase 4 — Database, game saving, streaks

- Supabase tables: `players (wallet, created_at)`, `games (wallet, day, guesses, solved, finished_at)`, `streaks (wallet, current, max, last_solved_day)`, `badge_claims (wallet, badge_id, tx_hash)`.
- Save every guess server-side; resume an in-progress game after refresh.
- Update streaks when a game finishes.
- Stats modal: games played, win %, current/max streak, guess-distribution bar chart.

**Tests:** streak increments on consecutive days; resets after a skipped day; resets after a loss; can't play the same day twice; a game played at 23:59 UTC and the next at 00:01 UTC count as consecutive days.

**Done when:** my stats survive refresh and work across two devices with the same wallet.

**Common issues:** Supabase **Row Level Security** blocking writes → do writes from server routes using the service key (never expose it to the client); duplicate rows → add a unique constraint on `(wallet, day)`.

---

### Phase 5 — Share + polish

- Share button (Web Share API on mobile, clipboard fallback on desktop).
- Help/How-to-play modal, Hard Mode and Colorblind toggles, dark mode default.

**Done when:** sharing from my phone opens the native share sheet with the emoji grid.

**Common issues:** clipboard blocked → must be triggered by a direct tap; share sheet missing on desktop → expected, use the fallback.

---

### Phase 6 — Badge smart contract (Base Sepolia)

- `contracts/src/HashleBadges.sol`: ERC-1155 (OpenZeppelin), **soulbound** (block all transfers except mint), EIP-712 voucher verification, one mint per wallet per badge, `deadline` check, owner can update the signer address and metadata URI, no other admin powers.
- Foundry tests: valid voucher mints; reused voucher fails; expired voucher fails; wrong signer fails; voucher for wallet A can't be used by wallet B; transfers revert.
- Deploy script for Base Sepolia, then **verify the contract on Basescan**.
- Walk me through getting free Base Sepolia test ETH and keeping the deployer key safe.

**Done when:** `forge test` is all green and the verified contract is visible on sepolia.basescan.org.

**Common issues:** signature always invalid → EIP-712 domain (name, version, **chainId**, contract address) on the server doesn't exactly match the contract; Basescan verification fails → compiler version / optimizer settings don't match the build; "insufficient funds" → deployer wallet needs test ETH.

---

### Phase 7 — Badge claim flow in the app

- Server route `POST /api/badge-voucher` checks the streak in the database and returns a signed voucher only if earned and not already claimed.
- "Badges" page: locked/unlocked gallery; **Claim** button sends the transaction; show pending → confirmed with a Basescan link; mark claimed in the DB.
- Badge art: simple SVGs (I'll replace later), metadata JSON served from `/api/metadata/[id]` or IPFS.

**Done when:** I can earn the "First Solve" badge on testnet, claim it, and see it in my wallet and on Basescan.

**Common issues:** wallet shows no image → metadata URL must be public and return the right JSON; transaction reverts → read the revert reason in the error and compare with the Phase 6 tests.

---

### Phase 8 — Launch prep

- Lighthouse score 90+ on mobile, accessibility check (keyboard and screen reader labels), add-to-home-screen (PWA manifest + icons).
- One Playwright end-to-end test: open site → play a game → see result.
- Deploy to Vercel. Walk me through adding every env var in the Vercel dashboard.
- Basic analytics (daily players, completion rate, share clicks) — privacy-friendly.

**Done when:** the live Vercel URL works end-to-end on testnet from my phone.

**Common issues:** works locally but not on Vercel → missing env vars; SIWE fails in production → domain still set to localhost.

---

### Phase 9 — Mainnet checklist (do NOT run until I say so)

- Get a second review of the contract (ideally a professional review/audit).
- Deploy to Base mainnet with a fresh signer key; switch the chain config; verify on Basescan.
- Plan for rotating the signer key if it's ever exposed.

---

## FUTURE (do not build now — just keep the code ready for it)

- Game token + LP staking with score-based boosts (planned later).
- Gas-sponsored badge claims (paymaster).
- Leaderboards and weekly tournaments.

Start with **Phase 0** now.
