---
title: "Documentation updates - November 20, 2026"
date: 2026-11-20T00:00:00.000Z
slug: /changelog-2026-11-20
source: https://manual.mikrotik.com/changelog/changelog-2026-11-20
captured_at: '2026-12-12T06:31:20.554Z'
tags:
  - label: "Documentation changelog"
    permalink: changelog
---

Summary of documentation changes made on November 20, 2026.

## VPN

-   **[IPsec](/docs/virtual-private-networks/ipsec/)**: The single 1,600-line page is now a section of seven pages: concepts with a table of the menus and the setups, [site-to-site](/docs/virtual-private-networks/ipsec/site-to-site/), road warrior with certificates, road warrior with EAP and User Manager, [route-based IPsec with XFRM](/docs/virtual-private-networks/ipsec/route-based-ipsec-xfrm/), firewall and routing, and troubleshooting. Every subject was rebuilt on two CHRs with a direct link. The site-to-site page now says when the extra NAT and FastTrack rules are needed: the default masquerade rule carries `ipsec-policy=out,none`, so a separate NAT bypass rule is unnecessary. The split-tunnel drop rule is placed before the default IPsec accept rule, where it still matches. The EAP page uses `/certificate/add-acme` instead of the obsolete `enable-ssl-certificate`.
-   **[L2TP](/docs/virtual-private-networks/l2tp/), [SSTP](/docs/virtual-private-networks/sstp/), [OpenVPN](/docs/virtual-private-networks/openvpn/), [PPPoE](/docs/virtual-private-networks/pppoe/), [6to4](/docs/virtual-private-networks/6to4/)**: Each page now opens with the tasks it serves and ends with troubleshooting, and the [VPN index](/docs/virtual-private-networks/) is a table of which tunnel to use for what. L2TP keeps all its traffic on UDP 1701 on both sides. OpenVPN defaults to Blowfish and SHA1, so the examples set AES-256-GCM, and the 27-character user name limit is gone. SSTP covers every `tls-version` value and the messages of failed connections. PPPoE covers the MTU of 1492, MRRU, IPv6 prefix delegation over PPP and a client on two links. 6to4 covers the firewall rule for IP protocol 41 and the routed prefix.

## High Availability Solutions

-   **[Failover](/docs/high-availability-solutions/load-balancing/failover-wan-backup/), [PCC](/docs/high-availability-solutions/load-balancing/per-connection-classifier/), [Bonding](/docs/high-availability-solutions/bonding/), [Bonding examples](/docs/high-availability-solutions/user-guides/bonding-examples/), [High Availability index](/docs/high-availability-solutions/)**: Rebuilt around complete examples. Failover starts from the gateway check and adds recursive routes through test hosts, with the WAN interface list and the routes of DHCP and PPPoE clients named. The load balancing index gains a table of what to use for what. The PCC example is complete before the explanation, and two errors are fixed: the output chain needs an accept rule for connected networks so the router still reaches its own LAN, and the main-table routes need `check-gateway` so a group does not lose its connections when one provider gateway fails. Both pages were tested on a router running the rules of the default configuration, where the second WAN port must be out of the bridge and in the WAN interface list.

## Bridging & Switching

-   **[NVIDIA DGX Spark clusters](/docs/bridging-and-switching/user-guides/nvidia-dgx-spark/)**: New page for clusters of DGX Spark units built on CRS504, CRS804 and CRS812 switches. It covers how to plan the cluster and choose a switch, cabling and the two interfaces per QSFP port, a CRS504 fabric at 100 Gbit/s, and a CRS804 at 200 Gbit/s with PFC on traffic class 3, host DSCP trust and NCCL on both interfaces. A congestion check names the switch and host counters to expect, and example results are given for model serving. The [QoS](/docs/bridging-and-switching/quality-of-service/) page links to it from the RoCE example.
-   **[QoS](/docs/bridging-and-switching/quality-of-service/)**: The RoCE example sets explicit PFC thresholds of 128 KiB to pause and 64 KiB to resume. With `auto` thresholds the switch pauses every port when the lossless pool fills, while explicit thresholds pause only the senders. The switch takes the egress rate of a PFC receive port from the link speed, so the example no longer sets `egress-rate-queue3`.

## Authentication & AAA

-   **[Dot1X](/docs/authentication-authorization-accounting/dot1x/)**: The page now starts with tasks: authenticate the devices on a port, assign a VLAN from RADIUS, the guest, reject and server-fail VLANs, MAC authentication, reauthentication and accounting, dynamic switch rules, a RouterOS port as a supplicant, and a troubleshooting table. Property tables moved to the CLI reference, and the new [section index](/docs/authentication-authorization-accounting/) says what each page is for.
-   **[RADIUS](/docs/authentication-authorization-accounting/radius/), [PPP AAA](/docs/authentication-authorization-accounting/ppp-aaa/), [User Manager](/docs/authentication-authorization-accounting/user-manager/)**: Added what the default firewall does to each service. An L2TP client does not connect until an input rule accepts UDP 1701. A connected PPP user reaches the whole LAN and only ping on the router, and a `vpn-in` chain that accepts one address and drops the rest limits the user to that device. A Disconnect-Request from the WAN side gets no reply until UDP 3799 is accepted before the default drop rule. PPP AAA also names the command that enables the L2TP server and takes the profile of a RADIUS user from `Mikrotik-Group`. User Manager warns that `use-profiles` applies to all users and shows both licence tables.

## Network Management

-   **[DHCP server](/docs/network-management/dhcp/server/)**: New IPv6-mostly example. With `ipv6-only-preferred` on the server, clients that support DHCP option 108 get no address and no lease, while other clients get a lease and the router advertisement carries the PREF64 prefix set in `/ipv6/nd`. The example includes a check of the lease list.
-   **[Reverse proxy](/docs/network-management/proxy/reverse-proxy/)**: `vrf` on a rule selects the VRF of the connection to the server, while `vrf` in `/ip/service` selects where the proxy listens. Tested with a server in `main` and another in a VRF.

## CLI Reference

-   **[Dot1X](/docs/cli-reference/interface/dot1x/server/), [PPPoE client](/docs/cli-reference/interface/pppoe-client/), [User Manager](/docs/cli-reference/user-manager/), [XFRM](/docs/cli-reference/interface/xfrm/)**: Rows filled for the pages rebuilt on this day, including the Dot1X server and client properties, the PPPoE client settings and the User Manager attributes, payment and user group entries.
