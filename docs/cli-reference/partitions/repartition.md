---
sidebar_key: "cli-reference/partitions/repartition"
sidebar_position: 3
title: "repartition"
source: https://manual.mikrotik.com/docs/cli-reference/partitions/repartition
captured_at: '2026-12-23T17:12:36.472Z'
---

-----------

## partitions/repartition 
**Conditions:** !i386, !smips, !mmips
**Syscap:** partitions
**Type:** Command

Reboot the router and reformat the NAND into the given number of partitions, leaving only the active partition. See [Partitions](/docs/system-information-and-utilities) for the size limits.

<ArgTable c1="Argument" c2="Type" c3="Description">
<ArgTableRow arg="partitions" typ="num">Number of partitions, `1..8`.</ArgTableRow>
</ArgTable>
