---
sidebar_key: "cli-reference/interface/wifi/wps-client"
sidebar_position: 29
title: "wps-client"
source: https://manual.mikrotik.com/docs/cli-reference/interface/wifi/wps-client
captured_at: '2026-12-18T09:09:40.362Z'
---

-----------

## interface/wifi/wps-client 
**Type:** Command

Gets authentication information from a WPS-enabled AP and connects to it. Takes the interface as the first argument, `duration` (time out when no AP is found, unlimited by default) and `interval` (output update interval, default 1s). See [WiFi](/docs/cli-reference/interface/wireless).

<ArgTable c1="Argument" c2="Type" c3="Description">
<ArgTableRow arg="ssid" typ="string">Connect only to APs with this SSID. Default: none.</ArgTableRow>
<ArgTableRow arg="mac-address" typ="macAddr">Connect only to the AP with this MAC address (BSSID). Default: none.</ArgTableRow>
<ArgTableRow arg="create-profile" typ="string"></ArgTableRow>
<ArgTableRow arg="dpp-uri" typ="string"></ArgTableRow>
</ArgTable>

<ArgTable c1="Read-only Argument" c2="Type" c3="Description">
<ArgTableRow arg="status" typ="string"></ArgTableRow>
<ArgTableRow arg="ssid" typ="string"></ArgTableRow>
<ArgTableRow arg="mac-address" typ="macAddr"></ArgTableRow>
<ArgTableRow arg="manufacturer" typ="string"></ArgTableRow>
<ArgTableRow arg="model" typ="string"></ArgTableRow>
<ArgTableRow arg="passphrase" typ="string"></ArgTableRow>
<ArgTableRow arg="authentication" typ="string"></ArgTableRow>
<ArgTableRow arg="encryption" typ="string"></ArgTableRow>
</ArgTable>
