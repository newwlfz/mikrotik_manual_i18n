---
sidebar_key: "cli-reference/user/ssh-keys/private"
title: "private"
source: https://manual.mikrotik.com/docs/cli-reference/user/ssh-keys/private
captured_at: '2026-12-21T10:04:37.938Z'
---

-----------

## user/ssh-keys/private 
**Type:** Directory

Private SSH keys that identify the router in outgoing SSH connections to other devices, for example with [`/system/ssh`](/docs/cli-reference/system/ssh) or [`/tool/fetch`](/docs/cli-reference/tool/fetch). All properties are read-only; keys are added with [`/user/ssh-keys/private/import`](/docs/cli-reference/user/ssh-keys/private/import). See [User](/docs/authentication-authorization-accounting) for the full guide.

<ArgTable c1="Read-only Argument" c2="Type" c3="Description">
<ArgTableRow arg="user" typ="enum">System user that owns the key.</ArgTableRow>
<ArgTableRow arg="key-type" typ="enum (rsa | ed25519 | secp256r1 | secp384r1 | secp521r1)">Type of the key: `rsa`, `ed25519` or one of the ECDSA curves `secp256r1`, `secp384r1` or `secp521r1`.</ArgTableRow>
<ArgTableRow arg="bits" typ="num">Key length in bits. ECDSA keys report no length.</ArgTableRow>
<ArgTableRow arg="info" typ="string">Free-text label for the key.</ArgTableRow>
</ArgTable>
