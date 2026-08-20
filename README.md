# PR Diff Writer

> I built this because I personally kept writing pull request descriptions as “fixed stuff,” and my team lead kept sending them back for missing context.

PR Diff Writer turns a raw `git diff` into a reviewer-friendly pull request description. It is intentionally narrow: paste the change, get a concrete summary, explain why it matters, call out review notes, and state the testing status without inventing evidence.

## The personal problem

After finishing a feature, I repeatedly lost time translating implementation details into a useful PR description. The frustrating part was not the code; it was reconstructing the “what changed, why, and what should I review?” story from a noisy diff. Other developers working in fast-moving repositories have the same friction. Success means turning a real diff into a copy-ready Markdown description in one focused workflow, rather than staring at an empty PR text box.

## Live deployment

The repository contains one Express service that serves both the frontend and backend. After deployment, use these two URLs:

| Surface | URL |
|---|---|
| Frontend | [Open PR Diff Writer](https://3200-ijht42efkm8olqr1lnmhy-2f5d8a99.sg1.manus.computer/) |
| Backend health | [Check `/health`](https://3200-ijht42efkm8olqr1lnmhy-2f5d8a99.sg1.manus.computer/health) |

The live sandbox demo runs with `DEMO_MODE=true` when no provider key is available, while production uses the real model path below. Demo mode is deterministic so reviewers can test the product flow without a secret; setting `DEMO_MODE=false` activates the OpenRouter call.

## AI integration

The AI call lives **only in `backend/server.js`**, inside the `POST /api/generate` handler. It reads `process.env.OPENROUTER_API_KEY`, sends the user’s diff to the OpenRouter Chat Completions API, and requests the exact model `openai/gpt-4o-mini`. The frontend calls only `/api/generate`; no frontend file contains an AI provider URL, API key, or provider-specific fetch call.

The prompt requires exactly four headings: `Summary`, `Why`, `Review notes`, and `Testing`. It also tells the model not to invent tests, metrics, or requirements that the diff cannot support. This is important because a PR description should increase reviewer confidence, not manufacture confidence.

## What I intentionally excluded

I excluded user accounts, saved history, repository OAuth, direct GitHub API access, automatic PR creation, and team collaboration. Those features would add authentication, permissions, persistent storage, and deployment complexity before validating the core problem. The first version is session-based and copy-first because the value is useful before persistence is necessary. I also excluded a second AI provider from the runtime path; the fallback is configuration-level, not another surface to maintain.

## Monthly cost calculation

The calculation below follows the challenge’s supplied rates for `openai/gpt-4o-mini`.

| Input | Arithmetic |
|---|---:|
| Input rate | $0.15 per 1,000,000 tokens |
| Output rate | $0.60 per 1,000,000 tokens |
| Average call | 600 input + 400 output tokens |
| Input cost per call | 600 / 1,000,000 × $0.15 = $0.000090 |
| Output cost per call | 400 / 1,000,000 × $0.60 = $0.000240 |
| Total cost per call | $0.000090 + $0.000240 = **$0.000330** |
| Expected monthly calls | 300 |
| Monthly model total | 300 × $0.000330 = **$0.099**, approximately **$0.10/month** |

This is the model usage estimate only. Hosting is assumed to use a free tier; if the hosting plan changes, that fixed hosting cost should be added separately.

## Run locally

```bash
cd backend
npm install
cp .env.example .env
# Add OPENROUTER_API_KEY and keep DEMO_MODE=false for real AI calls.
npm start
```

Open `http://localhost:3000`. For a working local walkthrough without a provider key, set `DEMO_MODE=true`; the endpoint then returns a deterministic description so the UI flow can be tested without pretending that a provider call succeeded.

## Test

```bash
cd backend
npm install
npm test
```

The smoke test checks validation, the health route, static frontend hosting, demo generation, and the missing-key safety path.

## Deploy to Render

Create a new Web Service from this repository. Set the root directory to `backend`, build command to `npm install`, and start command to `npm start`. Add `OPENROUTER_API_KEY`, `OPENROUTER_MODEL`, `PORT`, `DEMO_MODE=false`, and `APP_URL` as environment variables. After deploy, verify `/health`, then put the frontend and backend URLs in this README.

## Ownership notes

The backend validation, demo mode, prompt constraints, provider error mapping, and cost arithmetic were deliberate product decisions. The generated frontend includes the loading state, copy action, sample diff, and responsive layout so the core workflow is visible in a short live demo. In the walkthrough, I point to `demoDescription()` as the AI-assisted implementation area and explain why the provider call is isolated in the backend handler.
