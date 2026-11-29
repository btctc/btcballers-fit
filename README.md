# BTC Ballers - btcballers.fit

Static Next.js site for BTC Ballers basketball training in Dallas, and the Basketball IQ games in the Playbook.

Proprietary. See `NOTICE.md`. Working rules are in `CLAUDE.md`. Audit, plan and status are in `docs/`.

## Stack
- Next.js 16 App Router, React 19
- TypeScript
- Tailwind CSS
- Vercel (deploy)

## No backend
v1 is static. Contact is mailto: only. No database. No env vars. No API keys.

## Local dev
```bash
npm install
npm run dev
```

## Check your work
```bash
npm run check
```
Runs the type check, lint, the basketball content tests and a production build.

## Branches and deploys
Work happens on `develop` or a feature branch and goes to `main` through a pull request.
Nothing is pushed to `main` or deployed to production without Coach T's approval.

## Updating camp availability
Edit `src/lib/programs.ts` -> `campWeeks` array -> change `spotsLeft` for the week that filled. Commit and push.
