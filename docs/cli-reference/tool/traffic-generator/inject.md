---
sidebar_key: "cli-reference/tool/traffic-generator/inject"
sidebar_position: 2
title: "inject"
source: https://manual.mikrotik.com/docs/cli-reference/tool/traffic-generator/inject
captured_at: '2026-12-12T06:29:57.689Z'
---

-----------

## tool/traffic-generator/inject 
**Type:** Command
Injects raw data into an interface.

The data must fit the interface L2MTU plus the 14-byte Ethernet header, so an L2MTU of 1500 sends up to 1514 bytes. Data that does not fit is not sent and the command fails with `inject failed, length <len>`.

<ArgTable c1="Argument" c2="Type" c3="Description">
<ArgTableRow arg="interface" typ="iface_enum">Interface the raw data is injected to.</ArgTableRow>
<ArgTableRow arg="data" typ="string">Raw data to inject, as a hexadecimal string.</ArgTableRow>
<ArgTableRow arg="priority" typ="num" unset="1">Priority of the injected packet.</ArgTableRow>
</ArgTable>
