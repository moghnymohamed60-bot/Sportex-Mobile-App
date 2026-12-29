# Decisions

## Differences from the brief

- **Prisma 7, not 8.** Prisma 8 supports MySQL only in early access.
- **RustFS, not MinIO, for local files.** MinIO images are no longer on Docker Hub. Both speak S3, so the app code is the same.
- **TypeScript 6, not 7.** The NestJS 12 tools target TypeScript 6.

## Differences from Figma in the shared components

- **Blue text uses ink (#1257D6).** Figma's blue text on the page background has a contrast of 4.26. The brief asks for 4.5, and ink gives 5.81. Blue buttons keep #176BFF.
- **Grey text is always steel (#56647A).** Figma also uses four near-identical greys, and some of them miss 4.5.
- **Filter chips are at least 44 wide** and have a 44 high touch area. They look 28 high, as in Figma.
- **Tabs are spaced evenly.** In Figma the row sits about 4 points left of centre.
- **Tagline.** Figma says "Your whole club. One loop." The app uses the brief's "Your club. One loop."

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
