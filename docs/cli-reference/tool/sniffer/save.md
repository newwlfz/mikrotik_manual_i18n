---
sidebar_key: "cli-reference/tool/sniffer/save"
sidebar_position: 6
title: "save"
source: https://manual.mikrotik.com/docs/cli-reference/tool/sniffer/save
captured_at: '2026-12-12T06:29:57.689Z'
---

-----------

## tool/sniffer/save 
**Type:** Command

Writes the packets in memory to a file. Since RouterOS 7.20 the file is always in pcapng format, also with a `.pcap` extension; it carries the interface name, the direction and nanosecond timestamps of each packet. See [Packet sniffer](../../../../diagnostics-monitoring-and-troubleshooting/packet-sniffer/).

<ArgTable c1="Argument" c2="Type" c3="Description">
<ArgTableRow arg="file-name" typ="file">Name of the file to write, for example `capture.pcap`.</ArgTableRow>
</ArgTable>
