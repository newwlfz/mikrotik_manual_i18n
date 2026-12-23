---
sidebar_key: "cli-reference/iot/bluetooth/connections/write"
sidebar_position: 9
title: "write"
source: https://manual.mikrotik.com/docs/cli-reference/iot/bluetooth/connections/write
captured_at: '2026-12-23T17:12:36.472Z'
---

-----------

## iot/bluetooth/connections/write 
**Package:** iot
**Type:** Command

Writes the value of a characteristic of a connected device. See [Bluetooth](/docs/internet-of-things).

<ArgTable c1="Argument" c2="Type" c3="Description">
<ArgTableRow arg="uuid" typ="enum ()">UUID of the characteristic to write, as listed in [`characteristics`](/docs/cli-reference/iot/bluetooth/connections/characteristics).</ArgTableRow>
<ArgTableRow arg="data-hex" typ="string"></ArgTableRow>
<ArgTableRow arg="data-str" typ="string"></ArgTableRow>
<ArgTableRow arg="data-bytes" typ="multi { array-id, value: num
 }"></ArgTableRow>
<ArgTableRow arg="pdev" typ="enum ()">Connected device: its address or its name in [`peripheral-devices`](/docs/cli-reference/iot/bluetooth/peripheral-devices).</ArgTableRow>
</ArgTable>
