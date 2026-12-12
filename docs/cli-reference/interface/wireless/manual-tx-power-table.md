---
sidebar_key: "cli-reference/interface/wireless/manual-tx-power-table"
sidebar_position: 9
title: "manual-tx-power-table"
source: https://manual.mikrotik.com/docs/cli-reference/interface/wireless/manual-tx-power-table
captured_at: '2026-12-12T06:29:57.689Z'
---

-----------

## interface/wireless/manual-tx-power-table 
**Package:** wireless-rep
**Type:** Directory

<ArgTable c1="Argument" c2="Type" c3="Description">
<ArgTableRow arg="manual-tx-powers" typ="multi { array-id, array-id, manual-tx-power: composite { rate: enum ()
, tx-power: num [-30 .. 40]
 }
 }"></ArgTableRow>
</ArgTable>

<ArgTable c1="Read-only Argument" c2="Type" c3="Description">
<ArgTableRow arg="name" typ="string">Name of the wireless interface to which tx powers will be applied.</ArgTableRow>
</ArgTable>
