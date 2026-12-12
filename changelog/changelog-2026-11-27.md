---
title: "Documentation updates - November 27, 2026"
date: 2026-11-27T00:00:00.000Z
slug: /changelog-2026-11-27
source: https://manual.mikrotik.com/changelog/changelog-2026-11-27
captured_at: '2026-12-12T06:31:20.554Z'
tags:
  - label: "Documentation changelog"
    permalink: changelog
---

Summary of documentation changes made on November 27, 2026.

## Wireless

-   **[Wi-Fi](/docs/wireless/wifi/)**: New [CAPsMAN section with an office guide](/docs/wireless/wifi/capsman/) for `/interface/wifi/capsman`. The section covers what runs where, how a CAP finds the manager by address, over Layer 2, through the neighbour list, with DHCP option 138 or through DNS, the UDP 5248 port, provisioning order and matching, changes and re-provisioning, where traffic is processed, certificates, upgrades and monitoring, and a manual CAP setup. The office guide puts staff and guests in VLAN 10 and VLAN 20 with DHCP, adjusts the default firewall, turns on VLAN filtering and pins CAPs to the router. Property tables moved to the CLI reference.
-   **[Wi-Fi](/docs/wireless/wifi/)**: The CAPsMAN pages for the wireless package were rewritten and tested, with a second review round. A CAP that cannot reach the addresses in `caps-man-addresses` can try a CAPsMAN from its neighbour list. After the CA is lost, CAPs are refused with `ssl: unknown CA certificate`, and the recovery is to remove the certificates on the CAP and request again.
-   **[Wi-Fi](/docs/wireless/wifi/), [Wireless](/docs/wireless/abgn/wireless-interface/), [CAPsMAN](/docs/wireless/abgn/capsman/ap-controller-capsman/)**: New "Allow only listed devices" sections, one for each access-list flavour, with an accept rule per device, a reject rule at the end, `place-before` to add a device later and a check with captured output.

## Network Management

-   **[DHCP server](/docs/network-management/dhcp/server/)**: New "Detect a rogue DHCP server" section. A DHCP alert names the router's own MAC as `valid-server`, an `on-alert` script logs every unknown server and optionally sends an email, and the section covers the checks, `reset-alert` and adding another legitimate server. Detection takes about a minute, and a listed MAC is not reported for 120 s.
-   **[DHCPv6 server](/docs/network-management/dhcp/dhcpv6-server/)**: New sections for sending a DNS server, a domain search list (option 24) and an NTP server (option 56) with an option set, and for requesting them from a RouterOS client with its own option request (code 6). The client page shows how to read the received options, a binding can give one client a different value, and a configured option is sent only when the client requests it. Every block was verified on two CHRs and the replies decoded.

## VPN

-   **[ZeroTier](/docs/virtual-private-networks/zerotier-controller/)**: New guide for a self-hosted controller, tested on a hAP ax³. It covers the device-mode check, installing the package, enabling `zt1`, creating a private network with an `ip-range` and routes, joining the controller router itself, authorizing the router and an office router with fixed addresses, the input accept rule that must come before the default drop rule, and the checks. Revoking and removing a member is shown as well.

## Bridging & Switching

-   **[Bridge](/docs/bridging-and-switching/)**: The legacy property tables of `/interface/bridge`, `mdb`, `monitor`, `settings`, `filter`, `nat`, `vlan` and `vlan/mvrp` moved from the bridge guide and the IGMP/MLD snooping guide into the generated CLI reference, with the union of both copies. Corrected the `vlan-filtering` warning: changing it restarts STP and can block non-edge ports, it does not disable all ports. Added how the bridge priority is rounded down to a multiple of 4096.
-   **[QoS](/docs/bridging-and-switching/quality-of-service/)**: Non-ECT traffic on a queue with ECN is lossy, and the queue CLI row says so.
-   **[VXLAN](/docs/bridging-and-switching/vxlan/)**: The interface also sets the outer multicast egress interface, not only the VTEP.
-   **[NVIDIA DGX Spark clusters](/docs/bridging-and-switching/user-guides/nvidia-dgx-spark/)**: The bulk-transfer table is measured again on one build. The rows without ECN are milder than before, a row for the default thresholds with ECN is added, and ECN without PFC loses packets at the switch. The troubleshooting entry no longer claims that text generation nearly stops.

## Authentication & AAA

-   **[Dot1X](/docs/authentication-authorization-accounting/dot1x/)**: Documented the client `check-certificate` property.
-   **[RADIUS](/docs/authentication-authorization-accounting/radius/)**: `NAS-Port` is the index of the interface the Dot1X server runs on, the same value as `IF-MIB::ifIndex`.

## Hardware

-   **Hardware quick guides**: Completed the safety and regulatory guides, fixed stray bold markers, and regenerated the quick-guide PDFs.
