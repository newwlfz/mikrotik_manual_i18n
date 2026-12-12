---
sidebar_key: "cli-reference/caps-man/interface/hw-info"
sidebar_position: 1
title: "hw-info"
source: https://manual.mikrotik.com/docs/cli-reference/caps-man/interface/hw-info
captured_at: '2026-12-12T06:29:57.689Z'
---

-----------

## caps-man/interface/hw-info 
**Package:** wireless-rep
**Type:** Command

<ArgTable c1="Argument" c2="Type" c3="Description">
<ArgTableRow arg="interface" typ="iface_enum"></ArgTableRow>
</ArgTable>

<ArgTable c1="Read-only Argument" c2="Type" c3="Description">
<ArgTableRow arg="ranges" typ="multi { array-id, range: string
 }"></ArgTableRow>
<ArgTableRow arg="tx-chains" typ="ubit (0, 1, 2, 3)">Which antennas to use for transmitting. Default: 0.</ArgTableRow>
<ArgTableRow arg="rx-chains" typ="ubit (0, 1, 2, 3)">Which antennas to use for receiving. Default: 0.</ArgTableRow>
<ArgTableRow arg="antenna-gain" typ="num"></ArgTableRow>
<ArgTableRow arg="locked-countries" typ="multi { array-id, country: enum
 }"></ArgTableRow>
</ArgTable>
