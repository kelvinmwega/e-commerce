# Copilot Instructions

These instructions apply to all Copilot interactions in this repository — code suggestions, PR reviews, and chat.

## Language

Use **British English** in all generated comments, documentation, variable names, and user-facing strings.

Examples:
- "initialise" not "initialize"
- "colour" not "color" (in comments/docs — CSS class names follow Tailwind conventions)
- "organise" not "organize"
- "cancelled" not "canceled"
- "licence" (noun) / "license" (verb)
- "behaviour" not "behavior"

---

## Code Quality — Always Flag

### TypeScript

- No `any` types. Use `unknown`, a specific interface, or a type assertion with a named type (e.g. `as { accessToken?: string }`).
- Prefer `Record<string, unknown>` over `Record<string, any>` for open-ended objects.
- All function parameters and return types should be explicitly typed unless trivially inferred.
- Avoid non-null assertions (`!`) unless the value is guaranteed by the call context — add a comment explaining why.

### React / Next.js

- Never use `<a href="...">` for in-app navigation. Use `<Link>` from `next/link`.
- Never use `<img>` directly. Use `<Image>` from `next/image` with appropriate `sizes` and `alt` props.
- Client components (`'use client'`) must clean up side effects in `useEffect` return functions (timers, subscriptions, refs).
- Avoid `setState` on unmounted components — guard with an `isMounted` ref or `AbortController`.
- Server components should handle errors with `try/catch` and call `notFound()` or `redirect()` appropriately.

### Shell Scripts

- All scripts must start with `set -e` (exit on error).
- Never pipe through `grep` or `sed` to suppress output when the upstream command exit code matters — use flags like `--loglevel=error` or `2>/dev/null` instead.
- Never use `|| true` to silence failures unless the failure is genuinely optional — add a comment explaining why.

### API / Async

- Always handle promise rejections — either `await` with `try/catch` or chain `.catch()`.
- Never use `|| true` or swallow errors silently in build or install steps.
- When piping commands in shell, be aware that pipeline exit code defaults to the last command — use `pipefail` or avoid piping when the upstream exit code matters.

### API Response Envelope Consistency

All backend Lambda handlers in this project return a wrapped envelope:
```ts
{ success: boolean; data: T; message?: string }
```
via the shared `ok()` / `created()` helpers in `@layer/http`.

When writing or reviewing frontend API client functions (`apps/frontend/src/lib/api.ts`):

- **Always** type `fetchAPI<{ success: boolean; data: T }>` and return `response.data` — never `fetchAPI<T>` directly.
- Flag any function that calls `fetchAPI<T>` where `T` is the domain type (e.g. `fetchAPI<Product>`, `fetchAPI<Category>`) — this almost certainly means the envelope is not being unwrapped and the caller will receive `{ success, data }` instead of the actual resource.
- Cross-check: for every `GET /resource/:id` or `POST /resource` endpoint, confirm the frontend unwraps `response.data`.
- The only exceptions are endpoints that return a plain `{ message }` (e.g. delete operations) or routes proxied through Next.js API routes which handle unwrapping themselves.

### Security

- Never commit secrets, tokens, or credentials. Use environment variables.
- Validate and sanitise all user input on the backend before database operations.
- Prefer `npm ci` over `npm install` in CI/CD pipelines for deterministic installs.

---

## Code Style

- Prefer `const` over `let`; avoid `var`.
- Use early returns to reduce nesting.
- Keep functions small and single-purpose.
- Destructure props and parameters where it improves readability.
- Co-locate related logic — hooks, types, and components that belong together should live near each other.

---

## PR Review Priorities

When reviewing pull requests, flag the following in order of severity:

1. **Errors** — anything that will break the build, cause a runtime crash, or introduce a security vulnerability.
2. **Warnings** — ESLint violations, TypeScript `any` usage, missing error handling, silent failures.
3. **Best practices** — code style, readability, patterns inconsistent with the rest of the codebase.
4. **Suggestions** — optional improvements with clear rationale.

Do not flag stylistic preferences (tabs vs spaces, line length) — Prettier handles formatting.

---

## Stack Reference

- **Frontend**: Next.js 15, React 19, TypeScript, Tailwind CSS, shadcn/ui, NextAuth v4
- **Backend**: AWS Lambda, Node.js 20, TypeScript, MongoDB, Zod, Middy
- **Infra**: Terraform, AWS (API Gateway, ECS, ECR, CloudFront, Secrets Manager)
- **Monorepo**: npm workspaces — `apps/frontend`, `apps/backend`, `packages/shared-types`
