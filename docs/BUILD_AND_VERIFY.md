# Build and verification record

Last verified: 2026-11-30.

## Commands

```powershell
$root = "D:\Users\Star\Desktop\Nouveau dossier (4)\teach me\app tech me ne v 1.1 (2)"

Set-Location "$root\apps\web-v2"
npm run typecheck
npm test
npm run build
npm run preview -- --host 127.0.0.1 --port 4173

Set-Location "$root\apps\api"
npm run build

Set-Location "$root\apps\web"
npm run build
```

## Results

| Command | Result | Evidence |
| --- | --- | --- |
| `apps/web-v2` `npm run typecheck` | PASS | `tsc --noEmit` exits 0 |
| `apps/web-v2` `npm test` | PASS | 2 files, 7 tests |
| `apps/web-v2` `npm run build` | PASS | `✓ built`, no >500 kB chunk warning |
| `apps/api` `npm run build` | PASS | `nest build` exits 0 |
| `apps/web` `npm run build` | PASS | v1 still builds |
| Lighthouse `/` | 100/100/100 | accessibility / best practices / SEO |
| Lighthouse `/tutors` | 100/100/100 | after fixing heading order |
| Lighthouse `/tutors/amel-bouzid` | 100/100/100 | after restoring v1 palette |
| Lighthouse `/style-guide` | 100/100/100 | after badge contrast fix |
| Lighthouse `/help`, `/legal/terms`, `/legal/privacy` | 100/100/100 | no failures |
| Browser console | clean | no errors on implemented routes |

The build/typecheck/test rows were re-run on 2026-11-30 and exited 0. The Lighthouse and browser
console rows are **historical evidence from an earlier session**; they were not reproduced in the
latest verification and must be re-measured before being cited as current proof.

## Bundle snapshot

Recent v2 build output:

```text
dist/index.html                             1.37 kB │ gzip: 0.66 kB
dist/assets/index-*.css                    20.91 kB │ gzip: 5.47 kB
dist/assets/index-*.js                    187.79 kB │ gzip: 56.47 kB
dist/assets/react-*.js                    302.26 kB │ gzip: 95.45 kB
dist/assets/query-*.js                     41.27 kB │ gzip: 12.72 kB
```

Initial JS budget (<200 kB gzip) is met. Route chunks are lazy-loaded.

## Known verification gaps

- Multi-viewport screenshot review at 375 / 768 / 1280 / 1536 has not been completed. The
  browser tool used earlier exposed only a fixed ~1000 px viewport.
- Vision bridge was rate-limited, so screenshots were captured but not visually inspected.
- Migration 015 has not been applied to a live database and has no integration test.
- API integration tests and e2e tests do not exist yet.
- `npm run lint` in v2 currently aliases `tsc --noEmit`; there is no ESLint config yet.
