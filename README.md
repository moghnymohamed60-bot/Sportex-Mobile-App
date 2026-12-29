# Sportex

Sports club and academy management for Egyptian clubs. One system serves many clubs. **Your club. One loop.**

The member app, the coach app and the web console for doctors, club admins and gate staff are complete, with demo data. Before a real club uses it, it still needs a Paymob account, a server with HTTPS, and a test on real phones.

## Run it with XAMPP

You need [XAMPP](https://www.apachefriends.org), Node 22.18 or newer and pnpm 10. No Docker.

1. In the XAMPP Control Panel, press Start next to MySQL.
2. In this folder, run:

```sh
pnpm install
pnpm xampp
```

The first start writes `apps/api/.env`, builds everything, creates the database `sportex` with the demo club, and starts the API, the app in a browser and the staff console. Press Ctrl+C to stop them. After changing code or pulling a new version, run `pnpm xampp --build`.

| What                 | Where                                                   |
| -------------------- | ------------------------------------------------------- |
| Member and coach app | http://localhost:8081                                   |
| The app in a phone   | http://localhost:8081/phone                             |
| Staff console        | http://localhost:3001                                   |
| API documentation    | http://localhost:3000/api/docs                          |
| Database             | http://localhost/phpmyadmin, while Apache runs in XAMPP |
| Emails sent          | text files in `apps/api/.local/mail`                    |
| Uploaded files       | `apps/api/.local/files`                                 |

To see the app in a phone frame inside VS Code or Antigravity, press Ctrl+Shift+B, or run `Simple Browser: Show` with http://localhost:8081/phone.

Sign-up codes and password reset links are in the email files. If the root user of your MySQL has a password, write it in `DATABASE_URL` and `TEST_DATABASE_URL` in `apps/api/.env`.

To start again with a fresh demo club, stop Sportex, delete the database `sportex` in phpMyAdmin and the folder `apps/api/.local`, and run `pnpm xampp`.

`MAIL_DIR` and `STORAGE_DIR` replace the mail server and the file storage. Both are refused in production.

## Run it with Docker

```sh
docker compose up --build
```

This starts MySQL, applies the migrations, creates the demo club and starts the API, the app in a browser and the staff console.

| What                 | Where                               |
| -------------------- | ----------------------------------- |
| Member and coach app | http://localhost:8081               |
| Staff console        | http://localhost:3001               |
| API health           | http://localhost:3000/api/v1/health |
| API documentation    | http://localhost:3000/api/docs      |
| Emails sent          | http://localhost:8025               |
| File storage         | http://localhost:9001               |

If another program already uses port 3306 or 9001, such as a MySQL installed on Windows, choose other ports in a file named `.env` next to `docker-compose.yml`:

```sh
MYSQL_PORT=3308
STORAGE_CONSOLE_PORT=9002
```

Then use the same MySQL port in `DATABASE_URL` and `TEST_DATABASE_URL` in `apps/api/.env`.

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

## Staff console

```sh
pnpm --filter @sportex/console dev
```

Open http://localhost:3001. Doctors get the injury inbox and recovery plans. Club admins get requests, memberships, visitors, courts, trips and news. Gate staff get the pass check. Members and coaches are sent to the mobile app.

The browser never sees a login token: the console keeps it in a cookie that scripts can't read, and calls the API itself. The camera needs HTTPS or `localhost`. A pass can also be typed in.

| Variable             | Use                                                                         |
| -------------------- | --------------------------------------------------------------------------- |
| `CONSOLE_URL`        | Address staff open. Requests from any other address are refused. Use HTTPS. |
| `API_URL`            | Address of the API as the console reaches it, such as `http://api:3000`.    |
| `S3_PUBLIC_ENDPOINT` | Address of the file storage, so that pictures and papers may show.          |

In production, put the console behind a proxy that sets `X-Forwarded-For` itself, and set `TRUST_PROXY` for the API. Run one copy of the console: it holds token renewals in memory, and two copies could log someone out.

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

To build an Android app that talks to the API on your own computer, you need Java 17 and the Android SDK:

```sh
SPORTEX_LOCAL_BUILD=1 pnpm --filter @sportex/mobile android:build
```

The file is `apps/mobile/android/app/build/outputs/apk/release/app-release.apk`. Leave `SPORTEX_LOCAL_BUILD` out for a real build: it allows plain HTTP, which the real app refuses. A real build also needs `EXPO_PUBLIC_API_URL` with an HTTPS address and your own signing key.

Password reset links and sign-up codes arrive at http://localhost:8025. Reset links open the app at `APP_URL`.

In development, `/gallery/<name>` shows one shared component at a time, for example `/gallery/success-button`. The names are in `apps/mobile/src/gallery/Gallery.tsx`.

After changing a file in `packages/ui/assets/icons`, run `pnpm --filter @sportex/ui icons`.

## Test it

```sh
pnpm test
```

The tests need MySQL, from XAMPP or from `docker compose up -d mysql storage`. Without a storage server, the one test of S3 storage is skipped. Each run creates its own database and drops it afterwards.

These suites use the whole system in a browser. Each needs a fresh demo club:

```sh
docker compose down --volumes   # deletes the local demo data
docker compose up --build --detach --wait app console
pnpm --filter @sportex/e2e exec playwright install chromium
pnpm --filter @sportex/e2e e2e
```

| Suite              | What it does                                                                                                                                |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `@sportex/e2e`     | The 10 workflows of the brief, with members, coach, doctor, admin and gate together. Accessibility and lost connection on every app screen. |
| `@sportex/console` | Every page of the staff console.                                                                                                            |

The Android app is tested with [Maestro](https://maestro.mobile.dev) on an emulator: paying, inviting a visitor, staying logged in, making the PDF with your data and taking attendance. Start the emulator and a fresh demo club, build the app as above, then run `apps/mobile/maestro/run.sh`.

GitHub runs all of this for every pull request.

## API settings

`apps/api/.env.example` lists them all. These matter in production:

| Variable                | Use                                                                                                        |
| ----------------------- | ---------------------------------------------------------------------------------------------------------- |
| `JWT_SECRET`            | Signs logins. Use a long random value and keep it secret.                                                  |
| `SMTP_URL`, `MAIL_FROM` | Mail server and sender.                                                                                    |
| `APP_URL`               | Address that reset links open. Use HTTPS.                                                                  |
| `API_URL`               | Address of this API for phones and Paymob. Use HTTPS.                                                      |
| `PAYMENT_PROVIDER`      | `paymob` in production. `mock` is refused there.                                                           |
| `PAYMOB_*`              | Keys and integration ids from the Paymob dashboard, see below.                                             |
| `CORS_ORIGINS`          | Web addresses that may call the API, separated by commas.                                                  |
| `CONSOLE_URL`           | Address of the staff console, for reset links. Use HTTPS.                                                  |
| `TRUST_PROXY`           | Proxies in front of the API, for correct rate limits: how many, or their addresses, such as `uniquelocal`. |
| `CLAMAV_URL`            | ClamAV virus scanner, such as `tcp://clamav:3310`. Required.                                               |
| `S3_*`                  | File storage. `S3_PUBLIC_ENDPOINT` is the address phones use.                                              |

The limits on logins and codes are counted in memory, so run one copy of the API, or give the counter a shared store such as Redis first.

Paymob needs `PAYMOB_SECRET_KEY`, `PAYMOB_PUBLIC_KEY`, `PAYMOB_HMAC_SECRET`, `PAYMOB_CARD_INTEGRATION_ID` and `PAYMOB_WALLET_INTEGRATION_ID`. The API gives Paymob its webhook address with each payment, so `API_URL` must be reachable from the internet.

## Demo accounts

The demo club has data for 5 to 11 December 2026. `DEMO_NOW` makes the club screens show that week. Logins, codes and account deletion always use the real time. Remove it to use today's date. It is refused in production.

The password is `Sportex#2026`, or the value of `SEED_PASSWORD`. Doctors, admins and gate staff use the web console, everyone else the app.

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
apps/e2e          Browser tests of the whole system
apps/console      Next.js console for doctors, club admins and the gate
apps/mobile       Expo app for members and coaches
packages/shared   Error codes and helpers shared by the API, the app and the console
packages/ui       Design tokens and shared mobile components
docs/decisions.md Choices that differ from the brief or from Figma
```
