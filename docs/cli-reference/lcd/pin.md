---
sidebar_key: "cli-reference/lcd/pin"
sidebar_position: 3
title: "pin"
source: https://manual.mikrotik.com/docs/cli-reference/lcd/pin
captured_at: '2026-12-23T17:12:36.472Z'
---

-----------

## lcd/pin 
**Conditions:** !smips
**Syscap:** lcd
**Type:** Settings Directory

PIN that protects the LCD menus that change the router. See [LCD touchscreen](/docs/hardware/lcd-touchscreen).

<ArgTable c1="Argument" c2="Type" c3="Description">
<ArgTableRow arg="pin-number" typ="string">PIN that the LCD asks for before it reboots the router, resets the configuration, or adds an address. Exactly four digits. Default: 1234.</ArgTableRow>
<ArgTableRow arg="hide-pin-number" typ="bool">Whether the LCD hides the typed PIN digits with asterisks. Default: no.</ArgTableRow>
</ArgTable>
