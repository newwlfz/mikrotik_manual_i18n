---
title: "Documentation updates - November 28, 2026"
date: 2026-11-28T00:00:00.000Z
slug: /changelog-2026-11-28
source: https://manual.mikrotik.com/changelog/changelog-2026-11-28
captured_at: '2026-12-12T06:31:20.554Z'
tags:
  - label: "Documentation changelog"
    permalink: changelog
---

Summary of documentation changes made on November 28, 2026.

## Getting Started

-   **[Securing your router](/docs/getting-started/securing-your-router/)**: The example now replaces the WinBox and SSH accept rules on the WAN with a WireGuard input rule for IPv4 and IPv6, and manages the router over the tunnel. The page says that its rules are examples and that a router without the default configuration has no firewall at all. It creates the account before deleting `admin`, enforces the password length and categories, corrects the MAC access, SMB `auto`, `www-ssl`, `strong-crypto` and TLS service text, recommends a DoH upstream and turning off automatic disk and media sharing. The [brute-force prevention](/docs/firewall-and-quality-of-service/user-guides/bruteforce-prevention/), [Cloud](/docs/network-management/cloud/) and [Services](/docs/system-information-and-utilities/services/) pages follow the same corrections.

## High Availability Solutions

-   **[Failover](/docs/high-availability-solutions/load-balancing/failover-wan-backup/)**: The printed output now uses the addresses and interfaces of the article's own ISP1 and ISP2 example instead of a different test network. The two-host section adds the second host per link and replaces the default routes, so the two distance 1 routes form one ECMP entry. The switch time is the measured one: three failed checks 10 seconds apart, about 20 seconds.
-   **[Load balancing](/docs/high-availability-solutions/load-balancing/), [PCC](/docs/high-availability-solutions/load-balancing/per-connection-classifier/)**: Bonding reaches a per-packet spread only with `balance-rr`, every other mode keeps a connection on one link. In PCC, the port fields come from the transport header and hash only TCP, UDP, UDPLITE, SCTP and DCCP, and the seed changes at every load.

## Developer Guides

-   **[Scripting](/docs/developer-guides/scripting/)**: Corrected the types. `nil` is the type of a value with no data, while an unassigned variable reports `nothing`, as the device does. `transform` takes `rot13`, and the spaced name is rejected. `:pick` returns the single element or character without an end index. An undeclared variable is a syntax error, and a variable name with a dash is a parse error unless it is in double quotes.
