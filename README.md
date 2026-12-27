# jps.fyi

A personal URL shortener built with Next.js, Upstash Redis and Auth0.

## Routes

| Path                                | Behavior                                              |
| ----------------------------------- | ----------------------------------------------------- |
| `/<slug>`                           | Redirects to the destination URL and counts the visit |
| `/links`                            | Create, edit and delete links. Requires sign-in       |
| `/`                                 | Redirects to `/links` when signed in, otherwise 404   |
| `/auth/*`                           | Login, logout and callback, handled by the Auth0 SDK  |
| `/m/<file>`, `media.jps.fyi/<path>` | Proxies to Cloudinary                                 |

Anyone who can sign in to the Auth0 application can manage links, so limit who can sign up there.

Slugs can't start with `links`, `auth`, `api/`, `_next/` or `favicon.ico`, or contain characters that a URL would encode, such as spaces, `?` or `#`.

## Setup

Requires Node 26 (see `.nvmrc`) and pnpm. pnpm downloads and runs the version pinned in the `packageManager` field of `package.json` itself.

```bash
npm install -g pnpm
pnpm install
cp .env.example .env
pnpm dev
```

Fill in `.env` before starting:

| Variable                                                 | Value                                                                                    |
| -------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `APP_BASE_URL`                                           | Where the app runs, e.g. `http://localhost:3000`                                         |
| `AUTH0_DOMAIN`, `AUTH0_CLIENT_ID`, `AUTH0_CLIENT_SECRET` | From the Auth0 application                                                               |
| `AUTH0_SECRET`                                           | Random 32-byte hex string (`openssl rand -hex 32`)                                       |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`     | From the Upstash database. Use one dedicated to this app: every key is treated as a link |
| `NEXT_PUBLIC_BASE_URL`                                   | Prefix for short links, without a trailing slash                                         |

In Auth0, allow `<APP_BASE_URL>/auth/callback` as a callback URL and `<APP_BASE_URL>` as a logout URL.

## Checks

Lint and format with [Biome](https://biomejs.dev/): `pnpm check` to report, `pnpm check:fix` to apply safe fixes.
