---
title: "Documentation updates - December 3, 2026"
date: 2026-12-03T00:00:00.000Z
slug: /changelog-2026-12-03
source: https://manual.mikrotik.com/changelog/changelog-2026-12-03
captured_at: '2026-12-12T06:31:20.554Z'
tags:
  - label: "Documentation changelog"
    permalink: changelog
---

Summary of documentation changes made on December 3, 2026.

## Getting Started

-   **[Getting Started](/docs/getting-started/)** has updated examples for WAN setup, port forwarding and configuration resets, plus revised x86 installation and Netinstall instructions.
-   **[CHR installation](/docs/getting-started/installation-and-upgrade/install/chr-installation/)** lists 256 MB of RAM as the minimum and recommends 512 MB. The **[CHR licensing walkthrough](/docs/getting-started/routeros-licensing/chr/chr-licensing/)** shows how to apply a purchase or transfer with `/system/license/renew`.

## Wireless

-   **[Wi-Fi](/docs/wireless/wifi/)** has updated examples for standalone access points, repeaters and outdoor links. The **[legacy wireless guides](/docs/wireless/abgn/)** correct the HWMP+ mesh defaults and the Nv2 synchronization example.

## Bridging & Switching

-   **[L3 hardware offloading](/docs/bridging-and-switching/l3-hardware-offloading/)** explains how `fasttrack-hw=no` keeps FastTrack in software and frees switch memory for rules.

## High Availability Solutions

-   **[MLAG](/docs/high-availability-solutions/multi-chassis-link-aggregation-group/)** describes how a peer announces a planned reboot and how the session reconnects after [three missed heartbeats](/docs/cli-reference/interface/bridge/#mlag-heartbeat).

## Diagnostics & Monitoring

-   **[Traffic generator](/docs/diagnostics-monitoring-and-troubleshooting/traffic-generator/)** shows how to replay a packet capture, read the progress counters and identify the oversized frame that stopped a replay.

## User Guides

-   **[Routing](/docs/user-guides/routing-and-networking-protocols/) and [Unicast](/docs/user-guides/routing-and-networking-protocols/unicast/)**: The section index pages now have a task table that leads to each page and menu.
-   **[Routing decision](/docs/user-guides/routing-and-networking-protocols/routing-decision/)**: Multihop eBGP routes already carry target scope 30, so a routing filter is not needed to resolve their next hop through the IGP.
-   **[Multi-core support](/docs/user-guides/routing-and-networking-protocols/routing-protocol-multi-core-support/)**: On devices with few cores, the main process is the better choice.

## Firewall & QoS

-   **[Address lists](/docs/firewall-and-quality-of-service/firewall/address-lists/)**: The manual covers referencing IPv6 pools.

## Authentication & AAA

-   **[Certificates](/docs/authentication-authorization-accounting/certificates/) and [Backup](/docs/getting-started/configuration-management/backup/)**: A backup is for disaster recovery on the same device, because certificate private keys are bound to the hardware. Moving a CA to another router means exporting the keys and importing them on the new router. For a lost device, the backup procedure restores, re-imports the certificates, generates a new SSH host key, because the backup carries the old one, and resets the MAC addresses.

## Developer Guides

-   **[Console inspect](/docs/developer-guides/scripting/console-inspect/)**: Removed an error message the command does not return.

## Hardware

-   **[Ethernet router guides](/hardware/ethernet-routers/)** now offer downloadable PDFs for all 36 product pages and specifications for more CCR and RB1100 models.
-   **Hardware categories**: The accessories, antennas and data-over-powerlines sections went through the hardware template: product image with a linked heading, one description, bulleted safety warnings, Quickstart, powering and PoE information, configuration, ports, accessories, a specifications table and operating system support. The accessory pages are rebuilt from the product data, the MQS and Woobm-USB are marked discontinued, and every page in the three sections gained a downloadable PDF.
-   **[Antennas](/hardware/mant-series/)**: The mANT series page was rebuilt around the 15 dBi and 19 dBi models, with numbered mounting steps per model, grounding and included parts.
-   **[Data over powerlines](/hardware/pwr-line/)**: The PWR-LINE pages name the EU and US variants, add safety warnings, Quickstart, a specifications table and operating system support, and state the 100 Mbit/s limit and the phase requirement in the text. The Mexican energy line that repeated a superseded standard is removed.
-   **[UP1302C-12](/hardware/up1302c-12/)**: The safety notice now carries the standard environmental and disposal text instead of repeating the electric shock warning.
