# Sportex

Sports club and academy management for Egyptian clubs. One system serves many clubs. **Your club. One loop.**

Status: phase 1 of 10 (foundation). There is no mobile app or web console yet.

## Run it

You need Docker.

```sh
docker compose up --build
```

This starts MySQL, applies the migrations, creates the demo club and starts the API.

| What              | Where                               |
| ----------------- | ----------------------------------- |
| API health        | http://localhost:3000/api/v1/health |
| API documentation | http://localhost:3000/api/docs      |
| Emails sent       | http://localhost:8025               |
| File storage      | http://localhost:9001               |

## Work on it

You need Node 22.18 or newer and pnpm 10.

```sh
pnpm install
cp apps/api/.env.example apps/api/.env
docker compose up -d mysql
pnpm build
pnpm --filter @sportex/api db:migrate
pnpm --filter @sportex/api db:seed
pnpm --filter @sportex/api start
```

## Test it

```sh
pnpm test
```

The tests need the MySQL server from `docker compose up -d mysql`. Each run creates its own database and drops it afterwards.

## Demo accounts

The password is `Sportex#2026`, or the value of `SEED_PASSWORD`. Login arrives in phase 3.

| Role                       | Email                            |
| -------------------------- | -------------------------------- |
| Player (Basketball U16)    | `haya.tanany@example.com`        |
| Player on medical hold     | `zeina.mahmoud@example.com`      |
| Main member, Haya's father | `ahmed.tanany@example.com`       |
| Affiliate member over 21   | `omar.khalil@example.com`        |
| Coach                      | `ahmed.samir@coach.gezira.club`  |
| Doctor                     | `nour.hassan@doctor.gezira.club` |
| Club admin                 | `admin@gezira.club`              |
| Gate                       | `gate@gezira.club`               |

Member 204540, born 2 October 1998, has no login yet, for trying sign-up.

## Layout

```
apps/api          NestJS API, Prisma schema, migrations and demo seed
packages/shared   Error codes and helpers shared by the API and the apps
docs/decisions.md Choices that differ from the brief or from Figma
```
