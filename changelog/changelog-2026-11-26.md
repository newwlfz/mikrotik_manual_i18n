---
title: "Documentation updates - November 26, 2026"
date: 2026-11-26T00:00:00.000Z
slug: /changelog-2026-11-26
source: https://manual.mikrotik.com/changelog/changelog-2026-11-26
captured_at: '2026-12-12T06:31:20.554Z'
tags:
  - label: "Documentation changelog"
    permalink: changelog
---

Summary of documentation changes made on November 26, 2026.

## Wireless

-   **[Steering for CAPsMAN networks](/docs/wireless/wifi/configuring-steering/)**: New Wi-Fi guide. `/interface/wifi/steering` had no configuration example anywhere in the manual. The guide builds a CAPsMAN profile with a `transition-threshold` of −65 and 802.11r, one provisioning rule per band with `name-format=%I-5g` and `%I-2g`, and the CAP side pinned to the CAPsMAN address with discovery off. It shows the registration table, the dynamic neighbour group, the roam log and the debug logging rule to remove, and explains `transition-time`, which disconnects clients that do not move.
-   **[Per-device passphrases and VLANs](/docs/wireless/wifi/configuring-ppsk/)**: New Wi-Fi guide. `/interface/wifi/security/multi-passphrase` had only a property table. The guide sets one SSID with a passphrase group for staff, IoT and guests, provisions it, shows the passphrase comment per client in the registration table, and gives the IoT and guest VLANs their own addresses, DHCP and forward-chain drops, so guests stay out of the office LAN and away from IoT. Disabling a passphrase revokes it.
-   **[Enterprise Wi-Fi and MAC authentication](/docs/wireless/wifi/configuring-enterprise-and-mac-authentication/)**: New Wi-Fi guide. `/interface/wifi/aaa` and MAC authentication with `query-radius` had no example, and the existing enterprise guide covered a standalone access point with `/radius`, not CAPsMAN. The guide builds the certificates, User Manager groups for staff with PEAP/MSCHAPv2 and devices with PAP, a Staff SSID with WPA2-Enterprise and WPA3-Enterprise with FT, and an IoT SSID with PSK plus an access-list rule that sends MAC addresses to RADIUS with `username-format=aaaaaaaaaaaa`. It links from the [User Manager](/docs/authentication-authorization-accounting/user-manager/) page.
-   **[hAP be3 Media first steps](/docs/wireless/wifi/first-steps-hap-be3-media/) and [Multi-Link Operation](/docs/wireless/wifi/multi-link-operation/)**: New Wi-Fi pages. The first covers connecting, what the default configuration does, an internet check, an own Wi-Fi network with `/interface/wifi/network` and a separate 2.4 GHz IoT network. The second covers MLO-capable radios, MLO with the network menu, `mlo=no`, the WPA3 requirement, an MLD without the network menu, MLO with CAPsMAN and how to check a client.

## Firewall & QoS

-   **[Packet flow](/docs/firewall-and-quality-of-service/packet-flow-in-routeros/)**: The four switch-chip diagrams are redrawn as SVG in the style of the other diagrams on the page, with light and dark variants, wider diamonds and the path of each walkthrough highlighted.

## Getting Started

-   **[Upgrade](/docs/getting-started/installation-and-upgrade/upgrade/), [Packages](/docs/getting-started/installation-and-upgrade/packages/)**: Screenshots retaken in WinBox 4.5, with the text using 192.168.88.1 and 192.168.88.2 instead of internal lab addresses, and the page naming the Upload button. A mirror only fetches packages of a newer version than its own. A new CLI example for a local package source and a mirror replaces the WinBox-only section: a read, winbox and ftp user on the main router, an optional mirror with `packs` and `force-check`, then a refresh and `download-all` on the router that upgrades. The minimum check interval is 5 minutes.
-   **[IPv6 neighbour discovery](/docs/getting-started/networking-fundamentals/ipv6-neighbor-discovery/)**: Documented pool-derived prefix lifetimes and the other router advertisement options.

## Diagnostics & Monitoring

-   **[Netwatch](/docs/diagnostics-monitoring-and-troubleshooting/netwatch/) and [VRF](/docs/user-guides/routing-and-networking-protocols/vrf/)**: Disclosed how the DNS probe behaves in a VRF.

## VPN

-   **[GRE](/docs/virtual-private-networks/gre/) and [EoIP](/docs/virtual-private-networks/eoip/)**: Examples for IPv6-only sites: a bridged EoIPv6 tunnel and an IPv4-over-GRE6 tunnel, both over an IPv6-only link with the default firewall, which needs no rule. `remote-address` accepts DNS names on `gre`, `gre6`, `eoip` and `eoipv6`, and the resolved address shows in `current-remote-address`. The GRE troubleshooting line that said it takes only an IP address is fixed.

## Authentication & AAA

-   **[User Manager](/docs/authentication-authorization-accounting/user-manager/) and [RADIUS](/docs/authentication-authorization-accounting/radius/)**: Added "Change a plan while the user is connected", which changes a limitation with `activate-user-profile` by CoA, a table of which changes send CoA and which send a Disconnect, and what happens when the NAS does not answer. Also new: "User names with a domain" and "Send the users of another realm to another server". RADIUS now says that incoming requests are checked with the secret of the entry whose address matches the source address, that a DHCP lease is found by `Acct-Session-Id`, and that a router login answers NAK. The examples use neutral user names throughout.

## Bridging & Switching

-   **[QoS](/docs/bridging-and-switching/quality-of-service/)**: The PFC section and the pause-threshold reference explain the global XOFF as the last resort that per-port thresholds should avoid, keep thresholds at 25% or less on chips without Dynamic Buffers, state that the buffer use of ports congesting together adds up, and describe `auto` as the general-purpose default. The resume threshold is a distance below the pause threshold.

## Developer Guides

-   **[API](/docs/developer-guides/api/) and [REST API](/docs/developer-guides/rest-api/)**: Documented the JSON replies of the API and the value types of the REST API.

## Management Tools

-   **[WinBox](/docs/management-tools/winbox/)**: Documented launching WinBox 4 from the command line, and added the GUI settings panel screenshot, the reset configuration dialog and the FastTrack dummy rules.

## Hardware

-   **Hardware quick guides**: A quick guide batch was published with its PDFs.
