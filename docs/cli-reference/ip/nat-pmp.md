---
sidebar_key: "cli-reference/ip/nat-pmp"
title: "nat-pmp"
source: https://manual.mikrotik.com/docs/cli-reference/ip/nat-pmp
captured_at: '2026-12-12T06:29:57.689Z'
---

-----------

## ip/nat-pmp 
**Type:** Settings Directory

NAT Port Mapping Protocol (NAT-PMP, [RFC 6886](https://www.rfc-editor.org/rfc/rfc6886)) service settings. While enabled, the service waits for mapping requests from the internal interfaces on UDP port 5351, shown as a dynamic `natpmp` entry in `/ip/service`. Configuration examples are on the [NAT-PMP guide page](../../../firewall-and-quality-of-service/nat-pmp/).

<ArgTable c1="Argument" c2="Type" c3="Description">
<ArgTableRow arg="enabled" typ="bool">Enable the NAT-PMP service. Default: no.</ArgTableRow>
</ArgTable>
