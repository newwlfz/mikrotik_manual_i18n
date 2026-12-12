---
sidebar_key: "cli-reference/routing/filter/test-as-path-regexp"
sidebar_position: 10
title: "test-as-path-regexp"
source: https://manual.mikrotik.com/docs/cli-reference/routing/filter/test-as-path-regexp
captured_at: '2026-12-12T06:29:57.689Z'
---

-----------

## routing/filter/test-as-path-regexp 
**Type:** Command

Tests an AS path regexp against an AS path, with the same matching as the `bgp-as-path` matcher of routing filters. See [Route Selection and Filtering](../../../../user-guides/routing-and-networking-protocols/route-selection-and-filtering/).

<ArgTable c1="Argument" c2="Type" c3="Description">
<ArgTableRow arg="regexp" typ="string">The regexp to test, for example `^65002`. Number lists are used as `[[:list:]]`. In a quoted string, write `$` as `\$`.</ArgTableRow>
<ArgTableRow arg="as-path" typ="object { as: num
 }">AS numbers of the path, separated by commas, for example `as-path=1234,5678`.</ArgTableRow>
</ArgTable>

<ArgTable c1="Read-only Argument" c2="Type" c3="Description">
<ArgTableRow arg="result" typ="string">`match` or `no match`.</ArgTableRow>
</ArgTable>
