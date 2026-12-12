---
title: "Documentation updates - November 21, 2026"
date: 2026-11-21T00:00:00.000Z
slug: /changelog-2026-11-21
source: https://manual.mikrotik.com/changelog/changelog-2026-11-21
captured_at: '2026-12-12T06:31:20.554Z'
tags:
  - label: "Documentation changelog"
    permalink: changelog
---

Summary of documentation changes made on November 21, 2026.

## Bridging & Switching

-   **[NVIDIA DGX Spark clusters](/docs/bridging-and-switching/user-guides/nvidia-dgx-spark/)**: Restructured around the decision readers come with. A new first section compares direct cables and a switch for four units in daily use: traffic between any two units, RDMA all-reduce, a new model for every unit, a storage server or router on the fabric, bulk transfers, regrouping and growth. It also corrects the all-reduce statement, which needs a direct link between every pair of units and so needs a switch only from four units. New recommended settings table for the network and the model server, a walkthrough for running DeepSeek V4.1 Flash for a small team on four units, buying guidance, and measured restart recovery times. Results are stated as what to expect, with the switch comparison scoped to two complete systems.
-   **[QoS](/docs/bridging-and-switching/quality-of-service/)**: The RoCE example now runs as printed. Queue lines address the queues with `find` instead of a queue number, because `set 1` fails in a session that has not printed the menu. The PFC profile uses explicit thresholds of 128 KiB to pause and 64 KiB to resume, and the PFC queue no longer sets `ecn=yes`, which on a CRS504 stopped the switch from sending pause frames and dropped the lossless queue. Ports are 100 Gbit/s QSFP28, the example states what the hosts must do to mark DSCP 26 and trust it, and a check step names the counters to expect.
