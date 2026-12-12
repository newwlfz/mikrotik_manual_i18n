---
sidebar_key: "cli-reference/ip/dhcp-server/option/sets"
sidebar_position: 1
title: "sets"
source: https://manual.mikrotik.com/docs/cli-reference/ip/dhcp-server/option/sets
captured_at: '2026-12-12T06:29:57.689Z'
---

-----------

## ip/dhcp-server/option/sets 
**Type:** Directory

Groups of DHCP server options that can be assigned together with `dhcp-option-set` to a network, a server, a lease or a matcher. For details, see [DHCP Server](../../../../../network-management/dhcp/server/).

<ArgTable c1="Argument" c2="Type" c3="Description">
<ArgTableRow arg="name" typ="string" mandatory="1">Name of the option set.</ArgTableRow>
<ArgTableRow arg="options" typ="multi { array-id, option: enum
 }" mandatory="1">Options (`/ip/dhcp-server/option`) in the set.</ArgTableRow>
</ArgTable>
