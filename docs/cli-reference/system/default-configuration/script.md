---
sidebar_key: "cli-reference/system/default-configuration/script"
sidebar_position: 3
title: "script"
source: https://manual.mikrotik.com/docs/cli-reference/system/default-configuration/script
captured_at: '2026-12-12T06:29:57.689Z'
---

-----------

## system/default-configuration/script 
**Type:** Settings Directory

<ArgTable c1="Read-only Argument" c2="Type" c3="Description">
<ArgTableRow arg="script" typ="string">Default configuration script of the device. RouterOS runs it after an installation and after a configuration reset without `no-defaults=yes` or `run-after-reset`. Lines that start with `#|` summarise what it sets up. The commands under `:if ($action = "apply")` create the configuration, the commands under `:if ($action = "revert")` remove it.</ArgTableRow>
</ArgTable>
