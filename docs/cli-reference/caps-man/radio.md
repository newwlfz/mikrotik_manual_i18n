---
sidebar_key: "cli-reference/caps-man/radio"
title: "radio"
source: https://manual.mikrotik.com/docs/cli-reference/caps-man/radio
captured_at: '2026-12-12T06:29:57.689Z'
---

-----------

## caps-man/radio 
**Package:** wireless-rep
**Type:** Directory

Radios of the connected CAPs.

<ArgTable c1="Flag" c2="Name" c3="Description">
<ArgTableRow arg="L" typ="local">Whether the radio is a local radio of the CAPsMAN router.</ArgTableRow>
<ArgTableRow arg="P" typ="provisioned">Whether the radio is provisioned.</ArgTableRow>
</ArgTable>

<ArgTable c1="Read-only Argument" c2="Type" c3="Description">
<ArgTableRow arg="radio-mac" typ="macAddr">MAC address of the radio.</ArgTableRow>
<ArgTableRow arg="remote-cap-name" typ="string">Identifier of the CAP of the radio.</ArgTableRow>
<ArgTableRow arg="remote-cap-identity" typ="string">Identity of the CAP of the radio.</ArgTableRow>
<ArgTableRow arg="interface" typ="iface_enum">Master interface of the radio.</ArgTableRow>
</ArgTable>
