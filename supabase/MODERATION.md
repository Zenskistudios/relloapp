# Looking after the board

Do this in the Supabase dashboard. Open **SQL Editor**, paste a line, and press **Run**.
RELLO does not alert you about new reports, so check at least once a day.

## 1. See what has been reported

```sql
select * from private.report_queue;
```

Each row is one post: how many reports it has, the reasons, the words, the photo and a link.
Open the link and decide.

## 2. Decide

First copy the `post_id` and `author_handle` somewhere: a post leaves the list once you hide or
keep it. Replace `POST_ID` below with the `post_id`. Keep the quote marks.

**Remove the post** (it disappears from RELLO, and you keep the record):

```sql
select private.hide_post('POST_ID');
```

If the answer names a photo file, delete that file in **Storage > post-photos**. The photo's web
address keeps working until you do, and temporary copies can last a while afterwards. Photos
uploaded before this change can stay cached for longer. The author cannot delete or replace the
photo of a hidden post. In a serious case, download the photo before you delete it.

**The post is fine** (clear its reports):

```sql
select private.keep_post('POST_ID');
```

**Undo a removal** (a deleted photo file does not come back):

```sql
select private.unhide_post('POST_ID');
```

## 3. Stop an account

Use the `author_handle` you copied.

```sql
select private.block_user('their_handle', 'why you blocked them');
select private.unblock_user('their_handle');
```

A blocked person can still read, and delete their own posts that you have not hidden. They cannot post, upload or report.
Their earlier posts stay until you hide them.

## Serious cases

If someone is in danger, call 112 first. Keep anything the police may need: hide the post at once,
and download its photo before removing the file. A person can delete their own post before you hide
it, which also removes its reports, so take a screenshot of anything serious straight away.

## Deleting an account when asked

1. Check the email came from the address they sign in with.
2. Delete their files in **Storage > post-photos** (their folder is named after their user ID).
3. Delete them in **Authentication > Users**. Their profile, posts and reports go too.
