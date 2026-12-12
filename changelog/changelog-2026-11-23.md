---
title: "Documentation updates - November 23, 2026"
date: 2026-11-23T00:00:00.000Z
slug: /changelog-2026-11-23
source: https://manual.mikrotik.com/changelog/changelog-2026-11-23
captured_at: '2026-12-12T06:31:20.554Z'
tags:
  - label: "Documentation changelog"
    permalink: changelog
---

Summary of documentation changes made on November 23, 2026.

## Management Tools

-   **[TR-069](/docs/management-tools/tr-069/)**: Rewritten around tasks: connect to an ACS over HTTPS with the connection-request firewall rule, check and troubleshoot, how a session works (event codes, Inform, connection requests), the data models, changing configuration, upgrading RouterOS, uploading files, factory reset and preparing routers with a custom default script. `reset-tr069-config` is dropped because the command is being removed. Tested on CHR against GenieACS and a minimal CWMP ACS, including the CA check, the client certificate, the error texts, the retry backoff, Digest authentication and the Upload and Download of configuration, log and factory files. The data model version the router reports is 2.15, not amendment 11.
-   **[Console](/docs/management-tools/console/)**: Verified prompts, navigation with `/` and `..`, the multi-line continuation prompt, the `/password` prompt, tab completion and abbreviations, HotLock with F7, `:lock`, Control+R search, F1 help and chat between sessions in live SSH sessions. Safe mode now lists the other sessions, `/quit n` and the 100-change limit. The old v6 demo-licence prompt, v6 route print outputs and the v3 safe-mode screenshot are gone.
-   **[WinBox](/docs/management-tools/winbox/), [WebFig](/docs/management-tools/webfig/), [Dude](/docs/management-tools/dude/)**: Checked against WinBox 4.5 and reviewed with fresh eyes. The WinBox tab toolbar has Find and Filter but no Sort, filtering ends with Apply, and the settings include Theme (Auto, Dark, Light), Confirm item removal and the GUI file cache, with the dangling table and figure references and the alt-text typos fixed. The WebFig HTTPS example signs the WebFig certificate with `ca=local-cert` and an IP subject alternative name, because the old steps signed it without `ca=` and left a self-signed certificate that exporting the root CA does not fix, and the export command now names the file. Design Skin sits in the top-right menu and is missing for a group without the `policy` policy. The Dude page gains how to run the Dude server, tested on a CHR, and the dynamic `dudes` service entry.
-   **[Serial console](/docs/management-tools/serial-console/)**: Two CHRs joined serial port to serial port show `console disable`, the port settings, `/system/serial-terminal` and special-login reaching the other router's serial console. The x86 and CHR defaults are 9600 baud with no flow control.

## Getting Started

-   **[Configuration management](/docs/getting-started/configuration-management/)**: The index is rewritten around tasks: undo and redo, safe mode, export, import, auto import and reset. All outputs are captured on a CHR in page order. Safe mode asks on `/quit` and unrolls the changes, a session cut silently is undone later, and changes from other sessions and from the REST API are undone as well. History walks back and is cleared at reboot. Export does not include users, certificates or passwords, while groups and SSH public keys are exported. Import appends and fails on an existing entry, and reset supports `keep-users`, `skip-backup` and `run-after-reset`.
-   **[Packages](/docs/getting-started/installation-and-upgrade/packages/) and [Upgrade](/docs/getting-started/installation-and-upgrade/upgrade/)**: Install from the router and from files, `auto` install with `.auto.npk`, disable, uninstall, downgrade and the log messages are captured on a CHR. The package tables are rebuilt from the archives for every architecture, which adds `hotspot`, `netinstall`, `openflow` and `wifi-halow-mm` and removes `lora` and `lte`, and the system package file names are corrected. The upgrade page covers the status texts, download-only, extra packages, channel downgrade, the weekly scheduler example and a router still on v6 going to v7 in one step.
-   **[CHR installation](/docs/getting-started/installation-and-upgrade/install/chr-installation/)**: The images come as ZIP archives, except the OVA, and the free licence wording is corrected.
-   **[Netinstall on Linux](/docs/getting-started/installation-and-upgrade/netinstall/netinstall-linux/)**: The options table matches the help of `netinstall-cli`, and the package file name pattern is documented.

## Containers

