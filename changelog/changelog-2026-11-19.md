---
title: "Documentation updates - November 19, 2026"
date: 2026-11-19T00:00:00.000Z
slug: /changelog-2026-11-19
source: https://manual.mikrotik.com/changelog/changelog-2026-11-19
captured_at: '2026-12-12T06:31:20.554Z'
tags:
  - label: "Documentation changelog"
    permalink: changelog
---

Summary of documentation changes made on November 19, 2026.

## Bridging & Switching

-   **[VXLAN](/docs/bridging-and-switching/vxlan/) and [L3 Hardware Offloading](/docs/bridging-and-switching/l3-hardware-offloading/)**: The page was reorganized around complete static-VTEP, VLAN and multicast configurations, with layered troubleshooting and guidance for FDB learning, BUM replication, VRF underlays, MTU and fragmentation. Examples were run sequentially on lab routers, including untagged and tagged VLAN traffic and IPv4/IPv6 fragmentation cases. Corrected dynamic EVPN VTEP coverage, conditional L2MTU behavior and tagged VLAN-aware offload support. Scoped VXLAN-VRF offload to switches that run the switch-marvell package and retained the other underlay and overlay restrictions.
-   **[MACsec](/docs/bridging-and-switching/macsec/)**: Added direct and three-node encrypted-link examples with manual and automatically generated CAK/CKN, plus key-server election, XPN cipher selection and MTU guidance, verified with routed, bridged and non-IP discovery traffic. Added monitoring and troubleshooting for negotiation, asymmetric cipher state, parent-interface errors and SC/SA counters, and clarified software operation, static-only key provisioning, replay-protection scope and hardware-offload limits.
-   **[Bridging](/docs/bridging-and-switching/) and [Switch chip features](/docs/bridging-and-switching/switch-chip-features/)**: Documented the measured QCA8386 switch chip capabilities of the hAP be³ Media.

## Authentication & AAA

-   **[RADIUS](/docs/authentication-authorization-accounting/radius/)**: Rewritten around the tasks the server serves: PPP users, router login, DHCP leases, IPsec with IKEv2 EAP, Dot1X, a second server and an accounting copy, CoA and Disconnect, RadSec, and troubleshooting. Every example was run against a FreeRADIUS server and the attribute lists checked against the packets it received. Corrected: `/radius/incoming` listens on UDP 3799, a wrong shared secret makes requests time out, `bad-replies` counts answers that fail the signature check, `accounting-backup=yes` copies accounting requests only, and a RadSec router entry needs `protocol=radsec`. `Acct-Input-Octets` is the upload of the client.
-   **[PPP AAA](/docs/authentication-authorization-accounting/ppp-aaa/)**: Rebuilt around tasks: a profile and a user, a fixed address and a route, speed limits, one session per user, traffic quotas, address lists, firewall chains, scripts, IPv6 prefixes, caller ID, active sessions, RADIUS and L2TP tunnel secrets. `rate-limit` creates a dynamic simple queue, `only-one` counts all PPP servers together and also closes the second session of a RADIUS user, `dns-server` is sent with the IPCP DNS options and quotas are counted per session. Property tables moved to the CLI reference.
-   **[User Manager](/docs/authentication-authorization-accounting/user-manager/)**: Rebuilt around tasks, with the property tables moved to the CLI reference. A new group starts without authentication methods, the limits count all sessions together, `shared-users` disconnects the oldest session, `otp-secret` is Base32, and an L2TP over IPsec example sets `service=ppp`.

## High Availability Solutions

-   **[PCC](/docs/high-availability-solutions/load-balancing/per-connection-classifier/) and [Failover](/docs/high-availability-solutions/load-balancing/failover-wan-backup/)**: Corrections taken from support reports where the reported arguments were valid.

## Management Tools

-   **[Console inspect](/docs/developer-guides/scripting/console-inspect/)**: New page for the `/console/inspect` command, with the matching rows in the [console CLI reference](/docs/cli-reference/console/inspect/) and a link from the [Console](/docs/management-tools/console/) page.

## Hardware

-   **[TG-LR setup guide](/hardware/tg-lr-setup-guide/)**: Expanded the configuration part of the generated guide: how to change only the factory values you need, why a factory profile's example rules should be removed before a custom set, the factory reset that gives a repeatable baseline before an experiment, and frame-triggered sensor refresh.
-   **Hardware quick guides**: Published quick guides for the 5 GHz RouterBOARD ax series, the Audience series, cAP ax, cAP XL ac, ATL LTE18, the CCR2004 and CCR2116 models, and added the check for updates step to the existing guides. Each guide names its document ID, and the guides got their PDFs.

## CLI Reference

-   **[MACsec](/docs/cli-reference/interface/macsec/)**: Moved property detail out of the guide and filled all 47 interface, profile, monitor and counter descriptions, including key generation, cipher selection, parent restrictions and counter reset.
-   **[VXLAN](/docs/cli-reference/interface/vxlan/)**: Moved property tables out of the guide and filled all 39 interface, VTEP, FDB and flag descriptions with defaults, ranges, parameter relationships and loop-protect settings.
-   **[/radius](/docs/cli-reference/radius/), [/ppp/profile](/docs/cli-reference/ppp/profile/), [User Manager](/docs/cli-reference/user-manager/)**: Described the rows of the pages rebuilt on this day, 32 of 35 RADIUS rows, 69 of 70 PPP profile, secret, active, aaa and l2tp-secret rows, and the User Manager entries.
