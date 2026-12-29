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
- **Tagline.** "Your whole club. One loop.", as on the logo sheet.
- **Colours come from the brand sheet**, not from Figma: Midnight Navy #101B2D and Ice White #F4F7FB, where Figma has #10182D and #F4F7F8. Electric Blue and Neon Lime are the same in both. Grey text stays #56647A, because Steel Grey #68758A has a contrast of 4.34 on Ice White.
- **The splash is Midnight Navy from its first frame.** Figma starts on a darker navy that is not on the brand sheet.
- **The logo has the straight lane ends of the Figma file.** The first logo sheet draws them slightly curved.

## Sign-up

- **Birth date, then an emailed code.** The brief asks for a code and Figma asks for the birth date. The app uses both. The code screen is new and follows the first sign-up screen.
- **The email must be the one in the club record.** Otherwise anyone who knows a member's number and birth date could open the account with their own email. A member with no email on file has to ask the club to add it.
- **Members under 18 need guardian consent in the club record** before they can sign up.
- **Name comes from the club record and phone is not asked.** The brief lists both, but Figma shows the record instead, and nothing uses the phone number yet.
- **The club is asked only when there are several**, because membership numbers repeat across clubs.
- **The birth date is typed as day, month and year** in a sheet. Scrolling a calendar back many years is slow.
- **A code lasts 10 minutes and five guesses.** One member's number can be checked 10 times an hour, from any address.

## Login and password reset

- **The account type appears after a correct login.** Figma shows it before. That would tell anyone who types an email whether it has an account.
- **The member label says Main or Affiliate member**, not Figma's "Sports Member", because those are the types in the brief.
- **Choosing the new password has no Figma screen.** It reuses the reset card and the sign-up password rules.
- **Login errors** use the current login layout, not the older "Login failed" frame.
- **Five wrong passwords lock the account for 15 minutes.** A reset link works once, for 30 minutes. Using it logs out every device.
- **Refresh tokens are used once.** Using an old one again ends that login, because it may have been stolen.
- **Every API route must say who may use it.** A route that doesn't is refused.
- **Rate limits are counted in each API process.** Before running more than one, move them to shared storage.
- **Phones keep tokens in SecureStore.** The browser build uses session storage and is for development only.

## Member area

- **`DEMO_NOW` moves the club's calendar only.** The seed describes one week. Security always uses the real clock.
- **Deleting an account.** Login stops at once, and future bookings are cancelled. After 30 days the personal data is erased. Payment and medical records stay without a name, because clubs have to keep them.
- **Two-step verification sends a code by email**, with the same limits as sign-up codes.
- **Changing the password logs out every other device.**
- **Photos and pictures are private files.** Phones get links that work for one hour. An uploaded photo is used only if it is a JPG, PNG or WebP of up to 5 MB.
- **The delete-account text says what really happens.** Figma lists payment history as deleted, but clubs have to keep it.
- **News list, help, contact, change password and the lock screen have no Figma frame.** They reuse the nearest existing cards.
- **Standings open from the dashboard.** Figma draws the screen without an entry point elsewhere.
- **The match on Friday comes from the matches table**, so it reads "vs Ahly U16" and not Figma's "Friendly game".
- **The day view moves to the real next day.** In Figma, Friday goes back to the same week's Saturday.
- **Last 5 games shows 19 assists.** Figma's 18 does not match the games it lists.
- **Dates and times use the club's time zone**, also when the phone is somewhere else.
- **Face ID asks when the app starts.** It is a lock on this phone; the password still logs in to the account.
- **Calendar sync copies the next four weeks** to a calendar on the phone and refreshes it each time the app starts.
- **Notification switches decide about phone alerts.** The list in the app always gets the message.
- **Destinations of later phases open a "Not ready yet" screen**, so that no button is dead.

## Booking and payments

- **The payment provider takes the card details on its own page.** Figma has no card form, and this keeps card numbers out of the app and the API. "Edit card details" opens that page again.
- **Only a signed message from the provider confirms a booking.** Coming back to the app proves nothing. The amount, the currency and the provider's order number must match too.
- **An unpaid court is held for 10 minutes**, and a member holds one at a time. Money that arrives later still books the court when it is free. If it is not, the money goes back.
- **Refunds.** The deposit comes back within 10 minutes of paying, or when the slot is at least 24 hours away. Figma shows both rules in different places. A refund that the provider does not accept is sent again every 5 minutes.
- **One booking is for one day**, with any free hours of that day. Figma's selections are not always hours in a row.
- **"Need more players?" posts open places.** Figma has only the switch. The number of places, the "Open games" list and the Join button are additions.
- **Repeated requests.** Booking and paying carry an idempotency key. The same key gives the same booking.
- **The cancelled page says what happens to the deposit.** Figma's extra line, "Contact Club Admin for any applicable deposit adjustment", contradicts the refund rule, so it is left out.
- **"To pay at the club" on Payments is an addition.** The brief asks for upcoming dues and Figma does not draw them.
- **Total spent takes refunds off.**

## Joining a sport, membership and family

