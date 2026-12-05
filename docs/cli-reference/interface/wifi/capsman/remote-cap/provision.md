---
sidebar_key: "cli-reference/interface/wifi/capsman/remote-cap/provision"
sidebar_position: 1
title: "provision"
source: https://manual.mikrotik.com/docs/cli-reference/interface/wifi/capsman/remote-cap/provision
captured_at: '2026-12-05T14:33:53.545Z'
---

-----------

## interface/wifi/capsman/remote-cap/provision 
**Type:** Command

Provisions all radios of the selected CAPs again with the current provisioning rules. Their interfaces are deleted and created again: their clients reconnect, and the interfaces can get new names and internal IDs, which breaks references to them, for example in bridge ports.
