---
title: "download-all"
source: https://manual.mikrotik.com/docs/7.25/cli-reference/system/package/local-update/download-all
captured_at: '2026-12-12T06:33:11.813Z'
---

-----------

## system/package/local-update/download-all 
**Type:** Command

Download all compatible (matching device architecture) packages that are available on the local package server. Downloaded packages are saved in the root directory.

<ArgTable c1="Argument" c2="Type" c3="Description">
<ArgTableRow arg="download-beta" typ="bool">Whether to include beta packages when downloading all compatible packages.</ArgTableRow>
<ArgTableRow arg="reboot-after-download" typ="bool">Whether to automatically reboot the device after all packages finish downloading.</ArgTableRow>
</ArgTable>
