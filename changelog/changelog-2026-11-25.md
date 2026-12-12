---
title: "Documentation updates - November 25, 2026"
date: 2026-11-25T00:00:00.000Z
slug: /changelog-2026-11-25
source: https://manual.mikrotik.com/changelog/changelog-2026-11-25
captured_at: '2026-12-12T06:31:20.554Z'
tags:
  - label: "Documentation changelog"
    permalink: changelog
---

Summary of documentation changes made on November 25, 2026.

## Image & Asset Management

A site-wide image audit replaced hand-drawn or mismatched diagrams with Mermaid or SVG drawings built from each page's own configuration, retook screenshots in WinBox 4 with the page examples, and gave images descriptive alt text.

-   **[VPN pages](/docs/virtual-private-networks/)**: The topology diagrams now use the addresses in each page's configuration. [L2TP](/docs/virtual-private-networks/l2tp/) shows server 203.0.113.1 and client 203.0.113.2 with an office network of 192.168.88.0/24, [SSTP](/docs/virtual-private-networks/sstp/) the same pair, [OpenVPN](/docs/virtual-private-networks/openvpn/) an office at 203.0.113.1 with a pool of 10.0.0.10 to 10.0.0.100. The [IPsec site-to-site](/docs/virtual-private-networks/ipsec/site-to-site/) diagrams replace a WireGuard drawing and a drawing with the wrong LAN behind the server. [PPPoE](/docs/virtual-private-networks/pppoe/) gains a sequence diagram of the PADI, PADO, PADR and PADS exchange, the session phase and PADT. A DDoS botnet diagram that the Confluence import had linked as the PPPoE topology is removed from every version.
-   **[Packet flow](/docs/firewall-and-quality-of-service/packet-flow-in-routeros/), [Filter](/docs/firewall-and-quality-of-service/firewall/filter/)**: The chain diagram and the four switch-chip diagrams are redrawn as SVG and Mermaid, with the path of each walkthrough highlighted in numbered steps. The old overview that showed an unexplained `HTB*` is replaced by a hardware-offload diagram and a sentence that packets the switch chip forwards never reach the CPU.
-   **[Bonding examples](/docs/high-availability-solutions/user-guides/bonding-examples/), [HTB](/docs/firewall-and-quality-of-service/queues/htb-hierarchical-token-bucket/), [Queue size](/docs/firewall-and-quality-of-service/queues/queue-size/), [Queue burst](/docs/firewall-and-quality-of-service/queues/queue-burst/), [VRF](/docs/user-guides/routing-and-networking-protocols/vrf/)**: The bonding diagram had the two routers' addresses swapped and is now a Mermaid drawing with both EoIP tunnels. The HTB trees use the example's `parent=ether1` instead of `parent=Local-interface`. The queue burst charts draw `max-limit`, `burst-threshold` and `limit-at` at the heights the tables give. The VRF diagrams show the VRF of each link, and the VRF example is corrected: customer two's CE1 has 10.4.4.5/24 and routes through 10.4.4.3, and the PE2 address carries its prefix length.
-   **[SNMP](/docs/diagnostics-monitoring-and-troubleshooting/snmp/), [NetFlow analysis](/docs/diagnostics-monitoring-and-troubleshooting/traffic-flow/netflow-analysis-with-elasticsearch/), [VRRP](/docs/high-availability-solutions/vrrp/), [DHCP relay](/docs/network-management/dhcp/relay/), [Web proxy](/docs/network-management/proxy/web-proxy/), [IGMP/MLD snooping](/docs/bridging-and-switching/user-guides/bridge-igmp-mld-snooping/)**: Redrawn as Mermaid, with the image text corrected.
-   **[RA Guard](/docs/bridging-and-switching/)**: The diagram now uses the example's ports, ether1 as the trusted uplink and ether2 to ether4 as untrusted. The broken one-cell table with `Trusted RA=yes` is a code block with `trusted-ra=yes`, and a duplicated DHCP snooping warning is gone.
-   **[Netwatch](/docs/diagnostics-monitoring-and-troubleshooting/netwatch/), [Graphing](/docs/diagnostics-monitoring-and-troubleshooting/graphing/), [Clock](/docs/system-information-and-utilities/clock/), [NTP](/docs/system-information-and-utilities/ntp/), [Note](/docs/system-information-and-utilities/note/), [Scheduler](/docs/system-information-and-utilities/scheduler/), [TFTP](/docs/system-information-and-utilities/tftp/), [Wake-on-LAN](/docs/system-information-and-utilities/wake-on-lan/), [Supout.rif](/docs/getting-started/supout-rif/)**: Screenshots retaken in WinBox 4 with the page examples, and the graphing screenshot now shows a graph with data.
-   **[WebFig](/docs/management-tools/webfig/)**: The Skin Designer screenshots were unreadable strips and are retaken at a legible width, the text example now uses the same MTU interval the screenshots show, and the skin design example says what each of its three screenshots shows.
-   **[Netinstall on Windows](/docs/getting-started/installation-and-upgrade/netinstall/netinstall-windows/), [Bluetooth tag tracking](/docs/internet-of-things/bluetooth/user-guides/bluetooth-tag-tracking-mqtt-thingsboard/)**: Every image has an alt text that describes what it shows, and the text matches the screenshots.
-   **[ThingsBoard container](/docs/containers/user-guides/container-thingsboard-mqtt-http-server/)**: Two near-duplicate screenshots are removed and the text refers to the earlier ones.
-   **[WinBox legacy](/docs/management-tools/winbox-legacy/), [CAPsMAN](/docs/wireless/abgn/capsman/)**: The loader has no "Secure mode" check box but an "Open In New Window" one, the steps no longer refer to callouts the screenshot does not have, and the CAPsMAN captions sit before the screenshots they describe.
-   **[Wireless](/docs/wireless/)**: Alt text added, MAC addresses blurred, and diagram labels fixed across the wireless guides.
-   **[Back To Home](/docs/network-management/cloud/back-to-home/), [File Share](/docs/network-management/cloud/file-share/), [User Manager](/docs/authentication-authorization-accounting/user-manager/)**: Screenshots that showed invite link keys, real user names or an internal address are replaced. The image under the printable voucher card was a Confluence error box rather than a voucher, and now shows the output of the default template.

