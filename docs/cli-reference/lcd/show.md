---
sidebar_key: "cli-reference/lcd/show"
sidebar_position: 6
title: "show"
source: https://manual.mikrotik.com/docs/cli-reference/lcd/show
captured_at: '2026-12-23T17:12:36.472Z'
---

-----------

## lcd/show 
**Conditions:** !smips
**Syscap:** lcd
**Type:** Command

Switches the LCD to the given screen. Fails with `lcd is disabled` when the LCD is disabled in `/lcd`. See [LCD touchscreen](/docs/hardware/lcd-touchscreen).

<ArgTable c1="Argument" c2="Type" c3="Description">
<ArgTableRow arg="screen" typ="enum (main-menu | interfaces | stats | stat-slideshow | informative-slideshow | log | stats-all | wireless-info)">
The screen to show:
- `main-menu` - The main menu.
- `interfaces` - The list of interfaces.
- `stats` - The graph of the interface that is selected with `/lcd/interface/display`.
- `stat-slideshow` - The interface graphs, one interface after another.
- `informative-slideshow` - The slides enabled in `/lcd/screen`.
- `log` - The log screen.
- `stats-all` - The bar graphs of the pages configured in `/lcd/interface/pages`.
- `wireless-info` - The wireless information screen.
</ArgTableRow>
</ArgTable>
