---
sidebar_key: "cli-reference/certificate/add-acme"
sidebar_position: 2
title: "add-acme"
source: https://manual.mikrotik.com/docs/cli-reference/certificate/add-acme
captured_at: '2027-01-01T10:41:17.099Z'
---

-----------

## certificate/add-acme 
**Type:** Command

Gets a certificate from an ACME authority, such as Let's Encrypt.

<ArgTable c1="Argument" c2="Type" c3="Description">
<ArgTableRow arg="name" typ="string">Name of the certificate.</ArgTableRow>
<ArgTableRow arg="domain-names" typ="string">comma separated list of domain names or a wildcard domain</ArgTableRow>
<ArgTableRow arg="directory-url" typ="string">Directory URL of the ACME authority. Default: Let's Encrypt.</ArgTableRow>
<ArgTableRow arg="eab-kid" typ="string">Key identifier for external account binding (EAB), when the ACME authority requires it.</ArgTableRow>
<ArgTableRow arg="eab-key-b64" typ="string">HMAC key for external account binding (EAB), base64url encoded.</ArgTableRow>
</ArgTable>