-   **[Containers](/docs/containers/)**: Property tables moved to the CLI reference, with 77 of 83 `/container` rows described, plus `config`, `envs`, `mounts`, `save` and `log`. The guide was tested on a CHR with a 2 GB data disk, where a container on one bridge reached a container on another bridge through the router, so isolated networks need forward drop rules between their subnets while internet access stays. The default registry is `docker.io`, not `lscr.io`, and the property is `envlists`, not `envlist`.
-   **[Postgres container](/docs/containers/user-guides/container-postgres/) and [mosquitto container](/docs/containers/user-guides/container-mosquitto-mqtt-server/)**: Postgres reaches pgAdmin through a dst-nat rule instead of disabling WebFig, and both containers share the veth1 address. The mosquitto TLS config puts `listener 8883` before `tls_version`, which mosquitto 2.x requires, and RouterOS copies the image's default `mosquitto.conf` into the empty mount on first start, so the file is edited there instead of being downloaded over SFTP.
-   **[Available apps](/docs/containers/apps/available-apps/)**: Added the five catalog apps that the list was missing, with their descriptions.

## Network Management

-   **[OpenFlow](/docs/network-management/openflow/)**: The example now runs as printed against a Faucet controller on two CHRs: `ether2` and `ether3`, a documentation address for the controller and 23 flows over tables 0 to 4. The page states that packets on an OpenFlow port skip the regular stack, so an address on such a port does not answer, that the router keeps the installed flows when the controller goes away, and how to manage the router and reach the controller from a port that is not an OpenFlow port. The YAML fence and the full flow table in a collapsible block are new, and the port and flow statistics are re-captured with all the `/openflow` CLI rows described.

## Bridging & Switching

-   **[Quality of service](/docs/bridging-and-switching/quality-of-service/), [L3 hardware offloading](/docs/bridging-and-switching/l3-hardware-offloading/), [Loop protect](/docs/bridging-and-switching/user-guides/loop-protect/)**: The L3HW monitor rows describe the counters and settings, the QoS page names the drop counter to read, and loop protect explains the ports it blocks.
-   **[Layer 2 misconfiguration](/docs/bridging-and-switching/user-guides/layer2-misconfiguration/)**: Added the warning about a VLAN on a bridge slave port and what an undefined packet reception looks like.
-   **[Switch chip features](/docs/bridging-and-switching/marvell-prestera-switch-chip-features/)**: Dynamic switch ACL rules now show their comments.
-   **[NVIDIA DGX Spark clusters](/docs/bridging-and-switching/user-guides/nvidia-dgx-spark/)**: New "Cables and links" section with the DAC cable per switch model, the breakout option and the link checks, and a link-troubleshooting entry. The CRS504 example no longer uses 802.3x flow control, because a fabric that carries only the cluster traffic needs none, and it sets `fec91` explicitly, because `auto` leaves a 100 Gbit/s link without forward error correction. The CRS804 example moves to PFC with ECN on the lossless class, so bulk RDMA can share it, and adds a threshold section and a bulk-transfer table. The host settings become a systemd service that runs after the fabric interfaces exist and before Docker, so a restarted unit never starts the model server without DSCP trust and PFC. The start script is printed in full, stops when the unit has no RoCEv2 GID for its address, and a note covers the SSH tunnel needed because the API carries the key and prompts in plain HTTP.

## High Availability Solutions

-   **[VRRP](/docs/high-availability-solutions/vrrp/)**: Corrected the statement about the source MAC address of hardware-offloaded VRRP.
-   **[Failover](/docs/high-availability-solutions/load-balancing/failover-wan-backup/), [PCC](/docs/high-availability-solutions/load-balancing/per-connection-classifier/)**: Wording pass on the two pages after a support report.

## User Guides

-   **[BGP FAQ](/docs/user-guides/routing-and-networking-protocols/unicast/bgp/faq/)**: Added an entry about monitoring BGP with SNMP.

## Hardware

-   **Hardware quick guides**: Published the CRS106-1C-5S, CRS112-8P-4S-IN, CRS305-1G-4S+OUT and CRS310-1G-5S-4S+IN quick guides and the Chateau 5G, Chateau 5G ax, Chateau 5G R16, Chateau LTE6-US, Chateau LTE6 ax and Chateau LTE18 ax guides, each with its PDF. The LTE models gained the check step for the mobile connection.

## CLI Reference

-   **Certificate, bonding, QoS, MACsec, LoRa**: Regenerated pages pick up the current parameter set.
