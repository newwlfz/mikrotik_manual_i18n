---
title: "Documentation updates - November 30, 2026"
date: 2026-11-30T00:00:00.000Z
slug: /changelog-2026-11-30
source: https://manual.mikrotik.com/changelog/changelog-2026-11-30
captured_at: '2026-12-12T06:31:20.554Z'
tags:
  - label: "Documentation changelog"
    permalink: changelog
---

Summary of documentation changes made on November 30, 2026.

## Bridging & Switching

-   **[Bridge](/docs/bridging-and-switching/)**: DHCP snooping no longer disables the fast path, and the [packet flow](/docs/firewall-and-quality-of-service/packet-flow-in-routeros/) page agrees.
-   **[QoS](/docs/bridging-and-switching/quality-of-service/)**: Explained what the lossless pool share resolves to. `auto` splits the shared buffers evenly between the lossy and lossless pools, and the split applies only while a lossless traffic class is active. A half-size lossless pool therefore reads as a smaller pool, not as a regression, and `lossless-buffers=100%` restores the whole shared pool. The monitor lists only the pools that have an active traffic class. QSFP sub-interfaces share one hardware port, so their usage values are the values of the whole port.
-   **[L3 hardware offloading](/docs/bridging-and-switching/l3-hardware-offloading/), [MACsec](/docs/bridging-and-switching/macsec/), [VXLAN](/docs/bridging-and-switching/vxlan/)**: The switch chip package is called `switch-marvell`, not `prestera-cpss`.

## Diagnostics & Monitoring

-   **[SNMP](/docs/diagnostics-monitoring-and-troubleshooting/snmp/)**: New BRIDGE-MIB subsection that covers the whole implemented group instead of only the newest objects, names the groups that are absent and maps the STP objects to the bridge monitor fields. The MIKROTIK-MIB file defines only the `1.3.6.1.4.1.14988` enterprise tree, so the page points the standard MIBs at their IETF documents.
-   **[Traffic generator](/docs/diagnostics-monitoring-and-troubleshooting/traffic-generator/)**: `packet-size` is limited by the L2MTU of the port interface.

## Management Tools

-   **[CMR](/docs/management-tools/cmr/)**: Added TLS and pairing credentials, revoking a device and `forget`. TLS starts from the first packet with the credentials inside it, and pairing survives a password change, a disabled pairing user and a removed pairing user. `/cmr/device/remove` drops the provisioned configuration, including the Wi-Fi networks and passphrases: at once for a connected device, and on reconnect for an offline one, across a reboot. `forget` keeps the server's approval. Added a paragraph on a stolen device. The network topology shows Wi-Fi links. Without `vlan-id`, the dynamic Wi-Fi interfaces must be in the discovery list, and `include=LAN,dynamic` survives a re-provisioning that leaves a stale WiFi 7 MLD entry. With `vlan-id`, a VLAN interface on the bridge goes in the discovery list.

## CLI Reference

-   **CLI reference**: Regenerated from the current development branch, which shows `switch-marvell` instead of `prestera-cpss`, drops the syscaps that are not published and renders the switch type as a plain enum. The `tr069-client` page moved to the flat layout after `reset-tr069-config` was removed.

## Hardware

-   **[ROSE Data Server](/hardware/rose-data-server/)**: Added the pre-installed apps.
-   **[IAQM THC2PV](/hardware/iaqm-thc2pv-w-and-iaqm-thc2pv-g/)**: Added the FCC and ISED compliance sections.
-   **Hardware quick guides**: Deduplicated the images. Thirty canonical QR codes in a shared folder replace about 3,600 per-page copies, and canonical logos, the EAC and UA conformity marks, the FCC and UKCA badges and the safety pictograms replace the per-page copies. All 135 quick-guide PDFs were regenerated.
