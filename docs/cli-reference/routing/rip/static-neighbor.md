---
sidebar_key: "cli-reference/routing/rip/static-neighbor"
sidebar_position: 6
title: "static-neighbor"
source: https://manual.mikrotik.com/docs/cli-reference/routing/rip/static-neighbor
captured_at: '2026-12-12T06:29:57.689Z'
---

-----------

## routing/rip/static-neighbor 
**Type:** Directory

Neighbors that receive the updates as unicast, for links where multicast does not reach the neighbor. Without `mode`, the interface sends the multicast updates too. An interface with `mode=strict` sends updates only to its static neighbors. A passive interface sends nothing. See [RIP](../../../../user-guides/routing-and-networking-protocols/unicast/rip/).

<ArgTable c1="Flag" c2="Name" c3="Description">
<ArgTableRow arg="X" typ="disabled">disabled</ArgTableRow>
</ArgTable>

<ArgTable c1="Argument" c2="Type" c3="Description">
<ArgTableRow arg="instance" typ="enum">RIP instance that sends the updates.</ArgTableRow>
<ArgTableRow arg="address" typ="address (flags=46i)">Address of the neighbor.</ArgTableRow>
</ArgTable>
