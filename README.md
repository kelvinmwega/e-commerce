<div align="center">

# Car Parts E-Commerce

**A cloud-native e-commerce proof of concept, built to learn AWS properly.**

Serverless API on Lambda · Next.js storefront on ECS Fargate · everything in Terraform · shipped by GitHub Actions

[![CI](https://github.com/kelvinmwega/e-commerce/actions/workflows/deploy.yml/badge.svg?branch=main)](https://github.com/kelvinmwega/e-commerce/actions/workflows/deploy.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

</div>

> **Status: finished as a learning project; infrastructure torn down.**
> Built between November 2025 and March 2026. The AWS stack was destroyed on 26 March 2026 through the repository's own destroy workflow, so there is no live demo. What remains is the artefact: the Terraform, the pipeline, the application code, and the decision records and learnings written alongside them. Deploys run only from a manual workflow dispatch, so a merge cannot rebuild the stack by accident.

## What was built

**A serverless API.** Five Lambda functions (auth, users, products, categories, health) behind an API Gateway HTTP API with a JWT authoriser. A shared Lambda layer carries the MongoDB connection pool, structured logging, JWT and bcrypt helpers, Zod validation and S3 uploads, so each handler is a thin function. Product images go to S3 and are served through CloudFront. Data lives in MongoDB Atlas.

**A storefront.** Next.js 15 on the App Router with React 19 and shadcn/ui. Sign-in is NextAuth with a credentials provider that calls the API and keeps the returned JWT in an HTTP-only session cookie. There is a public catalogue with product pages, a user dashboard, an admin area with products, categories, orders and users, a PWA manifest with an offline page, and a dark mode.

**Infrastructure as code.** Thirteen Terraform modules cover networking, security (IAM, Secrets Manager, KMS, WAF), the Lambda functions, API Gateway, MongoDB Atlas, S3, observability (CloudWatch dashboards and alarms, X-Ray), ECR, the ECS cluster and service, the load balancer, CloudFront and DNS. Two environments, `test` and `prod`, differ only by a tfvars file. State sits in S3 with DynamoDB locking.

**A pipeline.** Eight GitHub Actions jobs: build shared types, validate Terraform, backend CI, frontend CI, apply the foundation, build and push the container image, apply the ECS service with the SHA-tagged image, then health-check both ends and write a summary. The apply is split in two because ECR has to exist before an image can be pushed to it.

**What it is not.** There is no cart, checkout, payment or fulfilment; the admin orders page is a shell. This is a catalogue-and-auth platform that exercises the cloud, not a shop.

## Architecture

```mermaid
flowchart TB
    Browser["Browser"]
    GHA["GitHub Actions<br/>esbuild · Docker · Terraform"]
    ATLAS[("MongoDB Atlas")]

    subgraph AWS["AWS · us-east-1"]
        CFA["CloudFront<br/>storefront"]
        ALB["Application Load Balancer"]
        ECS["ECS Fargate<br/>Next.js 15 · standalone output"]
        ECR["ECR"]
        APIGW["API Gateway HTTP API<br/>JWT authoriser"]
        LAMBDA["Lambda × 5<br/>auth · users · products · categories · health"]
        LAYER["Shared layer<br/>db · http · jwt · bcrypt · s3 · logger · validation"]
        SM["Secrets Manager + KMS"]
        S3["S3<br/>product images"]
        CFI["CloudFront<br/>images"]
        OBS["CloudWatch + X-Ray"]
    end

    Browser --> CFA --> ALB --> ECS
    ECS -->|"REST + JWT"| APIGW --> LAMBDA
    LAMBDA --- LAYER
    LAMBDA --> SM
    LAMBDA --> S3
    LAMBDA --> ATLAS
    LAMBDA --> OBS
    Browser --> CFI --> S3
    GHA -->|"docker push"| ECR
    ECR -.->|"pulled on deploy"| ECS
    GHA -->|"terraform apply"| AWS

    style ECS fill:#0070f3,color:#fff
    style LAMBDA fill:#ff9900,color:#fff
    style ATLAS fill:#13aa52,color:#fff
```

The frontend did not start on ECS. It launched on Vercel and moved mid-project, and [ADR-002](docs/ADR-002-AWS-FRONTEND-HOSTING.md) is honest about why: the point of the project was to run the whole thing on AWS and learn the container path, and Vercel was making the interesting half invisible. Cost and complexity went up, and the record says so. Amplify, App Runner and Lambda@Edge were each considered and rejected on the way.

The backend's shape comes from an earlier migration, recorded in [ADR-001](docs/ADR-001-SERVERLESS-INFRASTRUCTURE.md): a NestJS monolith became five independently bundled Lambdas sharing one layer. [POC-LEARNINGS.md](docs/POC-LEARNINGS.md) is the write-up of what that cost and what it bought, with the cold-start and bundle-size numbers.

The full reference, with the monorepo layout, the module table and the auth sequence, is in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Tech

| Layer          | Choice                                                                            |
| -------------- | --------------------------------------------------------------------------------- |
| Frontend       | Next.js 15 (App Router, RSC), React 19, TypeScript 5.7, Tailwind CSS 3, shadcn/ui |
| Auth           | NextAuth v4 credentials provider, JWT issued by the API                           |
| API            | AWS Lambda (Node.js 20) bundled with esbuild, Middy, API Gateway HTTP API         |
| Data           | MongoDB Atlas via the Node driver; S3 for images                                  |
| Hosting        | ECS Fargate behind an ALB and CloudFront; Docker multi-stage build                |
| Infrastructure | Terraform 1.10, thirteen modules, S3 state with DynamoDB locking                  |
| CI/CD          | GitHub Actions, eight jobs, manual-dispatch deploys                               |
| Repo           | npm workspaces, Husky and lint-staged, ESLint, Prettier                           |

## Running it

The storefront runs locally. The API does not: it is a set of Lambda handlers with no local server, so the catalogue pages need a deployed API to talk to.

```bash
npm install
npm run build -w packages/shared-types
cp apps/frontend/.env.example apps/frontend/.env.local   # set NEXTAUTH_SECRET and NEXT_PUBLIC_API_URL
npm run dev:frontend                                     # http://localhost:3000
```

Deploying your own `test` environment needs an AWS account, a MongoDB Atlas project and the secrets listed in [docs/CI-CD.md](docs/CI-CD.md); after that it is one manual run of the CI and Deploy workflow. Setup, the workspace rules that catch people out, and the full command reference are in [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).

## How this was built

This repository was built with an AI pair, and the way that worked is part of what it demonstrates.

- **Claude Code did the day-to-day pairing.** Each workspace has its own `CLAUDE.md` ([root](CLAUDE.md), [frontend](apps/frontend/CLAUDE.md), [backend](apps/backend/CLAUDE.md), [infrastructure](infrastructure/CLAUDE.md), [CI](.github/CLAUDE.md)) so that every session starts with the conventions, the commands and the constraints already loaded rather than rediscovered. Commits it helped write carry a `Co-Authored-By` trailer.
- **GitHub Copilot reviewed every pull request** under [`.github/copilot-instructions.md`](.github/copilot-instructions.md). Several PRs in the history exist only to answer its review comments.
- **Kai** is the name given to the Claude Code persona that paired on the DevOps track: [PROJECT-DEVOPS-PLAN.md](docs/PROJECT-DEVOPS-PLAN.md), a study plan for the AWS DevOps Professional exam that used this repository as the hands-on lab. Kai is credited as a co-author in that spirit. Kai is a Claude session with a name, not a person.
- **Decisions were written down as they were made.** Two ADRs, the POC learnings, a migration summary and refactoring guide from the React 16 to Next.js move, and two plans that were never executed and are kept anyway. The map is in [docs/README.md](docs/README.md).
- **The commit history was tidied before publication.** Early commit subjects from a long CI-debugging afternoon were reworded and one author identity normalised; the code, dates and co-author trailers are as they were.

## What I would do differently

- **Federate CI to AWS.** The workflow authenticates with a static IAM access-key pair in repository secrets. OIDC with a scoped deploy role is the right shape, and the project after this one does that.
- **Write tests first, not last.** No unit tests were written. The only automated suite is the backend end-to-end run against a deployed environment, so a green build proves the code compiles, not that it behaves.
- **Give the API a local runtime.** Every backend change went through a deploy to `test`. A local Lambda runtime would have removed that loop from everyday development.
- **Pick the database for the network, not the price.** MongoDB Atlas M0 has no VPC peering and no backups, and those two constraints shaped more of the networking design than they should have. The unexecuted [DynamoDB plan](docs/DYNAMODB-MIGRATION-PLAN.md) was the answer.
- **Keep one lockfile.** The Lambda layer's separate `package.json` was deliberate but is the sharpest edge in the repo, and dependency alerts accumulate in it twice as fast.

## Documentation

| Document                                                  | What it covers                                                       |
| --------------------------------------------------------- | -------------------------------------------------------------------- |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)              | System diagram, monorepo layout, stack, Terraform modules, auth flow |
| [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)                | Local setup, workspace rules, commands, quality gates, testing       |
| [docs/CI-CD.md](docs/CI-CD.md)                            | Pipeline jobs, manual deploys, required secrets, teardown            |
| [docs/ADR-001](docs/ADR-001-SERVERLESS-INFRASTRUCTURE.md) | Why the backend is Lambda, API Gateway and Atlas                     |
| [docs/ADR-002](docs/ADR-002-AWS-FRONTEND-HOSTING.md)      | Why the frontend moved from Vercel to ECS Fargate                    |
| [docs/POC-LEARNINGS.md](docs/POC-LEARNINGS.md)            | What the serverless migration cost and bought, with numbers          |
| [docs/README.md](docs/README.md)                          | The full map, including the per-workspace guides                     |

## Licence

[MIT](LICENSE).

## Author

**Kelvin Mwega**, Cloud Application Developer and AI-Cloud Architect, founder of [App Artery](https://github.com/App-Artery).
[GitHub](https://github.com/kelvinmwega) · [LinkedIn](https://www.linkedin.com/in/kelvinmwega) · kmwega@thrivy.co.ke
