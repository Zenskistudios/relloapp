# Looking after the board

Do this in the Supabase dashboard. Open **SQL Editor**, paste a line, and press **Run**.
RELLO does not alert you about new reports, so check at least once a day.

These commands exist only after `upgrade.sql` has been run.

## 1. See what has been reported

```sql
select * from private.report_queue;
```

Each row is one post or story: how many reports it has, the reasons, the words now, the words
when it was first reported, and the file attached to it.

To look at it in the app, add its `content_id` to your site's address: `/post/CONTENT_ID`.
A story is watched from the writer's profile, and disappears after 24 hours.

## 2. Decide

First copy the `content_id` and `author_id` somewhere: a row leaves the list once you hide or
keep it. Replace `CONTENT_ID` below. Keep the quote marks.

**Remove it** (it disappears from RELLO, and you keep the record):

```sql
select private.hide('CONTENT_ID');
```

If the answer names a file, delete that file in **Storage** (bucket `media`, or `post-photos` for
older posts). The file's web address keeps working until you do, and temporary copies can last a
while afterwards. The author cannot delete or replace the file of something you have hidden. In a
serious case, download the file before you delete it. Look in Storage again after two hours: an
upload link prepared in advance can put a file back at the same address, and if so, delete it again
and block the account.

**It is fine** (clear its reports):

```sql
select private.keep('CONTENT_ID');
```

If the writer edits that post afterwards, it comes back to the list.

**Undo a removal** (a deleted file does not come back):

```sql
select private.unhide('CONTENT_ID');
```

## 3. Stop an account

Use the `author_id` you copied (it still works if they change their username). A username works
too.

```sql
select private.block_user('AUTHOR_ID', 'why you blocked them');
select private.unblock_user('AUTHOR_ID');
```

A blocked person can still read, delete their own posts that you have not hidden, and stop showing
their location. They cannot post, edit, comment, repost, add stories, upload, report, otherwise
change their profile or close their account. What they posted earlier stays until you hide it.

## 4. Things people deleted

If someone deletes a post, story or account after it was reported or hidden, a private copy of the
words and reports is kept here:

```sql
select * from private.removed_content order by removed_at desc;
```

Copies older than a year are cleared automatically. Files are not copied: a reported (not hidden)
file is deleted along with its post, so download anything serious as soon as you see it.

## Limits that apply to everyone

| Action   | In 10 minutes | In 24 hours |
| -------- | ------------- | ----------- |
| Posts    | 3             | 10          |
| Comments | 15            | 100         |
| Stories  | 5             | 20          |
| Reports  |               | 20          |
| Uploads  |               | 20 files kept |

The upload limit can be exceeded by someone who sets out to. To see who stores the most:

```sql
select split_part(name, '/', 1) as author_id, count(*) as files,
       pg_size_pretty(sum((metadata ->> 'size')::bigint)) as size
from storage.objects group by 1 order by sum((metadata ->> 'size')::bigint) desc nulls last limit 10;
```

## Serious cases

If someone is in danger, call 112 first. Keep anything the police may need: hide it at once, and
download its file before removing it. A person can delete their own post before you hide it, which
also deletes its file, so take a screenshot of anything serious straight away.

## Removing an account when asked

1. Check the email came from the address they sign in with.
2. Delete their files in **Storage**, in both `media` and `post-photos` (their folder is named
   after their user ID).
3. Delete them in **Authentication > Users**. Their profile, posts, stories and reports go too.
