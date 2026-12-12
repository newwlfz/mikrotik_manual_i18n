---
sidebar_key: "cli-reference/routing/pimsm/static-rp"
sidebar_position: 7
title: "static-rp"
source: https://manual.mikrotik.com/docs/cli-reference/routing/pimsm/static-rp
captured_at: '2026-12-12T06:29:57.689Z'
---

-----------

## routing/pimsm/static-rp 
**Conditions:** !smips
**Type:** Directory

The static-rp menu allows manually defining the multicast group to RP mappings. Such a mechanism is not robust to failures but does at least provide a basic interoperability mechanism.

<ArgTable c1="Flag" c2="Name" c3="Description">
<ArgTableRow arg="X" typ="disabled">disabled</ArgTableRow>
<ArgTableRow arg="I" typ="inactive">inactive</ArgTableRow>
</ArgTable>

<ArgTable c1="Argument" c2="Type" c3="Description">
<ArgTableRow arg="instance" typ="enum" mandatory="1">The name of the PIM instance this static RP belongs to.</ArgTableRow>
<ArgTableRow arg="group" typ="address (flags=46/)">The multicast group that belongs to a specific RP. When not set, the RP serves all multicast groups.</ArgTableRow>
<ArgTableRow arg="address" typ="address (flags=46)">The IP address of the static RP.</ArgTableRow>
</ArgTable>
