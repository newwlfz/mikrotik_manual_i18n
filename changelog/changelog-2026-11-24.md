---
title: "Documentation updates - November 24, 2026"
date: 2026-11-24T00:00:00.000Z
slug: /changelog-2026-11-24
source: https://manual.mikrotik.com/changelog/changelog-2026-11-24
captured_at: '2026-12-12T06:31:20.554Z'
tags:
  - label: "Documentation changelog"
    permalink: changelog
---

Summary of documentation changes made on November 24, 2026.

## Containers

-   **[Containers](/docs/containers/)**: Property tables moved to the CLI reference, with 77 of 83 `/container` rows described, plus `config`, `envs`, `mounts`, `save` and `log`. The container guide was tested on a CHR with a 2 GB data disk: device-mode enabled by a VM power cycle, the Pi-hole example as printed, nginx with a health check, `memory-max` below 1 MB refused, and `save` with and without commit. The default registry is `docker.io`, not `lscr.io`, and the property is `envlists`, not `envlist`. Isolated networks need forward drop rules between their subnets, because a container on one bridge reaches a container on another through the router. `set` on a running container restarts it. The save and re-import example now carries a complete program, a defined env list and the captured output, the Docker build command passes `-f src/Dockerfile src` because the repository root holds no Dockerfile, and the page asks for a recent Podman, because an older one cannot build the Pi-hole Dockerfile.
-   **[Container apps](/docs/containers/apps/)**: Tested on a CHR: a catalog app and a custom iperf3 app, including the status values, the UI URL, restart, update, disable, the cleanup prompt and remove all. A single-service app's container is named `app-<app>`. Enabling the first app adds a 1 GiB `<disk>/swap` file, apps on the LAN network take their address from the LAN DHCP server, and `use-https=yes` without an app certificate leaves the app waiting for the reverse proxy.
-   **Container user guides**: The HAProxy, FreeRADIUS, Home Assistant, Matrix Synapse, ThingsBoard and RKE2 guides were each rerun. HAProxy has a working Certbot renewal: the options live in `cli.ini` and the deploy hook updates the running proxy through its runtime API. FreeRADIUS moves to its own subnet and gains troubleshooting for an unknown client and a wrong secret. RKE2 passes `cmd` as a comma list, because RouterOS splits the list at embedded double quotes. ThingsBoard uses PEM files and environment variables, because RouterOS's PKCS#12 export no longer works as a Java keystore.

## Storage

-   **[Storage](/docs/storage/)**: Package contents corrected. Btrfs, XFS, RAID, encrypted disks, NFS, iSCSI, NVMe over TCP and `/file/sync` need the rose-storage package, while the SMB client and SSHFS are part of the base system.
-   **[RAID](/docs/storage/raid/), [Hot spare](/docs/storage/raid/hot-spare/)**: Tested with six virtual disks. A replacement disk does not join a degraded array by itself, so a new section "Replace a failed disk" marks the failed member, sets `raid-master=none` and adds the new disk with the same `raid-role`, which starts the rebuild. The pages now describe the state during the rebuild instead of `raid-state`.
-   **[Btrfs](/docs/storage/btrfs/), [RAID](/docs/storage/btrfs/raid/), [Snapshots](/docs/storage/btrfs/snapshots/), [Maintenance](/docs/storage/btrfs/maintenance/)**: Tested with virtual disks. Snapshot transfer between RouterOS devices is rewritten to the method that works: send to a file, copy the file, receive from the file. `scrub-cancel` and `balance-cancel` need the file system argument. The `replace-device` procedure is kept and `add-device` with `remove-device` is added as a tested alternative.
-   **[Encrypted storage](/docs/storage/encrypted-storage/)**: Tested with an encrypted ext4 disk and an encrypted Btrfs on RAID 1. The router stores the key and opens the device at startup, so the encryption protects a removed disk, not a stolen router. `export` hides the key and `show-sensitive` shows it.
-   **[NVMe over TCP](/docs/storage/nvme-over-tcp/)**: The client takes `nvme-tcp-nqn` with the full NQN, not `nvme-tcp-name`, and the server port is `nvme-tcp-server-port`. A new section covers allowing only a named host with `nvme-tcp-server-allow-host-name` and `nvme-tcp-host-name`.
-   **[iSCSI](/docs/storage/iscsi/), [NFS](/docs/storage/nfs/), [SMB](/docs/storage/smb/), [rsync](/docs/storage/rsync/), [SSHFS](/docs/storage/sshfs/)**: Each page was tested with Linux and RouterOS clients. NFS exports one tree with a folder per shared disk and `nfs-share` mounts one of them. The SMB guest user is enabled by default and can read every share without a password, so the example disables it, and the share folder is not created automatically. `/file/sync` logs in over the WinBox protocol on TCP 8291 and needs no rsync daemon. SSHFS is part of the base system.

