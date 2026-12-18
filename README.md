# Kite
### A self-hosted workspace for a more deliberate job search

[![CI](https://github.com/surendramatta/kite-job-agent/actions/workflows/ci.yml/badge.svg)](https://github.com/surendramatta/kite-job-agent/actions/workflows/ci.yml)

Find relevant roles, prepare application materials, and track what actually happened. Kite combines a Next.js dashboard, local SQLite storage, and a Playwright worker in a single-account application.

## What is implemented

| Area | Capability |
| --- | --- |
| Discovery | Public job feeds, resume-based matching, saved jobs |
| Preparation | Resume upload, tailoring, cover letters and review screens |
| Browser assistance | Form-filling and submission paths for supported ATS workflows |
| Tracking | Application history, worker runs, screenshots and submission evidence |
| Operations | Docker Compose, separate worker, health endpoint, signed sessions |

ATS behavior changes. CAPTCHA, verification, unsupported forms and uncertain outcomes need manual attention. A prepared document is not proof of a submitted application.

## Screens

![Launchpad dashboard with sample data](docs/screenshots/kite-dashboard.png)

![Flights tracker showing application stages](docs/screenshots/kite-tracker.png)

The screenshots use the demo seed data (`npm run seed`), not a real job search.

## Guardrails

Kite is built so that nothing is sent to an employer without a visible decision from you:

- **Approve before sending (default).** Each prepared application waits in the review screen. Nothing is submitted until you click *Approve & send*.
- **Autopilot is off by default.** Turning it on lets Kite prepare matching applications on a schedule; matches still wait for your review.
- **Hands-off is a separate, explicit opt-in** (`autopilot_hands_off`, off by default). Only with it on does Kite skip your review and submit matches automatically.
- **Dry-run mode** (`agent_dry_run`, off by default) makes the apply bot fill forms but never click submit. Use it to test a new ATS before trusting it.
- **Submitted needs proof.** An application becomes *submitted* only when you confirm it, the apply bot reaches a confirmation page, or an ATS confirmation email arrives. Prepared materials alone never count.

## Architecture

```mermaid
flowchart LR
  UI[Browser] --> App[Next.js app<br/>UI + API]
  App --> DB[(SQLite<br/>profile, jobs, applications)]
  Worker[Worker<br/>Playwright apply bot] --> DB
  Worker --> ATS[ATS job forms]
  Worker --> Mail[IMAP mailbox<br/>confirmations and replies]
  App -. optional .-> Feeds[Job feeds]
  App -. optional .-> AI[AI providers]
```

### Components

- **UI and API:** Next.js 16, React 19, Tailwind CSS.
- **Persistence:** SQLite; profile, settings and history belong to the instance.
- **Automation:** Playwright worker, isolated browser contexts and queue processing.
- **Authentication:** scrypt password hashes and HMAC-signed, expiring session cookies.
- **Optional services:** external job feeds, AI providers and email integration when configured.

Storage is local to your deployment, but network operations can send data to job boards, employers, email services and configured AI providers. API usage may cost money.

## Start locally

Requires Node.js 22.12+ and npm.

```bash
git clone https://github.com/surendramatta/kite-job-agent.git
cd kite-job-agent
npm ci
cp .env.example .env.local
# Generate separate random secrets: openssl rand -hex 32
# Set KITE_SESSION_SECRET and KITE_WORKER_SECRET in .env.local.
npm run dev
```

Open http://localhost:3000 and create your owner account before exposing the service to anyone else. Upload your own resume and confirm profile details. Optional sample data: `npm run seed`.

For Docker, copy `.env.example` to `.env`, set both secrets, and run `docker compose up -d --build`. See [deployment notes](DEPLOY.md). Back up the data volume before upgrades.

## Supported ATS and live-account setup

Kite works fully offline with its built-in tools. Some features need accounts or keys that only you can create. This is what works out of the box and what needs your own credentials.

**Works without any keys**

- Free job feeds you can toggle in Controls: Remotive, Arbeitnow and RemoteOK.
- Company watchlists (`watch_companies`, e.g. `gh:acme, lever:acme`) that read live Greenhouse, Lever, Ashby, SmartRecruiters and Recruitee job boards.
- Resume parsing, matching, tailoring and cover letters using the local writer.

**Needs your own credentials (entered in Controls, stored only in your local database)**

- **Anthropic API key** (`anthropic_api_key`): AI-written cover letters. Without it, Kite uses the local writer.
- **Adzuna**, **JSearch (RapidAPI)** and **CareerJet**: optional extra job feeds. Each needs a free key or affiliate ID from its provider.
- **Email sync over IMAP** (`email_imap_host`, `email_imap_user`, `email_imap_pass`): imports ATS confirmations and recruiter replies, and supplies one-time verification codes to the apply bot. Off until you enable it. For Gmail, create an app password rather than using your account password.

**Apply bot coverage**

| ATS | What Kite does |
| --- | --- |
| Greenhouse | Dedicated form filler; fills and submits |
| Lever | Dedicated form filler; fills and submits |
| Ashby, Workable, SmartRecruiters, Recruitee, Workday | Generic form filler; success is not guaranteed |
| Anything else | Generic form filler; any submission it cannot confirm is marked *needs you* |

Kite detects the ATS from the job link and follows aggregator links to the company's real application form.

**Defaults**

- Autopilot is off. Nothing is prepared on a schedule until you enable it.
- Hands-off is off. Every prepared application waits for your approval.
- Dry-run is off. Once you approve an application, the bot submits it. Turn dry-run on in Controls to test a new form without submitting.

**Before you enable autopilot or hands-off**

Form automation breaks when an ATS changes its forms, and automated submission may conflict with a site's terms of use. Check each site's terms and test on dry-run first. CAPTCHAs are not solved by Kite and need you. Kite does not guarantee that a submission was accepted; confirm it in the receipt or with the employer.

## Verify changes

```bash
npm run check
python .github/scripts/check-secrets.py
```

Checks include authentication regression tests, a production build, a production-dependency audit and a common-credential-pattern scan in CI. They do not submit applications or validate a live employer integration.

## Scope and remaining work

This is a **single-owner beta**, not a multi-tenant SaaS. Do not share one instance with unrelated users.

Built in and tested: every page and API route except login, health and the worker endpoint requires a signed session (verified in the request proxy); the worker endpoint requires a server-to-server bearer secret; repeated failed sign-ins from one address lock that address out for 15 minutes; email classification and login throttling have unit tests.

Still requires validation in your own environment: provider and API-key configuration, IMAP email syncing against your mailbox, and real ATS submissions, which depend on each site's current form and anti-bot rules. Public hosting should also put the service behind TLS and a reverse proxy that sets a trustworthy `X-Forwarded-For`, because the login lockout keys on that header. Failed-login state is held in memory, so it resets on restart.

Read [SECURITY.md](SECURITY.md). Never commit resumes, databases, browser sessions or live credentials.

## License

MIT. See [LICENSE](LICENSE).

## Related projects

[HireFlow](https://github.com/surendramatta/HireFlow) explores a Firebase-backed application-preparation workspace. [JobFlow](https://github.com/surendramatta/jobflow) explores a PostgreSQL-backed review and tracking workflow.
