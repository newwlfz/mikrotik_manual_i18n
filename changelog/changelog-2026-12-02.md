---
title: "Documentation updates - December 2, 2026"
date: 2026-12-02T00:00:00.000Z
slug: /changelog-2026-12-02
source: https://manual.mikrotik.com/changelog/changelog-2026-12-02
captured_at: '2026-12-12T06:31:20.554Z'
tags:
  - label: "Documentation changelog"
    permalink: changelog
---

Summary of documentation changes made on December 2, 2026.

## User Guides

-   **[Routing](/docs/user-guides/routing-and-networking-protocols/)**: The routing section was overhauled page by page, with every example imported on lab routers and the outputs captured.
-   **[Policy routing](/docs/user-guides/routing-and-networking-protocols/policy-routing/), [Routing decision](/docs/user-guides/routing-and-networking-protocols/routing-decision/), [BFD](/docs/user-guides/routing-and-networking-protocols/unicast/bfd/), [RIP](/docs/user-guides/routing-and-networking-protocols/unicast/rip/), [RPKI](/docs/user-guides/routing-and-networking-protocols/unicast/rpki/)**: Rewritten with lab-tested examples, and the CLI rows are filled only where they were verified.
-   **[BGP](/docs/user-guides/routing-and-networking-protocols/unicast/bgp/)**: Understanding BGP, peering sessions, next-hop selection, route-leak prevention, the FAQ and the section index are rewritten, with about 60 BGP CLI rows filled and the route reflector images replaced by a diagram. A peer with no role still brings the session up.
-   **[BGP](/docs/user-guides/routing-and-networking-protocols/unicast/evpn/)**: New RouterOS spine and leaf VXLAN EVPN example with automatic RD and RT, VNI ranges, ESI multihoming on the control plane, an iBGP route reflector variant and the MTU.
-   **[IS-IS](/docs/user-guides/routing-and-networking-protocols/unicast/is-is/)**: Overhauled around a three-router example with an L1, an L1/L2 and an L2 router, with the LSP database, DIS, route filters, the default route, redistribution and Cisco interop.
-   **[MPLS](/docs/user-guides/routing-and-networking-protocols/mpls/)**: The section was overhauled: LDP, traffic engineering with CSPF and reoptimize, the EXP bit, VPLS over LDP and BGP, and the control word with an MTU example.
-   **[VRF](/docs/user-guides/routing-and-networking-protocols/vrf/)**: Overhauled: VRF-lite, leaking by static routes, BGP VPN and to and from main, and MPLS VPN with two RouterOS PEs.
-   **[Multicast](/docs/user-guides/routing-and-networking-protocols/multicast/)**: PIM-SM, the IGMP proxy and GMP were rewritten, with an IGMP proxy IPTV example that uses the default configuration names and firewall rules.
-   **[Route distinguisher and route target](/docs/user-guides/routing-and-networking-protocols/route-distinguisher-and-route-target/)**: Corrected the RD type table, documented how the router picks the RD and RT type, one RD per VRF, and added an L3VPN example with two customers on the same subnet. The [multi-core support](/docs/user-guides/routing-and-networking-protocols/routing-protocol-multi-core-support/) page gained a real task list, the process output from the lab, the single-process setting and the input and output affinity values.

## Bridging & Switching

-   **[Bridging](/docs/bridging-and-switching/)**: On QCA8386 devices, DHCPv6 snooping and RA guard turn hardware offloading off, so the feature table marks both as unsupported with hardware offload.

## Diagnostics & Monitoring

-   **[Traffic generator](/docs/diagnostics-monitoring-and-troubleshooting/traffic-generator/)**: Documented the stream ID, which the router assigns automatically when it is left out.

## Hardware

-   **[IAQM THC2PV](/hardware/iaqm-thc2pv-w-and-iaqm-thc2pv-g/)**: Updated the document ID of the new quick-guide version.
-   **Hardware quick guides**: The two LMT 5G guides are cleaned up: the steps are tightened, each photo sits next to its step, the WPS photo is right-aligned and the document IDs are added.

## Getting Started

-   **[RouterOS licensing](/docs/getting-started/routeros-licensing/)**: Fixed the step numbering. Steps after an image or a subheading started a new ordered list and restarted at 1, so each procedure is now one list, its images are indented into the step they illustrate, and the CHR payment and transfer steps are numbered consecutively.

## CLI Reference

-   **[BGP](/docs/cli-reference/routing/bgp/), [MPLS](/docs/cli-reference/mpls/ldp/), [VRF](/docs/cli-reference/ip/vrf/)**: Filled the rows for the pages rebuilt in the routing overhaul, including the BGP connection, template, VPLS and VPN pages, the routing filter, OSPF, BFD, PIM-SM, IGMP proxy, GMP, IS-IS, LDP, traffic engineering and the VPLS monitor entries.
