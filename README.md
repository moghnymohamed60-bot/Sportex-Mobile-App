# Sportex

Sports club and academy management for Egyptian clubs. One system serves many clubs. **Your club. One loop.**

Status: phase 7 of 10 (visitor passes and trips) is done. Accounts, the member screens, court booking, Payments, sport registration, renewals, the change to main membership, the family screens, visitor passes and trips work. The coach screens and the web console are not built yet. Until the console exists, a club admin answers requests, and the gate checks passes, through the API (`/admin/...` and `/gate/...` in the API documentation).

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
docker compose up -d mysql mail storage
pnpm build
pnpm --filter @sportex/api db:migrate
pnpm --filter @sportex/api db:seed
pnpm --filter @sportex/api start
```

## Mobile app

```sh
pnpm --filter @sportex/mobile start
```

Press `w` for the browser, or scan the code with Expo Go. The app looks for the API at `http://localhost:3000/api/v1`. On a phone or emulator, set the address of your computer first:

```sh
EXPO_PUBLIC_API_URL=http://192.168.1.10:3000/api/v1 pnpm --filter @sportex/mobile start
```

Pictures come straight from the file storage, so set `S3_PUBLIC_ENDPOINT` to the same computer too, for example `http://192.168.1.10:9000`.

Payment pages open in the phone's browser, so set `API_URL` in `apps/api/.env` to that address as well, for example `http://192.168.1.10:3000`. The demo payment page moves no money. It approves the card that is filled in, and `4000 0000 0000 0002` is declined.

Push messages need an EAS project id in `apps/mobile/app.json` (`extra.eas.projectId`). Without it, messages still arrive in the app's own list.

Uploaded papers are checked for viruses when a scanner is set. To try it, run `docker compose --profile scan up -d clamav` and set `CLAMAV_URL=tcp://localhost:3310` in `apps/api/.env`. Without a scanner, development checks the file type only.

Password reset links and sign-up codes arrive at http://localhost:8025. Reset links open the app at `APP_URL`.

In development, `/gallery/<name>` shows one shared component at a time, for example `/gallery/success-button`. The names are in `apps/mobile/src/gallery/Gallery.tsx`.

After changing a file in `packages/ui/assets/icons`, run `pnpm --filter @sportex/ui icons`.

## Test it

```sh
pnpm test
```

The tests need the servers from `docker compose up -d mysql storage`. Each run creates its own database and drops it afterwards.

## API settings

`apps/api/.env.example` lists them all. These matter in production:

| Variable                | Use                                                             |
| ----------------------- | --------------------------------------------------------------- |
| `JWT_SECRET`            | Signs logins. Use a long random value and keep it secret.       |
| `SMTP_URL`, `MAIL_FROM` | Mail server and sender.                                         |
| `APP_URL`               | Address that reset links open. Use HTTPS.                       |
| `API_URL`               | Address of this API for phones and Paymob. Use HTTPS.           |
| `PAYMENT_PROVIDER`      | `paymob` in production. `mock` is refused there.                |
| `PAYMOB_*`              | Keys and integration ids from the Paymob dashboard, see below.  |
| `CORS_ORIGINS`          | Web addresses that may call the API, separated by commas.       |
| `TRUST_PROXY`           | Number of proxies in front of the API, for correct rate limits. |
| `CLAMAV_URL`            | ClamAV virus scanner, such as `tcp://clamav:3310`. Required.    |
| `S3_*`                  | File storage. `S3_PUBLIC_ENDPOINT` is the address phones use.   |

Paymob needs `PAYMOB_SECRET_KEY`, `PAYMOB_PUBLIC_KEY`, `PAYMOB_HMAC_SECRET`, `PAYMOB_CARD_INTEGRATION_ID` and `PAYMOB_WALLET_INTEGRATION_ID`. The API gives Paymob its webhook address with each payment, so `API_URL` must be reachable from the internet.

## Demo accounts

The demo club has data for 5 to 11 December 2026. `DEMO_NOW` makes the club screens show that week. Logins, codes and account deletion always use the real time. Remove it to use today's date. It is refused in production.

The password is `Sportex#2026`, or the value of `SEED_PASSWORD`. Doctors, admins and gate staff can log in, but the app sends them to the web console, which is not built yet.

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

To try sign-up, use member ID `204540`, born 2 October 1998, with `laila.mostafa@example.com`. A demo database from before this member had an email needs a fresh seed.

## Layout

```
apps/api          NestJS API, Prisma schema, migrations and demo seed
apps/mobile       Expo app for members and coaches
packages/shared   Error codes and helpers shared by the API and the apps
packages/ui       Design tokens and shared mobile components
docs/decisions.md Choices that differ from the brief or from Figma
```
