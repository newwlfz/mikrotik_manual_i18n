---
sidebar_key: "cli-reference/lcd/backlight"
sidebar_position: 1
title: "backlight"
source: https://manual.mikrotik.com/docs/cli-reference/lcd/backlight
captured_at: '2026-12-23T17:12:36.472Z'
---

-----------

## lcd/backlight 
**Conditions:** !smips
**Syscap:** lcd
**Type:** Command

Turns the LCD backlight on or off. Fails with `lcd is disabled` when the LCD is disabled in `/lcd`. See [LCD touchscreen](/docs/hardware/lcd-touchscreen).

<ArgTable c1="Argument" c2="Type" c3="Description">
<ArgTableRow arg="state" typ="enum (off | on)">`on` turns the LCD backlight on, `off` turns it off. The screen content stays the same, and a touch turns the backlight on again.</ArgTableRow>
</ArgTable>
