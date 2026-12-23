---
sidebar_key: "cli-reference/system/gps/monitor"
sidebar_position: 1
title: "monitor"
source: https://manual.mikrotik.com/docs/cli-reference/system/gps/monitor
captured_at: '2026-12-23T17:12:36.472Z'
---

-----------

## system/gps/monitor 
**Package:** gps
**Type:** Command

Shows the data received from the GPS receiver. See [GPS](/docs/mobile-networking).

<ArgTable c1="Read-only Argument" c2="Type" c3="Description">
<ArgTableRow arg="date-and-time" typ="date">Date and time received from GPS.</ArgTableRow>
<ArgTableRow arg="latitude" typ="string">Latitude in the format set by `coordinate-format`; `none` without a position fix.</ArgTableRow>
<ArgTableRow arg="longitude" typ="string">Longitude in the format set by `coordinate-format`; `none` without a position fix.</ArgTableRow>
<ArgTableRow arg="altitude" typ="string">Altitude based on GPS data.</ArgTableRow>
<ArgTableRow arg="speed" typ="string">The current moving speed of the GPS unit.</ArgTableRow>
<ArgTableRow arg="destination-bearing" typ="string">The bearing from the current position toward a configured destination waypoint.</ArgTableRow>
<ArgTableRow arg="true-bearing" typ="string">Current heading relative to true north.</ArgTableRow>
<ArgTableRow arg="magnetic-bearing" typ="string">Current heading relative to magnetic north.</ArgTableRow>
<ArgTableRow arg="valid" typ="bool">Whether the receiver has a valid position fix.</ArgTableRow>
<ArgTableRow arg="satellites" typ="num">Number of satellites seen by the device.</ArgTableRow>
<ArgTableRow arg="fix-quality" typ="num">Quality of the signal.</ArgTableRow>
<ArgTableRow arg="horizontal-dilution" typ="num">Horizontal dilution of precision (HDOP).</ArgTableRow>
<ArgTableRow arg="data-age" typ="alt { never: enum (never) { never:0 }
, time: time
 }">The time that has passed since the device received the last NMEA message.</ArgTableRow>
</ArgTable>
