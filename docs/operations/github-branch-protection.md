# GitHub Branch Protection & Safe Deployment Setup

To guarantee that broken, untested, or unapproved code can never reach production:

## 1. Branch Protection (`Settings -> Branches -> Add rule` for `main`)

Enable:
- **Require a pull request before merging** (at least 1 approval).
- **Require status checks to pass before merging** (plus **Require branches to be up to date before merging**), selecting all 3 jobs from `.github/workflows/ci.yml`:
  1. `Security, Secrets & Migration Hygiene` (`security-and-hygiene`)
  2. `Lint, Typecheck, Tests & Vulnerability Audit` (`code-quality-and-tests`)
  3. `Production Build Verification` (`production-build-gate`)
- **Do not allow bypassing the above settings** and disable **force pushes** / **branch deletions**.

## 2. Deployment Environment Protection (`Settings -> Environments`)

Create `staging` and `production` environments:
- Under `production`, enable **Required reviewers** so `.github/workflows/deploy-gate.yml` pauses for explicit human sign-off even after `pre-deploy-verification` succeeds.
- Configure deployment secrets inside the environment (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET`, `VERCEL_DEPLOY_HOOK_URL`, provider keys) and set `DEPLOY_ENABLED=true` only when ready for live rollout.
- In Vercel/hosting settings, disable automatic un-gated git deploys on broken branches or wait for GitHub status checks (`Wait for Checks`) before promoting to production.
