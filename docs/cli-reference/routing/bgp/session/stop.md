---
sidebar_key: "cli-reference/routing/bgp/session/stop"
sidebar_position: 5
title: "stop"
source: https://manual.mikrotik.com/docs/cli-reference/routing/bgp/session/stop
captured_at: '2026-12-12T06:29:57.689Z'
---

-----------

## routing/bgp/session/stop 
**Conditions:** !smips
**Type:** Command

Stop a BGP session and keep it down: the session gets the `stopped` flag, and the routes received on it are removed. Start it again with `/routing/bgp/session/clear <session> flag=stopped`.