## Bridging & Switching

-   **[Bridge](/docs/bridging-and-switching/)**: `/interface/bridge/port` settings moved to the CLI reference, `trusted-ipsg` is documented, `parent` is described, and the priority field carries its real meaning. Static host VLAN entries no longer report the external flag, and the STP monitor output uses the real field names, with `port-id` as the port priority and unique ID.
-   **[Neighbour discovery](/docs/system-information-and-utilities/neighbor-discovery/)**: MNDP sends an IPv6 announcement next to the IPv4 one whenever IPv6 is enabled, even on an interface without an IPv6 address, so a bridge or bonding slave port still announces when only the master has one. The announcement leaves from the top master interface, preferring a link-local address, and the IPv6-Address option lists only the valid unicast addresses of that master.
-   **[SwOS](/docs/bridging-and-switching/swos/)**: The SwOS pages carry the SwitchOS name and tags.

## Wireless

-   **[CAPsMAN](/docs/wireless/wifi/capsman/)**: Improved the note about the configuration manager.

## Management Tools

-   **[Branding](/docs/management-tools/branding/), [FlashFig](/docs/management-tools/flashfig/), [MikroTik mobile app](/docs/management-tools/mikrotik-mobile-app/), [Quick Set](/docs/management-tools/quick-set/), [WinBox legacy](/docs/management-tools/winbox-legacy/)**: Rendering, alt text and wording pass on the pages that cannot be tested in a lab. FlashFig no longer has non-breaking hyphens in `flash-boot` values, which made copied values invalid. WinBox legacy gets alt text for 21 screenshots and links the v4 shortcuts to the WinBox page.

## Getting Started

-   **[CHR on AWS](/docs/getting-started/installation-and-upgrade/install/chr-installation/aws/)**: The Marketplace AMI does exist. A test launch logs in as `admin` with a key in `/user/ssh-keys`, the admin password has expired, and password login is refused, so key login is the only way in.

## Hardware

-   **[MTU in RouterOS](/docs/hardware/mtu-in-routeros/)**: Corrected the `max-L2MTU` of the hAP ac2 and explained the memory cost of a large MTU.
-   **Hardware quick guides**: Published the CRS310-8G+2S+IN, CRS312-4C+8XG-RM, CRS318-16P-2S+OUT, CRS326, CRS354, CRS504 and CRS510 guides and the CSS610-1Gi-7R-2S+OUT, CSS610-8G-2S+IN, CSS610-8P-2S+IN and CSS610-8P-2S+OUT guides, each with its PDF.

## Wired Connections

-   **[Wired interface compatibility](/docs/wired-connections/mikrotik-wired-interface-compatibility/)**: Named the S+RJ10 revision 3 improvements.

## CLI Reference

-   **[Switch QoS](/docs/cli-reference/interface/ethernet/switch/qos/profile/), [Switch rule](/docs/cli-reference/interface/ethernet/switch/rule/)**: `cpu-high-priority` requires a to-CPU action in a switch rule, and the QoS action arguments are described.
