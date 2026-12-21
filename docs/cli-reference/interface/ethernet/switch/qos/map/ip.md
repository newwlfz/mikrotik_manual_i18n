---
sidebar_key: "cli-reference/interface/ethernet/switch/qos/map/ip"
sidebar_position: 1
title: "ip"
source: https://manual.mikrotik.com/docs/cli-reference/interface/ethernet/switch/qos/map/ip
captured_at: '2026-12-21T10:04:37.938Z'
---

-----------

## interface/ethernet/switch/qos/map/ip 
**Syscap:** rbswitch and crs_prestera
**Type:** Directory

Matches DSCP values to QoS profiles. A profile with `automap=yes` adds a dynamic entry (`D` flag) for its DSCP value; a static entry for the same value replaces it.

<ArgTable c1="Flag" c2="Name" c3="Description">
<ArgTableRow arg="*" typ="default"></ArgTableRow>
<ArgTableRow arg="D" typ="dynamic"></ArgTableRow>
<ArgTableRow arg="X" typ="disabled"></ArgTableRow>
<ArgTableRow arg="I" typ="inactive"></ArgTableRow>
<ArgTableRow arg="H" typ="hw-offloaded"></ArgTableRow>
</ArgTable>

<ArgTable c1="Argument" c2="Type" c3="Description">
<ArgTableRow arg="map" typ="enum">The name of the mapping table. If not set, the standard (built-in) mapping table gets altered.</ArgTableRow>
<ArgTableRow arg="dscp" typ="multi { dscp-range: range [0 .. 63]
 }" mandatory="1">DSCP value(-s) for the lookup.</ArgTableRow>
<ArgTableRow arg="profile" typ="enum" mandatory="1">The name of the QoS profile to assign to the matched packets.</ArgTableRow>
</ArgTable>
