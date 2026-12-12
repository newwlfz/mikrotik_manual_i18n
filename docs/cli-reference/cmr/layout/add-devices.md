---
sidebar_key: "cli-reference/cmr/layout/add-devices"
sidebar_position: 1
title: "add-devices"
source: https://manual.mikrotik.com/docs/cli-reference/cmr/layout/add-devices
captured_at: '2026-12-12T06:29:57.689Z'
---

-----------

## cmr/layout/add-devices 
**Package:** cmr
**Type:** Command

This command adds multiple devices to the topology in bulk.

<ArgTable c1="Argument" c2="Type" c3="Description">
<ArgTableRow arg="labels" typ="object" unset="1">Select devices that should be added to the topology using labels. Supports + and - signs as AND and AND NOT operators, respectively; if no sign is provided, the OR operator is used. (default value: **all**)</ArgTableRow>
<ArgTableRow arg="devices" typ="multi { array-id, device: enum
 }" unset="1">Select specific devices that should be added to the topology.</ArgTableRow>
</ArgTable>
