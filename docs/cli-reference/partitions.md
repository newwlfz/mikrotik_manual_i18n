---
sidebar_key: "cli-reference/partitions"
title: "partitions"
source: https://manual.mikrotik.com/docs/cli-reference/partitions
captured_at: '2027-01-01T10:41:17.099Z'
---

-----------

## partitions 
**Conditions:** !i386, !smips, !mmips
**Syscap:** partitions
**Type:** Directory

Partitions of the NAND flash on RouterBOARD devices that support partitioning, each with its own RouterOS installation. See [Partitions](/docs/cli-reference/partitions) for the requirements and the device-mode setting.

Settings of a partition (`set`):

- `name` - Name of the partition.
- `fallback-to` - What to do when this partition fails to boot: `next` (default) tries the next partition, `etherboot` switches to Etherboot, and a partition name boots that partition.
- `comment` - Comment for the partition.

Read-only properties:

- `active` - The partition is the active one, which the router boots from (flag `A`).
- `running` - The router is running from this partition (flag `R`).
- `size` - Size of the partition, in MiB.
- `version` - RouterOS version installed on the partition.
