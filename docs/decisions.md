# Decisions

## Differences from the brief

- **Prisma 7, not 8.** Prisma 8 supports MySQL only in early access.
- **RustFS, not MinIO, for local files.** MinIO images are no longer on Docker Hub. Both speak S3, so the app code is the same.
- **TypeScript 6, not 7.** The NestJS 12 tools target TypeScript 6.

## How the data works

- **Clubs.** Every club-owned table has `club_id`. Feature code uses `PrismaService.forClub(clubId)`, which adds the club to every query. Prisma does not pass nested reads and writes through it, so load a row with the club client before using its id.
- **Double booking.** `booking_slots` has one row per booked hour and a unique key on court and time. Cancelling a booking deletes its rows.
- **Standings.** The table is computed from `matches` plus the `base_*` totals, which hold games between other clubs.
- **Coach and medical data.** A coach may read `clearances.status` only. Reports, cases and plans are separate tables.
- **Money** is stored in piastres. **Times** are stored in UTC.

## Where Figma disagrees with itself

- **Match results.** The coach and member screens show different dates and scores for the same games. The seed uses the member screens, because the dashboard and standings agree with each other.
- **League points.** Ahly on 17 and second place on 15 are only possible with a drawn game, so the seed has one between Ahly and Zamalek.
- **Haya's recovery plan.** Haya has an active injury on My Recovery but is cleared on every coach screen. The seed gives that plan to Zeina, who is on medical hold.
- **Family names.** Frame names say Salma Ahmed and Youssef Ahmed. The screens say Tanany, so the seed does too.
- **Shooting numbers.** Alia's 2.5 / 4.5 field goals are not possible. The seed uses 3 / 5, which gives the 8 points shown.
