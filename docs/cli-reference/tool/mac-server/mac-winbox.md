---
sidebar_key: "cli-reference/tool/mac-server/mac-winbox"
sidebar_position: 1
title: "mac-winbox"
source: https://manual.mikrotik.com/docs/cli-reference/tool/mac-server/mac-winbox
captured_at: '2026-12-18T09:09:40.362Z'
---

-----------

## tool/mac-server/mac-winbox 
**Type:** Settings Directory

MAC WinBox server settings: on which interfaces WinBox can connect to the router by its MAC address. MAC Telnet has its own setting in [`/tool/mac-server`](/docs/cli-reference/tool/mac-server/docs/cli-reference/tool/mac-server). For examples, see [MAC server](/docs/management-tools).

<ArgTable c1="Argument" c2="Type" c3="Description">
<ArgTableRow arg="allowed-interface-list" typ="enum">Interface list on which the router accepts MAC WinBox connections, set the same way as for MAC Telnet in [`/tool/mac-server`](/docs/cli-reference/tool/mac-server/docs/cli-reference/tool/mac-server): put the bridge in the list, not its ports. `none` turns MAC WinBox off. The default configuration sets `LAN`. Default: all.</ArgTableRow>
</ArgTable>
