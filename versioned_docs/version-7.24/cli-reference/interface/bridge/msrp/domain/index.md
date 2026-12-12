---
sidebar_position: 999
title: "domain"
sidebar_label: 'domain'
captured_at: '2026-12-12T06:36:03.410Z'
pagination_prev: "cli-reference/interface/bridge/msrp/attributes"
pagination_next: "cli-reference/interface/bridge/msrp/domain/attributes"
---

## interface/bridge/msrp/domain 
**Conditions:** MSRP_ENABLE
**Type:** Directory

<ArgTable c1="Flag" c2="Name" c3="Description">
<ArgTableRow arg="X" typ="disabled">disabled</ArgTableRow>
<ArgTableRow arg="D" typ="dynamic">dynamic</ArgTableRow>
</ArgTable>

<ArgTable c1="Argument" c2="Type" c3="Description">
<ArgTableRow arg="bridge" typ="iface_enum" mandatory="1"></ArgTableRow>
<ArgTableRow arg="id" typ="num" mandatory="1"></ArgTableRow>
<ArgTableRow arg="priority" typ="num"></ArgTableRow>
<ArgTableRow arg="vlan-id" typ="num"></ArgTableRow>
</ArgTable>
