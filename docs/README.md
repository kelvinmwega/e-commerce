# Documentation map

What each document is and who it is for. `npm run check:docs` verifies that every relative link in the repository resolves; it cannot tell you whether the prose is still true.

## Root

| File                        | What it is                                                            |
| --------------------------- | --------------------------------------------------------------------- |
| [`README.md`](../README.md) | Front door: what was built, status, architecture, how it was built    |
| [`CLAUDE.md`](../CLAUDE.md) | Monorepo context for AI assistants and humans: layout, commands, auth |
| [`LICENSE`](../LICENSE)     | MIT                                                                   |

## Reference

| File                                                       | What it is                                                                   |
| ---------------------------------------------------------- | ---------------------------------------------------------------------------- |
| [`ARCHITECTURE.md`](ARCHITECTURE.md)                       | System diagram, monorepo layout, stack, Terraform modules, auth flow         |
| [`DEVELOPMENT.md`](DEVELOPMENT.md)                         | Local setup, workspace rules, commands, quality gates, testing, contributing |
| [`CI-CD.md`](CI-CD.md)                                     | Pipeline jobs, manual deploys, required secrets, teardown                    |
| [`ENVIRONMENT_SETUP.md`](ENVIRONMENT_SETUP.md)             | Frontend environment files, validation and the API client                    |
| [`AUTH_FLOW_DOCUMENTATION.md`](AUTH_FLOW_DOCUMENTATION.md) | Sequence diagrams for sign-up, sign-in and protected routes                  |

## Decisions and learnings

| File                                                                           | What it is                                                              |
| ------------------------------------------------------------------------------ | ----------------------------------------------------------------------- |
| [`ADR-001-SERVERLESS-INFRASTRUCTURE.md`](ADR-001-SERVERLESS-INFRASTRUCTURE.md) | Why the backend is Lambda, API Gateway and MongoDB Atlas                |
| [`ADR-002-AWS-FRONTEND-HOSTING.md`](ADR-002-AWS-FRONTEND-HOSTING.md)           | Why the frontend moved from Vercel to ECS Fargate behind CloudFront     |
| [`POC-LEARNINGS.md`](POC-LEARNINGS.md)                                         | What the NestJS-to-serverless migration taught, with metrics            |
| [`MIGRATION_SUMMARY.md`](MIGRATION_SUMMARY.md)                                 | The React 16 to Next.js 15 frontend migration                           |
| [`REFACTORING_GUIDE.md`](REFACTORING_GUIDE.md)                                 | Component-by-component notes from that migration                        |
| [`NEXT-PHASE-PLAN.md`](NEXT-PHASE-PLAN.md)                                     | The plan that was never executed: serverless optimisation and hardening |
| [`DYNAMODB-MIGRATION-PLAN.md`](DYNAMODB-MIGRATION-PLAN.md)                     | The planned move off MongoDB Atlas M0                                   |
| [`PROJECT-DEVOPS-PLAN.md`](PROJECT-DEVOPS-PLAN.md)                             | The AWS DevOps Professional study plan built on this repo               |

## Per-workspace guides

| File                                                                    | What it is                                               |
| ----------------------------------------------------------------------- | -------------------------------------------------------- |
| [`apps/frontend/CLAUDE.md`](../apps/frontend/CLAUDE.md)                 | Next.js patterns, routes, components, environment        |
| [`apps/backend/CLAUDE.md`](../apps/backend/CLAUDE.md)                   | Lambda handler patterns, the shared layer, constraints   |
| [`infrastructure/CLAUDE.md`](../infrastructure/CLAUDE.md)               | Terraform modules, state, environments                   |
| [`.github/CLAUDE.md`](../.github/CLAUDE.md)                             | Workflow design, caching, secrets                        |
| [`.github/copilot-instructions.md`](../.github/copilot-instructions.md) | Conventions Copilot applies when reviewing pull requests |
