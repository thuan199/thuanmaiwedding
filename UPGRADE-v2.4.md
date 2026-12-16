# V2.4 Guest Management Plus
Baseline: 20261216-082951. Backup source and database first.
1. Run supabase/upgrade-v2.4.sql in Supabase SQL Editor before deploying code.
2. Extract this patch into D:\thuanmai-wedding, replacing only included files.
3. Run npm ci, npm run typecheck, npm run build, npm run dev.
4. Test both admin accounts: create/edit group and note, mark/unmark sent, copy invitation, filter, import old one-column Excel and new three-column Excel, export full Excel and CSV. Check existing personal links and RSVP.
5. Deploy only after tests pass. No new dependencies or environment variables.
Existing guests default to ungrouped, no note, not marked sent. Sent status is manual, independent of RSVP and opened status. Unmarking clears timestamp. Notes are admin-only in the application. Full export includes new fields; links-only export stays unchanged. Groups are fixed; notes max 500 characters. Excel export includes all guests on the authenticated side, not just filtered rows.