## Bridging & Switching

-   **[Spanning tree](/docs/bridging-and-switching/user-guides/spanning-tree-protocol/), [Dot1X](/docs/authentication-authorization-accounting/dot1x/)**: A port that spanning tree blocks carries the comment `blocked by stp` in `/interface` and `/interface/bridge/port`, and a port waiting for Dot1X authentication carries `blocked by dot1x`. Neither comment shows while the link is down.
-   **[Switch ACL](/docs/bridging-and-switching/switch-chip-features/)**: Documented `cpu-high-priority` and the QoS action arguments in switch rules, with the WinBox rule counters.

## System

-   **[Neighbour discovery](/docs/system-information-and-utilities/neighbor-discovery/)**: `discovered-by` lists a protocol only while the neighbour still announces itself over it, so a neighbour that goes silent over one protocol keeps its entry while another protocol is still heard. `cdp-version=auto` sends CDPv2 and adds CDPv1 only when a neighbour reports CDPv1, and the `running` field shows the features a neighbour announces.

## High Availability Solutions

-   **[PCC](/docs/high-availability-solutions/load-balancing/per-connection-classifier/)**: The example now keeps working with the default configuration. The mangle rules match only `connection-mark=no-mark` with `connection-state=new`, so classification runs once. The default fasttrack rule needs `connection-mark=no-mark`, otherwise its connections skip the routing marks and leave through the main table. Both provider interfaces go in the `WAN` interface list, and a new optional section covers the router's own connections in the `input` and `output` chains.

## Management Tools

-   **[CMR](/docs/management-tools/cmr/)**: New section "Back up and replace the server". Clients are paired with the server's local ID, not its address or hardware, so a binary backup restored on another device gets a new local ID and the clients stay paired but disconnected. The procedure adds the spare address to the clients' `controller-addresses`, saves `/cmr/export show-sensitive`, installs `cmr` on the replacement, imports the file and checks the device and client lists. Without the saved local ID, `/cmr/client/forget` and pair the client again.

## Getting Started

-   **[IPv6 addresses](/docs/getting-started/networking-fundamentals/ipv6-addresses/)**: Clarified the IPv6 link-local address settings, with the matching `/ipv6/address` and `/ipv6/settings` rows.

## Introduction

-   **[Introduction](/docs/introduction/)**: Added a description of the MikroTik support request flow.

## Hardware

-   **Hardware quick guides**: A batch of quick guides was processed and got their PDFs.
