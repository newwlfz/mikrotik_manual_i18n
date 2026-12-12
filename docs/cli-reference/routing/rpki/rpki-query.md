---
sidebar_key: "cli-reference/routing/rpki/rpki-query"
sidebar_position: 2
title: "rpki-query"
source: https://manual.mikrotik.com/docs/cli-reference/routing/rpki/rpki-query
captured_at: '2026-12-12T06:29:57.689Z'
---

-----------

## routing/rpki/rpki-query 
**Type:** Command

Lists the ROAs of an RPKI group that cover a prefix: the ROA prefix, its maximum length and its origin AS. See [RPKI](../../../../user-guides/routing-and-networking-protocols/unicast/rpki/).

<ArgTable c1="Argument" c2="Type" c3="Description">
<ArgTableRow arg="group" typ="enum">RPKI group whose data is used.</ArgTableRow>
<ArgTableRow arg="prefix" typ="address (flags=46/)">IPv4 or IPv6 prefix. Without `exact`, the command lists the ROAs for the same prefix and for shorter prefixes that contain it.</ArgTableRow>
<ArgTableRow arg="exact" typ="switch">List only the ROAs for exactly this prefix.</ArgTableRow>
</ArgTable>

<ArgTable c1="Read-only Argument" c2="Type" c3="Description">
<ArgTableRow arg="results" typ="string">The ROAs found. When the group has no data, the command prints `rpki group not ready`.</ArgTableRow>
</ArgTable>
