# Phone alerts: one-time setup

Everything is already in the code. Three things only you (or a go-ahead from you) can switch on.

1. **Cloudflare secrets.** Cloudflare dashboard → Workers & Pages → `relloapp` → Settings →
   Variables and Secrets → Add, type **Secret**:
   - `VAPID_PRIVATE_KEY`: the private key made for RELLO
   - `PUSH_SECRET`: a long random password, the same one stored in step 3
2. **Database.** Run `supabase/push.sql` once in the Supabase SQL editor.
3. **Connect the database to the Worker.** In the SQL editor:
   ```sql
   select vault.create_secret('https://smallbiztoolkitech.com/push/notify', 'push_url');
   select vault.create_secret('THE_SAME_PUSH_SECRET', 'push_secret');
   ```

Until step 3 is done the database trigger does nothing, so nothing breaks if you stop halfway.

Turn alerts off for everyone: `drop trigger notify_new_post on public.posts;`

Dead phones (alerts turned off at the browser) are not yet cleaned out of
`public.push_subscriptions`. At RELLO's size that is harmless.
