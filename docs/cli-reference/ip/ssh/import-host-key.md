---
sidebar_key: "cli-reference/ip/ssh/import-host-key"
sidebar_position: 2
title: "import-host-key"
source: https://manual.mikrotik.com/docs/cli-reference/ip/ssh/import-host-key
captured_at: '2026-12-12T06:29:57.689Z'
---

-----------

## ip/ssh/import-host-key 
**Type:** Command

Import and replace the private RSA, Ed25519 or ECDSA key from a specified file

:::info
The private key is supported in PEM or PKCS#8 format.
:::

<ArgTable c1="Argument" c2="Type" c3="Description">
<ArgTableRow arg="private-key-file" typ="file">Name of the private RSA, Ed25519 or ECDSA key file in PEM or PKCS#8 format. ECDSA keys on the P-256, P-384 and P-521 curves are accepted.</ArgTableRow>
<ArgTableRow arg="passphrase" typ="string">Private key passphrase.</ArgTableRow>
</ArgTable>
