---
sidebar_key: "cli-reference/interface/ethernet/switch/mac-based-vlan"
sidebar_position: 10
title: "mac-based-vlan"
source: https://manual.mikrotik.com/docs/cli-reference/interface/ethernet/switch/mac-based-vlan
captured_at: '2026-12-30T10:17:38.650Z'
---

-----------

## interface/ethernet/switch/mac-based-vlan 
**Syscap:** musicswitch
**Type:** Directory

MAC Based VLAN table is used to assign a VLAN based on the source MAC.

All CRS1xx/2xx series switches support up to 1024 MAC Based VLAN table entries.

<ArgTable c1="Flag" c2="Name" c3="Description">
<ArgTableRow arg="X" typ="disabled">The entry is disabled.</ArgTableRow>
<ArgTableRow arg="I" typ="invalid">Invalid: the entry is not used by the switch chip.</ArgTableRow>
</ArgTable>

<ArgTable c1="Argument" c2="Type" c3="Description">
<ArgTableRow arg="src-mac-address" typ="macAddr" mandatory="1">Matching source MAC address for MAC based VLAN rule.</ArgTableRow>
<ArgTableRow arg="new-service-vid" typ="num">The new service VLAN ID replaces the original service VLAN ID for matched packets.</ArgTableRow>
<ArgTableRow arg="new-customer-vid" typ="num">The new customer VLAN ID replaces the original service VLAN ID for matched packets. If set to 4095, then traffic is dropped.</ArgTableRow>
</ArgTable>
