# Thuần & Mai Wedding V2.0 — Dual Invitation

Baseline: thuanmai-wedding-baseline-20261215.zip. This package overlays only changed/new files. Keep local public/music, .env.local, .git, and all other files.

## 1. Before upgrading
- Back up source and Supabase data; use a staging DB if possible. Stop admin writes while migrating/deploying; old builds do not enforce side isolation.
- Check existing classification:
  ```sql
  select side, count(*) from public.wedding_guests group by side;
  select u.email from public.wedding_admins a join auth.users u on a.user_id=u.id;
  ```
- Migration assigns legacy `both` guests and existing public wishes to groom; explicitly classified bride guests stay bride. Existing IDs, tokens, RSVP and timestamps stay unchanged. Bride ceremony starts blank except for title; do not share bride links until configured. Root URL remains groom.
- Only the known groom account is automatically granted GROOM in the SQL; other existing admins without a role will be denied. No bride email is hard-coded. Do not assign BRIDE until V2 is live and the new access checks have been tested.

## 2. Install
1. Extract patch at D:\thuanmai-wedding and overwrite matching files. Do not delete any existing assets or .env.local.
2. Run `npm ci` (if needed), `npm run typecheck` and `npm run build`. If the project has a stale .next cache, remove it and retry.
3. Open Supabase SQL Editor for the correct project and run the entire `supabase/upgrade-v2.0.sql`. This is transactional. It also includes missing v1.2.2 guestbook prerequisites.
4. Run `npm run dev`, log in as groom, test the existing guest links and configure the private and shared sections. Test before production deployment.
5. Commit and push, then verify Vercel Ready and the production URLs `/`, `/groom`, `/bride`, and an existing `/i/<token>`.
6. Add bride only after deployment; do not let the bride log into an old V1 admin or preview deployment. Remove/restrict access to old deployments as appropriate.

## 3. Add bride when her real email is known
Create the account in Supabase Authentication > Users. Then replace the placeholder below with the actual email and run this in SQL Editor. Do not use the sample email as a real account.

```sql
insert into public.wedding_admins(user_id, role)
select id, 'BRIDE' from auth.users
where lower(email) = lower('EMAIL_CO_DAU_THUC_TE')
on conflict (user_id) do update set role = excluded.role;
```
Verify that exactly one expected account has been granted BRIDE:
```sql
select u.email, a.role from public.wedding_admins a
join auth.users u on u.id = a.user_id order by a.role, u.email;
```
The app authorizes the authenticated UUID against wedding_admins.role; email is used for provisioning, not trusted from form input. No source change or redeploy is required to add an account.

## 4. Acceptance checks (not executed against a live DB in this package)
- GROOM and BRIDE see only their own guest records, counts, CSV exports and guestbook admin lists. Creating guests uses the authenticated side, not a submitted side. Editing/deleting an ID belonging to the other side must fail.
- Each admin can save their own event; the other side's event remains unchanged. Shared names, family info, QR, album and music can be edited by either; changes affect both invitations.
- Guests with existing tokens resolve by side; RSVP and open tracking work. `/` and `/groom` show the groom event; `/bride` shows the bride event.
- Public wishes are separated by invitation side, but remain publicly visible on that side. A personalized token overrides any client-supplied side. Legacy `/api/api/wishes` delegates to the same logic. Rate limits remain global (3 per sender and 30 public in 10 minutes).
- Test both mobile and desktop, all four languages, MP3 paths, album, maps and calendar. Custom text remains as entered (not automatically translated).
- A logged-in Supabase user without an assigned role must be rejected. Direct anon/authenticated DB access must remain revoked.

## 5. Important limitations
The source passed TypeScript syntax transpilation checks. Full Next.js build/type checking and live Supabase migration/security tests could not be performed here because npm dependencies could not be retrieved. Do not deploy to production without testing. Old event columns are retained in wedding_settings for migration compatibility but V2 reads wedding_events. Simply reverting source to V1 is not a safe rollback after migration: use the backup and review post-migration changes. Shared configuration uses last-save-wins behavior; admins should coordinate shared edits.
