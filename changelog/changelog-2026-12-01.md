---
title: "Documentation updates - December 1, 2026"
date: 2026-12-01T00:00:00.000Z
slug: /changelog-2026-12-01
source: https://manual.mikrotik.com/changelog/changelog-2026-12-01
captured_at: '2026-12-12T06:31:20.554Z'
tags:
  - label: "Documentation changelog"
    permalink: changelog
---

Summary of documentation changes made on December 1, 2026.

## Site

-   **Trailing-slash addresses**: Every page now has a trailing slash in its address, the form the web server serves. Canonical links, the sitemap and every internal link use the slash form. If you keep bookmarks or scripts that build manual addresses, add the slash.

## User Guides

-   **[Routing](/docs/user-guides/routing-and-networking-protocols/)**: The routing guides were rebuilt on lab routers, with every example imported as printed and the outputs captured. [OSPF](/docs/user-guides/routing-and-networking-protocols/unicast/ospf/) gains tested configuration and troubleshooting pages and corrected concept pages. [Moving from v6 to v7](/docs/user-guides/routing-and-networking-protocols/moving-from-rosv6-to-rosv7/) now shows the current BGP, OSPF, filter and RPKI syntax.

## Firewall & QoS

-   **[Filter](/docs/firewall-and-quality-of-service/firewall/filter/)**: Added routing protocols to the firewall examples for interfaces that are not LAN, with the matching rows on the [BFD](/docs/user-guides/routing-and-networking-protocols/unicast/bfd/), [BGP peering](/docs/user-guides/routing-and-networking-protocols/unicast/bgp/peering-sessions/) and [RIP](/docs/user-guides/routing-and-networking-protocols/unicast/rip/) pages.
-   **[QoS](/docs/bridging-and-switching/quality-of-service/)**: The RoCE example now uses the default TX queue schedule, where traffic class 3 runs ahead of the default class and CNP goes at strict priority, with ETS lines left as an option for converged networks. It sets PFC at 10% and 5% instead of 128 and 64 KiB, keeps ECN on queue 3 with `wred-threshold=high` and no hand-set `egress-rate-queue3`, because the switch takes the rate from the link speed. `qos-hw-offloading` is deprecated and always enabled, so the RoCE, Basic Configuration and Dante examples no longer set it.
-   **[QoS](/docs/bridging-and-switching/quality-of-service/)**: `wred-threshold` is a margin below the maximum queue fill, and Marvell switch chips mark ECN with the WRED mechanism, so a packet gets a CE mark where WRED would drop it and the threshold sets when marking starts even without `wred=yes`. On chips without Dynamic Buffers, enabling WRED or ECN lowers the queue's shared cap by the margin, so drops or marks start above the lowered cap, and `print usage` shows the lowered value. A shared cap has a minimum, so `high` can equal `medium` until `shared-buffers` or `lossless-buffers` grow, and with only a few fill levels every value can map to the same one.
-   **[QoS](/docs/bridging-and-switching/quality-of-service/)**: PFC thresholds in percent are a share of the lossless pool, not of the removed `shared-poolX-byte-cap`, and a PFC receive port takes its egress rate from the link speed. WRED drops reach 100% at the lowered queue cap plus `wred-packet-cap` or `wred-byte-cap`, not at the full cap.

## Wired Connections

-   **[Ethernet](/docs/wired-connections/ethernet/)**: Auto-negotiation is now described by port type. On CRS8xx switches, DAC ports at 25 Gbit/s and faster use Clause 73 auto-negotiation with link training: they resolve mixed advertisements to the fastest common mode, negotiate FEC with `fec-mode=auto` and do not negotiate 10 Gbit/s, which needs forced mode on both ends. The section covers RJ45 ports, CRS8xx DAC ports and other SFP and QSFP links, with a CRS804 example. The version statements and the row of the removed full-duplex property are gone.

## Management Tools

-   **[SSH](/docs/management-tools/ssh/)**: Documented ECDSA keys and the host key curves, with the matching `/ip/ssh` rows, the user page and the securing guide.

## Bridging & Switching

-   **[NVIDIA DGX Spark clusters](/docs/bridging-and-switching/user-guides/nvidia-dgx-spark/)**: Explained why the switch ports keep an MTU of 1500. The hardware-offloaded bridge limits forwarded frames by L2MTU only, while the port MTU applies to packets the switch routes or sends itself.

## CLI Reference

-   **[OSPF](/docs/cli-reference/routing/ospf/instance/)**: The OSPF CLI reference is filled from the lab results.

## Hardware

-   **Hardware categories**: Each category now has its own index page, reachable from the sidebar and from a category table on the page, so a category such as accessories or antennas opens directly instead of only through its products.
-   **Hardware quick guides**: The CCR2004-16G-2S+PC, g10a and CCR2216-1G-12XS-2XQ guides were updated for printing and gained a label placeholder. The operating temperature is corrected in all three: the CCR2004-16G-2S+PC starts at −20 °C, the g10a at −40 °C, and the CCR2216-1G-12XS-2XQ at −20 °C. The A6 quick guides for QG-314, QG-315 and QG-316 are new.
