---
sidebar_key: "cli-reference/lcd/interface/pages"
sidebar_position: 3
title: "pages"
source: https://manual.mikrotik.com/docs/cli-reference/lcd/interface/pages
captured_at: '2026-12-23T17:12:36.472Z'
---

-----------

## lcd/interface/pages 
**Conditions:** !smips
**Syscap:** lcd
**Type:** Directory

Pages of the All Interface Graph screen. Up to 5 pages. See [LCD touchscreen](/docs/hardware/lcd-touchscreen).

<ArgTable c1="Flag" c2="Name" c3="Description">
<ArgTableRow arg="*" typ="default">The built-in page with the physical interfaces.</ArgTableRow>
</ArgTable>

<ArgTable c1="Argument" c2="Type" c3="Description">
<ArgTableRow arg="interfaces" typ="multi { array-id, interface: iface_enum
 }" mandatory="1">Interfaces shown on the page, 1 to 12. Each interface must have an entry in `/lcd/interface`.</ArgTableRow>
</ArgTable>