- **The person who joins is chosen on the confirm screen.** The brief lets a member register a family member and Figma has no picker. It shows only when there is a family.
- **A request for another age group is allowed**, with Figma's notice. A team for the other gender is not.
- **A player under 18 needs a parent's consent.** A parent in the family gives it while sending the request. The date is kept on the member.
- **Places are counted again when the club approves**, so a team never goes over its limit.
- **Requests that wait for the club show on Join a sport.** Without this, the status page could be reached only from a notification.
- **The headings show how many sports there are.** Figma's "Ages 6–20" is fixed text that no data supports.
- **Renewing chooses people and a plan.** The brief says plan, Figma says people. The plan length shows only when the club sells more than one.
- **The new period starts the day after the paid one ends.** A person can be renewed one period ahead. A second payment for the same period goes back.
- **"Pay at the club" renews nothing yet.** The membership counts once the desk records the money. Until then My membership and Payments show the amount, and it can still be paid in the app.
- **A family member is found by number and birth date together**, with a limit on tries. The answer never says which one was wrong.
- **Adding a family member asks for the relation.** Figma skips it, but the family list shows it. Only relations that fit the ages are offered.
- **An affiliate can't remove the main member**, as in Figma.
- **Main membership starts at age 21.** The brief says "over 21" and the Figma screen says "from age 21".
- **Papers are checked before an admin can open them.** The API reads the first bytes to see that the file is really a JPG, PNG, WebP or PDF, then sends it to ClamAV. Development works without ClamAV; production refuses to start without it.
- **The submitted page reads "8 of 8"** and its lime square has a check mark, as the brief asks.
- **Buttons use the full width of their card.** Figma's stop at different widths.

## Visitor passes and trips

- **The Arabic name is optional, and so is the phone number.** Figma asks for both names and no phone; the brief asks for a phone. Age comes from the date of birth.
- **A visit is one of the next 14 days** and has to fall inside the membership.
- **The QR code holds a random-looking code, not the visitor's details.** The API derives it from the invitation with `JWT_SECRET` and stores only a hash. Changing that secret also ends every open pass.
- **The club's own rules decide at the gate**: approved, right day, not used, not cancelled. A scan before the visit day is refused like any other wrong day.
- **"Share link" opens a small web page with the pass**, because a visitor has no account. The page closes once the pass is used, cancelled or out of date. "Download PDF" prints the same page.
- **Invitations that ran out** show "The day has passed". Figma has no such state.
- **Earlier invitations are listed below the form.** In Figma only a notification leads back to them.
- **The gate and the approval are in the staff console**, as the brief asks.
- **Trip seats are held for 10 minutes** while the member pays. A new try replaces the member's own unpaid one.
- **A trip can be cancelled until it leaves, with the money back up to 48 hours before.** Figma promises free cancellation without a screen for it, so "Your trip" is new.
- **Guests appear as "Omar K."**, so that nobody can look up full names by trying numbers.
- **Reference numbers** are `VIS-<year><month>-<number>` and `TRP-<month><day>-<number>`, counted per club.

## Coach area

- **A coach learns two things about a player's health**: Cleared or Medical hold, and since when. The report that the coach sends is never sent back, and a player on hold has no "Report an injury" button.
- **A report without "Stop training until cleared"** reaches the doctor and leaves the player cleared.
- **"Usually replies within 1 hour" is left out**, because the club has not promised it.
- **Attendance on Home covers the last 7 days.** Figma calls it "this week", but on the first day of a week that would be empty.
- **Attendance can be taken from the day of the session on**, and saved once every player is marked. Whoever is on medical hold when the session starts is excused. Absent players are told once, also when the list is corrected.
- **A session can't overlap another one of the team.** Added on a rest day, it replaces the rest.
- **A match needs an opponent from the league and home or away.** It gets the next round number and its own page under Results.
- **A rating belongs to a match or to a session of today that has begun.** "Change" lists the last five matches and those sessions.
- **The points of a player and the scorers of the match are one number.** Changing one changes the other, and together they can't pass the team's score.
- **A new comment replaces the last one on the player's dashboard.** The coach still sees the earlier one.
- **A result can be recorded before the match**, as in Figma, after a question. Tapping a result corrects it, and the players get a notice that starts with "Corrected".
- **Pain levels take two rows and the rating dots are further apart** than in Figma, so that each is 44 points wide.
- **Log out asks first.** In Figma it is one tap, next to the name.

## Medical flow

- **A parent of a player under 18 sees My Recovery** and can confirm it, as the brief asks. From 18 on, only the player does.
- **Every read of a report, case, plan or paper is written to `audit_logs`.** For that reason these pages don't refresh by themselves.
- **"Change time" on the check-up asks the doctor.** There is no calendar of free medical hours to choose from.
- **The calendar entry for a check-up names the doctor, not the injury**, because other people can see a phone's calendar.
- **Clearing a player closes the case.** The coach sees Cleared, and the player keeps the diagnosis and the dates in the list of past injuries.

## Staff console

- **Only tabs that work are shown.** The desktop Figma also has Upload & Advice, Medical Reports, equipment, sessions, reports, blood type and allergies. The brief does not ask for them, and health data that nobody needs should not be collected.
- **"Reports this month" became "Questions"**, because an open question is something the doctor can act on.
- **There is no role to choose at login.** The account decides it.
- **Announcements have no photo upload.** The brief asks for announcements only.
- **A refusal needs a reason where the member has to do something about it.** The member reads it.
- **A password is changed through the reset email.** The console has no settings page.
- **The demo club starts with three visitor requests for today**, so the gate can be tried at once.

## Privacy and tests

- **"Download my data" is an addition to Figma**, in the privacy policy. Law 151/2020 lets people ask for their data. The PDF has everything the club keeps about the member and their children under 18, so it asks for the password first. It is limited to 5 copies in 15 minutes and logged as a medical read.
- **It leaves out recovery plans that the doctor has not sent yet.**
- **Android does not back up the app's data**, because a backup could hold somebody's details outside the phone.
- **The app runs in a browser with `docker compose up`** so that everything can be tried without a phone. Face ID, calendar sync and push messages need the phone app.
- **The 10 workflows are tested in a browser**, because most need the app and the console at once. The Android tests cover what a browser can't show.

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
