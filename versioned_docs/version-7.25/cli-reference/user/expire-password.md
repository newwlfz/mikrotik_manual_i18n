---
title: "expire-password"
source: https://manual.mikrotik.com/docs/7.25/cli-reference/user/expire-password
captured_at: '2026-12-04T05:15:04.604Z'
---

-----------

## user/expire-password 
**Type:** Command

Expires the selected users' passwords (sets the `E` flag in [`/user`](/docs/7.25/cli-reference)). At the next interactive login the user is asked to set a new password; setting a new password with `/user/set` also clears the flag. See [User](/docs/authentication-authorization-accounting/user) for the full guide.
