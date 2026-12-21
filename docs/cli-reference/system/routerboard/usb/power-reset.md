---
sidebar_key: "cli-reference/system/routerboard/usb/power-reset"
sidebar_position: 1
title: "power-reset"
source: https://manual.mikrotik.com/docs/cli-reference/system/routerboard/usb/power-reset
captured_at: '2026-12-21T10:04:37.938Z'
---

-----------

## system/routerboard/usb/power-reset 
**Conditions:** !i386, !i386, !powerpc
**Type:** Command

Turns off the power of the USB port for `duration`, for example to restart a 3G/LTE modem without physical access. The command prints nothing. Some boards do not support USB power reset; see [USB features](/docs/hardware/usb-features#restart-a-usb-device-with-a-power-reset).

<ArgTable c1="Argument" c2="Type" c3="Description">
<ArgTableRow arg="duration" typ="time">Time during which the USB power stays off. Default: `3s`.</ArgTableRow>
<ArgTableRow arg="bus" typ="num">USB bus on which the power reset is done, on boards with several USB buses. Range: `0..3`. Default: `1`.</ArgTableRow>
</ArgTable>
