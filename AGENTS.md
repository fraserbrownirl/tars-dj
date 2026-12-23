# AGENTS.md — TarsDJ (Public Web Surface)

This repo (`tars-dj`, **public**) is the web frontend and Vercel Edge proxy for [tars.dj](https://tars.dj).

## Two-Repo Project Map

| Repo | Path | Visibility | Owns |
|---|---|---|---|
| **`tars-dj`** *(this repo)* | `/Users/fraserbrown/Dev/TarsDJ` | **Public** | `src/`, `public/`, `middleware.js`, `vercel.json`, `scripts/`, `tools/r2-relay/`, GTM files |
| **`tars`** | `/Users/fraserbrown/Dev/tars` | **Private** | `conductor/` (QVAC + wish inbox + steering), `deploy/` (Mac mini Caddy/Icecast/launchd), `docs/api-contract.md`, `ios/` |

## Public Repo Safety & Execution Rules

- **Never commit** Mac mini IPs, SSH hosts, `TARS_UPSTREAM`, `TARS_ORIGIN_KEY`, `.env.local`, or `docs/rea/HANDOVER.md` (gitignored).
- **Never run heavy QVAC model downloads, audio generation, or bakeoffs on the developer's MacBook.** All station/QVAC/audio workloads run remotely on the Mac mini (see `../tars/AGENTS.md`); only ask to run something locally on the laptop if it is impossible to run remotely.
- Use `env.example` as the single canonical env template.
- Changes to `/stream` or `/api/*` must match `../tars/docs/api-contract.md` and follow the lockstep rollout order (box accepts new → Vercel deploys → box tightens old).

## Go-To-Market (Atlas)

- Read [ATLAS.md](ATLAS.md) (North Star) and [GTM.md](GTM.md) (Strategy) before GTM tasks, and append dated entries to [LOG.md](LOG.md).

## Commands & Deploy

```bash
npm run dev              # Local Vite dev server (proxies /api and /stream via .env.local)
npm run build            # Production Vite build
npm run check:config     # Sanity check Vercel config (requires TARS_UPSTREAM env)
npm run smoke:security   # Security header / CSP / origin-lockdown checks
```

Pushes to `main` auto-deploy to Vercel (`tars.dj`). Manual deploy: `vercel deploy --prod --yes`.
