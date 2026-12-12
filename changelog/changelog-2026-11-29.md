---
title: "Documentation updates - November 29, 2026"
date: 2026-11-29T00:00:00.000Z
slug: /changelog-2026-11-29
source: https://manual.mikrotik.com/changelog/changelog-2026-11-29
captured_at: '2026-12-12T06:31:20.554Z'
tags:
  - label: "Documentation changelog"
    permalink: changelog
---

Summary of documentation changes made on November 29, 2026.

## Diagnostics & Monitoring

-   **[IP scan](/docs/diagnostics-monitoring-and-troubleshooting/ip-scan/), [Netwatch](/docs/diagnostics-monitoring-and-troubleshooting/netwatch/), [Flood ping](/docs/diagnostics-monitoring-and-troubleshooting/flood-ping/), [Health](/docs/diagnostics-monitoring-and-troubleshooting/health/), [Log](/docs/diagnostics-monitoring-and-troubleshooting/log/)**: Corrected claims that did not match the device. IP scan in interface mode takes the `/24` of the first packet and scans it, so it is not passive. A Netwatch simple probe also defaults to a 10 second interval. Flood ping reports `interval` as the display refresh and its size floor is 38. Ping `dscp` applies to IPv4 only. The traffic generator has no fast path, so its packets never reach the sniffer. The CPU load and profiler `cpu=total` average the cores, they do not sum them. The log topics and the `monitor-traffic` rows are corrected as well.
-   **[SNMP](/docs/diagnostics-monitoring-and-troubleshooting/snmp/), [Downgrading](/docs/diagnostics-monitoring-and-troubleshooting/downgrading-routeros/), [NetFlow analysis](/docs/diagnostics-monitoring-and-troubleshooting/traffic-flow/netflow-analysis-with-elasticsearch/)**: The script index in the SNMP run OID is the script's internal ID, and the community list includes `AES256` and `start-trap`. The `allowed-versions` list of device mode is a second limit next to `minimum-version`. NetFlow version 1 does carry protocol and ToS, it lacks AS numbers and netmask lengths.
