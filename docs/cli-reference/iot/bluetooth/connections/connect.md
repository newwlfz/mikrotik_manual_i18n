---
sidebar_key: "cli-reference/iot/bluetooth/connections/connect"
sidebar_position: 3
title: "connect"
source: https://manual.mikrotik.com/docs/cli-reference/iot/bluetooth/connections/connect
captured_at: '2026-12-23T17:12:36.472Z'
---

-----------

## iot/bluetooth/connections/connect 
**Package:** iot
**Type:** Command

Connects to a Bluetooth device that is in the connectable state. If the connection cannot be established, the command ends with `Connection failed`. See [Bluetooth](/docs/internet-of-things).

<ArgTable c1="Argument" c2="Type" c3="Description">
<ArgTableRow arg="pdev" typ="enum">Device to connect to: the address or the name of an entry in [`peripheral-devices`](/docs/cli-reference/iot/bluetooth/peripheral-devices). The scanner must have received the device first: an address that is not in that list is refused.</ArgTableRow>
</ArgTable>
