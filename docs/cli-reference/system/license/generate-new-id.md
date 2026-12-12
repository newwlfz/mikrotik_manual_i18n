---
sidebar_key: "cli-reference/system/license/generate-new-id"
sidebar_position: 1
title: "generate-new-id"
source: https://manual.mikrotik.com/docs/cli-reference/system/license/generate-new-id
captured_at: '2026-12-12T06:29:57.689Z'
---

-----------

## system/license/generate-new-id 
**Syscap:** chr
**Type:** Command

Generates a new unique system ID for a CHR instance. Use after the first boot and before requesting a trial license when deploying multiple CHR instances from the same disk image to avoid identical system IDs.

:::warning
This command must only be used on a CHR running the Free license level. Do not use it after a trial or paid license has been applied.
:::
