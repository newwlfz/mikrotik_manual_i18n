---
sidebar_key: "cli-reference/system/default-configuration/caps-mode-script"
sidebar_position: 1
title: "caps-mode-script"
source: https://manual.mikrotik.com/docs/cli-reference/system/default-configuration/caps-mode-script
captured_at: '2026-12-12T06:29:57.689Z'
---

-----------

## system/default-configuration/caps-mode-script 
**Type:** Settings Directory

<ArgTable c1="Read-only Argument" c2="Type" c3="Description">
<ArgTableRow arg="caps-mode-script" typ="string">CAP configuration script, used instead of `script` when a reset starts CAPs mode (`/system/reset-configuration caps-mode=yes` or the reset button). It adds the Ethernet interfaces to the bridge `bridgeLocal`, adds a DHCP client on the bridge, and sets the wireless interfaces to be managed by CAPsMAN.</ArgTableRow>
</ArgTable>
