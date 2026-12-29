import type {SidebarsConfig} from '@docusaurus/plugin-content-docs';

const sidebars: SidebarsConfig = {
  "docs": [
    {
      "type": "doc",
      "id": "introduction",
      "label": "Introduction",
      "key": "introduction"
    },
    {
      "type": "category",
      "label": "Getting Started",
      "link": {
        "type": "doc",
        "id": "getting-started"
      },
      "items": [
        {
          "type": "doc",
          "id": "getting-started/first-time-configuration",
          "label": "First Time Configuration",
          "key": "getting-started/first-time-configuration"
        },
        {
          "type": "doc",
          "id": "getting-started/manual-network-setup",
          "label": "Manual Network Setup",
          "key": "getting-started/manual-network-setup"
        },
        {
          "type": "doc",
          "id": "getting-started/securing-your-router",
          "label": "Securing your router",
          "key": "getting-started/securing-your-router"
        },
        {
          "type": "category",
          "label": "Networking Fundamentals",
          "link": {
            "type": "doc",
            "id": "getting-started/networking-fundamentals"
          },
          "items": [
            {
              "type": "doc",
              "id": "getting-started/networking-fundamentals/ipv6-addresses",
              "label": "IPv6 Addresses",
              "key": "getting-started/networking-fundamentals/ipv6-addresses"
            },
            {
              "type": "doc",
              "id": "getting-started/networking-fundamentals/ipv6-neighbor-discovery",
              "label": "IPv6 Neighbor Discovery",
              "key": "getting-started/networking-fundamentals/ipv6-neighbor-discovery"
            }
          ],
          "key": "getting-started/networking-fundamentals"
        },
        {
          "type": "category",
          "label": "Installation and Upgrade",
          "link": {
            "type": "doc",
            "id": "getting-started/installation-and-upgrade"
          },
          "items": [
            {
              "type": "category",
              "label": "Install",
              "items": [
                {
                  "type": "category",
                  "label": "CHR: Installation",
                  "link": {
                    "type": "doc",
                    "id": "getting-started/installation-and-upgrade/install/chr-installation"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "getting-started/installation-and-upgrade/install/chr-installation/aws",
                      "label": "CHR: AWS Installation",
                      "key": "getting-started/installation-and-upgrade/install/chr-installation/aws"
                    },
                    {
                      "type": "doc",
                      "id": "getting-started/installation-and-upgrade/install/chr-installation/esxi",
                      "label": "CHR: VMware ESXi Installation",
                      "key": "getting-started/installation-and-upgrade/install/chr-installation/esxi"
                    },
                    {
                      "type": "doc",
                      "id": "getting-started/installation-and-upgrade/install/chr-installation/hetzner",
                      "label": "CHR: Hetzner Cloud Installation",
                      "key": "getting-started/installation-and-upgrade/install/chr-installation/hetzner"
                    },
                    {
                      "type": "doc",
                      "id": "getting-started/installation-and-upgrade/install/chr-installation/hyperv",
                      "label": "CHR: Hyper-V Installation",
                      "key": "getting-started/installation-and-upgrade/install/chr-installation/hyperv"
                    },
                    {
                      "type": "doc",
                      "id": "getting-started/installation-and-upgrade/install/chr-installation/proxmox",
                      "label": "CHR: Proxmox VE Installation",
                      "key": "getting-started/installation-and-upgrade/install/chr-installation/proxmox"
                    },
                    {
                      "type": "doc",
                      "id": "getting-started/installation-and-upgrade/install/chr-installation/troubleshooting",
                      "label": "CHR: Troubleshooting",
                      "key": "getting-started/installation-and-upgrade/install/chr-installation/troubleshooting"
                    },
                    {
                      "type": "doc",
                      "id": "getting-started/installation-and-upgrade/install/chr-installation/virtualbox",
                      "label": "CHR: VirtualBox Installation",
                      "key": "getting-started/installation-and-upgrade/install/chr-installation/virtualbox"
                    },
                    {
                      "type": "doc",
                      "id": "getting-started/installation-and-upgrade/install/chr-installation/vultr",
                      "label": "CHR: Vultr Installation",
                      "key": "getting-started/installation-and-upgrade/install/chr-installation/vultr"
                    }
                  ],
                  "key": "getting-started/installation-and-upgrade/install/chr-installation"
                },
                {
                  "type": "doc",
                  "id": "getting-started/installation-and-upgrade/install/x86-installation",
                  "label": "x86 Installation",
                  "key": "getting-started/installation-and-upgrade/install/x86-installation"
                }
              ],
              "key": "getting-started/installation-and-upgrade/install"
            },
            {
              "type": "doc",
              "id": "getting-started/installation-and-upgrade/upgrade",
              "label": "Upgrade",
              "key": "getting-started/installation-and-upgrade/upgrade"
            },
            {
              "type": "category",
              "label": "Netinstall",
              "link": {
                "type": "doc",
                "id": "getting-started/installation-and-upgrade/netinstall"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "getting-started/installation-and-upgrade/netinstall/netinstall-windows",
                  "label": "Netinstall for Windows",
                  "key": "getting-started/installation-and-upgrade/netinstall/netinstall-windows"
                },
                {
                  "type": "doc",
                  "id": "getting-started/installation-and-upgrade/netinstall/netinstall-linux",
                  "label": "Netinstall for Linux",
                  "key": "getting-started/installation-and-upgrade/netinstall/netinstall-linux"
                },
                {
                  "type": "doc",
                  "id": "getting-started/installation-and-upgrade/netinstall/netinstall-package",
                  "label": "Netinstall package",
                  "key": "getting-started/installation-and-upgrade/netinstall/netinstall-package"
                }
              ],
              "key": "getting-started/installation-and-upgrade/netinstall"
            },
            {
              "type": "doc",
              "id": "getting-started/installation-and-upgrade/packages",
              "label": "Packages",
              "key": "getting-started/installation-and-upgrade/packages"
            },
            {
              "type": "doc",
              "id": "getting-started/installation-and-upgrade/routerboot",
              "label": "RouterBOOT",
              "key": "getting-started/installation-and-upgrade/routerboot"
            }
          ],
          "key": "getting-started/installation-and-upgrade"
        },
        {
          "type": "category",
          "label": "Configuration Management",
          "link": {
            "type": "doc",
            "id": "getting-started/configuration-management"
          },
          "items": [
            {
              "type": "doc",
              "id": "getting-started/configuration-management/backup",
              "label": "Backup",
              "key": "getting-started/configuration-management/backup"
            },
            {
              "type": "doc",
              "id": "getting-started/configuration-management/default-configuration-passwords",
              "label": "Default configuration passwords",
              "key": "getting-started/configuration-management/default-configuration-passwords"
            },
            {
              "type": "doc",
              "id": "getting-started/configuration-management/default-configurations",
              "label": "Default configurations",
              "key": "getting-started/configuration-management/default-configurations"
            },
            {
              "type": "doc",
              "id": "getting-started/configuration-management/list-of-menus-with-sensitive-parameters",
              "label": "List of menus with sensitive parameters",
              "key": "getting-started/configuration-management/list-of-menus-with-sensitive-parameters"
            },
            {
              "type": "doc",
              "id": "getting-started/configuration-management/routeros-configuration-reset",
              "label": "RouterOS configuration reset",
              "key": "getting-started/configuration-management/routeros-configuration-reset"
            }
          ],
          "key": "getting-started/configuration-management"
        },
        {
          "type": "category",
          "label": "RouterOS Licensing",
          "link": {
            "type": "doc",
            "id": "getting-started/routeros-licensing"
          },
          "items": [
            {
              "type": "category",
              "label": "Cloud Hosted Router, CHR",
              "link": {
                "type": "doc",
                "id": "getting-started/routeros-licensing/chr"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "getting-started/routeros-licensing/chr/chr-licensing",
                  "label": "CHR: Licensing",
                  "key": "getting-started/routeros-licensing/chr/chr-licensing"
                }
              ],
              "key": "getting-started/routeros-licensing/chr"
            },
            {
              "type": "doc",
              "id": "getting-started/routeros-licensing/mikrotik-hardware",
              "label": "MikroTik Hardware Licensing",
              "key": "getting-started/routeros-licensing/mikrotik-hardware"
            },
            {
              "type": "doc",
              "id": "getting-started/routeros-licensing/x86",
              "label": "x86 Licensing",
              "key": "getting-started/routeros-licensing/x86"
            }
          ],
          "key": "getting-started/routeros-licensing"
        },
        {
          "type": "category",
          "label": "Software Specifications",
          "link": {
            "type": "doc",
            "id": "getting-started/software-specifications"
          },
          "items": [
            {
              "type": "doc",
              "id": "getting-started/software-specifications/feature-support-based-on-architecture",
              "label": "Feature support based on architecture",
              "key": "getting-started/software-specifications/feature-support-based-on-architecture"
            }
          ],
          "key": "getting-started/software-specifications"
        },
        {
          "type": "doc",
          "id": "getting-started/upgrading-to-v7",
          "label": "Upgrading to v7",
          "key": "getting-started/upgrading-to-v7"
        },
        {
          "type": "doc",
          "id": "getting-started/supout-rif",
          "label": "Supout.rif",
          "key": "getting-started/supout-rif"
        }
      ],
      "key": "getting-started"
    },
    {
      "type": "category",
      "label": "Management Tools",
      "link": {
        "type": "doc",
        "id": "management-tools"
      },
      "items": [
        {
          "type": "doc",
          "id": "management-tools/webfig",
          "label": "WebFig",
          "key": "management-tools/webfig"
        },
        {
          "type": "doc",
          "id": "management-tools/winbox",
          "label": "WinBox",
          "key": "management-tools/winbox"
        },
        {
          "type": "doc",
          "id": "management-tools/winbox-legacy",
          "label": "WinBox v3 (Legacy)",
          "key": "management-tools/winbox-legacy"
        },
        {
          "type": "doc",
          "id": "management-tools/mikrotik-mobile-app",
          "label": "MikroTik mobile app",
          "key": "management-tools/mikrotik-mobile-app"
        },
        {
          "type": "doc",
          "id": "management-tools/console",
          "label": "Console",
          "key": "management-tools/console"
        },
        {
          "type": "doc",
          "id": "management-tools/serial-console",
          "label": "Serial Console",
          "key": "management-tools/serial-console"
        },
        {
          "type": "doc",
          "id": "management-tools/ssh",
          "label": "SSH",
          "key": "management-tools/ssh"
        },
        {
          "type": "doc",
          "id": "management-tools/quick-set",
          "label": "Quick Set",
          "key": "management-tools/quick-set"
        },
        {
          "type": "doc",
          "id": "management-tools/flashfig",
          "label": "FlashFig",
          "key": "management-tools/flashfig"
        },
        {
          "type": "doc",
          "id": "management-tools/romon",
          "label": "RoMON",
          "key": "management-tools/romon"
        },
        {
          "type": "doc",
          "id": "management-tools/mac-server",
          "label": "MAC server",
          "key": "management-tools/mac-server"
        },
        {
          "type": "doc",
          "id": "management-tools/tr-069",
          "label": "TR-069",
          "key": "management-tools/tr-069"
        },
        {
          "type": "doc",
          "id": "management-tools/dude",
          "label": "Dude",
          "key": "management-tools/dude"
        },
        {
          "type": "category",
          "label": "CMR",
          "link": {
            "type": "doc",
            "id": "management-tools/cmr"
          },
          "items": [
            {
              "type": "doc",
              "id": "management-tools/cmr/client",
              "label": "CMR-Client",
              "key": "management-tools/cmr/client"
            }
          ],
          "key": "management-tools/cmr"
        },
        {
          "type": "doc",
          "id": "management-tools/branding",
          "label": "Branding",
          "key": "management-tools/branding"
        }
      ],
      "key": "management-tools"
    },
    {
      "type": "category",
      "label": "System Information and Utilities",
      "link": {
        "type": "doc",
        "id": "system-information-and-utilities"
      },
      "items": [
        {
          "type": "doc",
          "id": "system-information-and-utilities/clock",
          "label": "Clock",
          "key": "system-information-and-utilities/clock"
        },
        {
          "type": "doc",
          "id": "system-information-and-utilities/device-mode",
          "label": "Device mode",
          "key": "system-information-and-utilities/device-mode"
        },
        {
          "type": "doc",
          "id": "system-information-and-utilities/e-mail",
          "label": "Email",
          "key": "system-information-and-utilities/e-mail"
        },
        {
          "type": "doc",
          "id": "system-information-and-utilities/fetch",
          "label": "Fetch",
          "key": "system-information-and-utilities/fetch"
        },
        {
          "type": "doc",
          "id": "system-information-and-utilities/files",
          "label": "Files",
          "key": "system-information-and-utilities/files"
        },
        {
          "type": "doc",
          "id": "system-information-and-utilities/identity",
          "label": "Identity",
          "key": "system-information-and-utilities/identity"
        },
        {
          "type": "doc",
          "id": "system-information-and-utilities/ip-packing",
          "label": "IP Packing",
          "key": "system-information-and-utilities/ip-packing"
        },
        {
          "type": "doc",
          "id": "system-information-and-utilities/neighbor-discovery",
          "label": "Neighbor Discovery",
          "key": "system-information-and-utilities/neighbor-discovery"
        },
        {
          "type": "doc",
          "id": "system-information-and-utilities/note",
          "label": "Note",
          "key": "system-information-and-utilities/note"
        },
        {
          "type": "doc",
          "id": "system-information-and-utilities/ntp",
          "label": "NTP",
          "key": "system-information-and-utilities/ntp"
        },
        {
          "type": "doc",
          "id": "system-information-and-utilities/partitions",
          "label": "Partitions",
          "key": "system-information-and-utilities/partitions"
        },
        {
          "type": "doc",
          "id": "system-information-and-utilities/precision-time-protocol",
          "label": "Precision Time Protocol",
          "key": "system-information-and-utilities/precision-time-protocol"
        },
        {
          "type": "doc",
          "id": "system-information-and-utilities/scheduler",
          "label": "Scheduler",
          "key": "system-information-and-utilities/scheduler"
        },
        {
          "type": "doc",
          "id": "system-information-and-utilities/services",
          "label": "Services",
          "key": "system-information-and-utilities/services"
        },
        {
          "type": "doc",
          "id": "system-information-and-utilities/tftp",
          "label": "TFTP",
          "key": "system-information-and-utilities/tftp"
        },
        {
          "type": "doc",
          "id": "system-information-and-utilities/ups",
          "label": "UPS",
          "key": "system-information-and-utilities/ups"
        },
        {
          "type": "doc",
          "id": "system-information-and-utilities/wake-on-lan",
          "label": "Wake on LAN",
          "key": "system-information-and-utilities/wake-on-lan"
        }
      ],
      "key": "system-information-and-utilities"
    },
    {
      "type": "category",
      "label": "Diagnostics and Monitoring",
      "link": {
        "type": "doc",
        "id": "diagnostics-monitoring-and-troubleshooting"
      },
      "items": [
        {
          "type": "doc",
          "id": "diagnostics-monitoring-and-troubleshooting/ping",
          "label": "Ping",
          "key": "diagnostics-monitoring-and-troubleshooting/ping"
        },
        {
          "type": "doc",
          "id": "diagnostics-monitoring-and-troubleshooting/traceroute",
          "label": "Traceroute",
          "key": "diagnostics-monitoring-and-troubleshooting/traceroute"
        },
        {
          "type": "doc",
          "id": "diagnostics-monitoring-and-troubleshooting/torch",
          "label": "Torch",
          "key": "diagnostics-monitoring-and-troubleshooting/torch"
        },
        {
          "type": "doc",
          "id": "diagnostics-monitoring-and-troubleshooting/packet-sniffer",
          "label": "Packet Sniffer",
          "key": "diagnostics-monitoring-and-troubleshooting/packet-sniffer"
        },
        {
          "type": "doc",
          "id": "diagnostics-monitoring-and-troubleshooting/bandwidth-test",
          "label": "Bandwidth test",
          "key": "diagnostics-monitoring-and-troubleshooting/bandwidth-test"
        },
        {
          "type": "doc",
          "id": "diagnostics-monitoring-and-troubleshooting/speed-test",
          "label": "Speed Test",
          "key": "diagnostics-monitoring-and-troubleshooting/speed-test"
        },
        {
          "type": "doc",
          "id": "diagnostics-monitoring-and-troubleshooting/flood-ping",
          "label": "Flood Ping",
          "key": "diagnostics-monitoring-and-troubleshooting/flood-ping"
        },
        {
          "type": "doc",
          "id": "diagnostics-monitoring-and-troubleshooting/interface-stats-and-monitor-traffic",
          "label": "Interface stats and monitor-traffic",
          "key": "diagnostics-monitoring-and-troubleshooting/interface-stats-and-monitor-traffic"
        },
        {
          "type": "doc",
          "id": "diagnostics-monitoring-and-troubleshooting/traffic-generator",
          "label": "Traffic Generator",
          "key": "diagnostics-monitoring-and-troubleshooting/traffic-generator"
        },
        {
          "type": "doc",
          "id": "diagnostics-monitoring-and-troubleshooting/netwatch",
          "label": "Netwatch",
          "key": "diagnostics-monitoring-and-troubleshooting/netwatch"
        },
        {
          "type": "doc",
          "id": "diagnostics-monitoring-and-troubleshooting/graphing",
          "label": "Graphing",
          "key": "diagnostics-monitoring-and-troubleshooting/graphing"
        },
        {
          "type": "doc",
          "id": "diagnostics-monitoring-and-troubleshooting/snmp",
          "label": "SNMP",
          "key": "diagnostics-monitoring-and-troubleshooting/snmp"
        },
        {
          "type": "doc",
          "id": "diagnostics-monitoring-and-troubleshooting/health",
          "label": "Health",
          "key": "diagnostics-monitoring-and-troubleshooting/health"
        },
        {
          "type": "doc",
          "id": "diagnostics-monitoring-and-troubleshooting/resource",
          "label": "Resource",
          "key": "diagnostics-monitoring-and-troubleshooting/resource"
        },
        {
          "type": "doc",
          "id": "diagnostics-monitoring-and-troubleshooting/profiler",
          "label": "Profiler",
          "key": "diagnostics-monitoring-and-troubleshooting/profiler"
        },
        {
          "type": "doc",
          "id": "diagnostics-monitoring-and-troubleshooting/ip-scan",
          "label": "IP Scan",
          "key": "diagnostics-monitoring-and-troubleshooting/ip-scan"
        },
        {
          "type": "doc",
          "id": "diagnostics-monitoring-and-troubleshooting/detect-internet",
          "label": "Detect Internet",
          "key": "diagnostics-monitoring-and-troubleshooting/detect-internet"
        },
        {
          "type": "doc",
          "id": "diagnostics-monitoring-and-troubleshooting/dynamic-dns",
          "label": "DNS update",
          "key": "diagnostics-monitoring-and-troubleshooting/dynamic-dns"
        },
        {
          "type": "doc",
          "id": "diagnostics-monitoring-and-troubleshooting/watchdog",
          "label": "Watchdog",
          "key": "diagnostics-monitoring-and-troubleshooting/watchdog"
        },
        {
          "type": "doc",
          "id": "diagnostics-monitoring-and-troubleshooting/downgrading-routeros",
          "label": "Downgrading RouterOS",
          "key": "diagnostics-monitoring-and-troubleshooting/downgrading-routeros"
        },
        {
          "type": "category",
          "label": "Logs",
          "link": {
            "type": "doc",
            "id": "diagnostics-monitoring-and-troubleshooting/log"
          },
          "items": [
            {
              "type": "doc",
              "id": "diagnostics-monitoring-and-troubleshooting/log/cef-with-elasticsearch",
              "label": "CEF with Elasticsearch",
              "key": "diagnostics-monitoring-and-troubleshooting/log/cef-with-elasticsearch"
            },
            {
              "type": "doc",
              "id": "diagnostics-monitoring-and-troubleshooting/log/syslog-with-elasticsearch",
              "label": "Syslog with Elasticsearch",
              "key": "diagnostics-monitoring-and-troubleshooting/log/syslog-with-elasticsearch"
            }
          ],
          "key": "diagnostics-monitoring-and-troubleshooting/log"
        },
        {
          "type": "category",
          "label": "Traffic Flow",
          "link": {
            "type": "doc",
            "id": "diagnostics-monitoring-and-troubleshooting/traffic-flow"
          },
          "items": [
            {
              "type": "doc",
              "id": "diagnostics-monitoring-and-troubleshooting/traffic-flow/netflow-analysis-with-elasticsearch",
              "label": "NetFlow analysis with Elasticsearch",
              "key": "diagnostics-monitoring-and-troubleshooting/traffic-flow/netflow-analysis-with-elasticsearch"
            }
          ],
          "key": "diagnostics-monitoring-and-troubleshooting/traffic-flow"
        },
        {
          "type": "doc",
          "id": "diagnostics-monitoring-and-troubleshooting/internet-slow-or-down",
          "label": "Internet is slow or down",
          "key": "diagnostics-monitoring-and-troubleshooting/internet-slow-or-down"
        }
      ],
      "key": "diagnostics-monitoring-and-troubleshooting"
    },
    {
      "type": "category",
      "label": "Hardware",
      "link": {
        "type": "doc",
        "id": "hardware"
      },
      "items": [
        {
          "type": "category",
          "label": "Disks",
          "link": {
            "type": "doc",
            "id": "hardware/disks"
          },
          "items": [
            {
              "type": "doc",
              "id": "hardware/disks/smart",
              "label": "S.M.A.R.T. info",
              "key": "hardware/disks/smart"
            }
          ],
          "key": "hardware/disks"
        },
        {
          "type": "doc",
          "id": "hardware/grounding",
          "label": "Grounding",
          "key": "hardware/grounding"
        },
        {
          "type": "doc",
          "id": "hardware/lcd-touchscreen",
          "label": "LCD Touchscreen",
          "key": "hardware/lcd-touchscreen"
        },
        {
          "type": "doc",
          "id": "hardware/leds",
          "label": "LEDs",
          "key": "hardware/leds"
        },
        {
          "type": "doc",
          "id": "hardware/mtu-in-routeros",
          "label": "MTU in RouterOS",
          "key": "hardware/mtu-in-routeros"
        },
        {
          "type": "doc",
          "id": "hardware/peripherals",
          "label": "Peripherals",
          "key": "hardware/peripherals"
        },
        {
          "type": "doc",
          "id": "hardware/poe-out",
          "label": "PoE",
          "key": "hardware/poe-out"
        },
        {
          "type": "doc",
          "id": "hardware/ports",
          "label": "Ports",
          "key": "hardware/ports"
        },
        {
          "type": "doc",
          "id": "hardware/product-naming",
          "label": "Product naming",
          "key": "hardware/product-naming"
        },
        {
          "type": "doc",
          "id": "hardware/routerboard",
          "label": "RouterBOARD",
          "key": "hardware/routerboard"
        },
        {
          "type": "doc",
          "id": "hardware/s-plus-rj10-general-guidance",
          "label": "S+RJ10 general guidance",
          "key": "hardware/s-plus-rj10-general-guidance"
        },
        {
          "type": "doc",
          "id": "hardware/try-before-rma",
          "label": "Try before RMA",
          "key": "hardware/try-before-rma"
        },
        {
          "type": "doc",
          "id": "hardware/usb-features",
          "label": "USB features",
          "key": "hardware/usb-features"
        }
      ],
      "key": "hardware"
    },
    {
      "type": "category",
      "label": "Wired Connections",
      "link": {
        "type": "doc",
        "id": "wired-connections"
      },
      "items": [
        {
          "type": "doc",
          "id": "wired-connections/ethernet",
          "label": "Ethernet",
          "key": "wired-connections/ethernet"
        },
        {
          "type": "doc",
          "id": "wired-connections/mikrotik-wired-interface-compatibility",
          "label": "MikroTik wired interface compatibility",
          "key": "wired-connections/mikrotik-wired-interface-compatibility"
        },
        {
          "type": "doc",
          "id": "wired-connections/pwr-line",
          "label": "PWR Line",
          "key": "wired-connections/pwr-line"
        }
      ],
      "key": "wired-connections"
    },
    {
      "type": "category",
      "label": "Wireless",
      "link": {
        "type": "doc",
        "id": "wireless"
      },
      "items": [
        {
          "type": "category",
          "label": "Wi-Fi 6 / 7 (802.11ax/be)",
          "link": {
            "type": "doc",
            "id": "wireless/wifi"
          },
          "items": [
            {
              "type": "category",
              "label": "WiFi CAPsMAN",
              "link": {
                "type": "doc",
                "id": "wireless/wifi/capsman"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "wireless/wifi/capsman/office-network",
                  "label": "Wi-Fi for an office with CAPsMAN",
                  "key": "wireless/wifi/capsman/office-network"
                }
              ],
              "key": "wireless/wifi/capsman"
            },
            {
              "type": "doc",
              "id": "wireless/wifi/configuring-easymesh",
              "label": "Configuring EasyMesh",
              "key": "wireless/wifi/configuring-easymesh"
            },
            {
              "type": "doc",
              "id": "wireless/wifi/configuring-enterprise-and-mac-authentication",
              "label": "Enterprise Wi-Fi and MAC authentication with User Manager",
              "key": "wireless/wifi/configuring-enterprise-and-mac-authentication"
            },
            {
              "type": "doc",
              "id": "wireless/wifi/configuring-meshpoint",
              "label": "Configuring MeshPoint",
              "key": "wireless/wifi/configuring-meshpoint"
            },
            {
              "type": "doc",
              "id": "wireless/wifi/configuring-outdoor-cpe-to-ap-links",
              "label": "Configuring outdoor CPE to AP links",
              "key": "wireless/wifi/configuring-outdoor-cpe-to-ap-links"
            },
            {
              "type": "doc",
              "id": "wireless/wifi/configuring-ppsk",
              "label": "Per-device passphrases and VLANs on one SSID",
              "key": "wireless/wifi/configuring-ppsk"
            },
            {
              "type": "doc",
              "id": "wireless/wifi/configuring-repeater",
              "label": "Configuring a wireless repeater",
              "key": "wireless/wifi/configuring-repeater"
            },
            {
              "type": "doc",
              "id": "wireless/wifi/configuring-standalone-access-point",
              "label": "Configuring standalone access point",
              "key": "wireless/wifi/configuring-standalone-access-point"
            },
            {
              "type": "doc",
              "id": "wireless/wifi/configuring-steering",
              "label": "Steering clients between access points",
              "key": "wireless/wifi/configuring-steering"
            },
            {
              "type": "doc",
              "id": "wireless/wifi/first-steps-hap-be3-media",
              "label": "First steps with the hAP be³ Media",
              "key": "wireless/wifi/first-steps-hap-be3-media"
            },
            {
              "type": "doc",
              "id": "wireless/wifi/interworking-for-wifi6",
              "label": "Interworking for WiFi6",
              "key": "wireless/wifi/interworking-for-wifi6"
            },
            {
              "type": "doc",
              "id": "wireless/wifi/multi-link-operation",
              "label": "Multi-Link Operation (MLO)",
              "key": "wireless/wifi/multi-link-operation"
            }
          ],
          "key": "wireless/wifi"
        },
        {
          "type": "doc",
          "id": "wireless/wifi-ac",
          "label": "Wi-Fi 5 (802.11ac)",
          "key": "wireless/wifi-ac"
        },
        {
          "type": "category",
          "label": "802.11 a/b/g/n",
          "link": {
            "type": "doc",
            "id": "wireless/abgn"
          },
          "items": [
            {
              "type": "category",
              "label": "CAPsMAN",
              "link": {
                "type": "doc",
                "id": "wireless/abgn/capsman"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "wireless/abgn/capsman/ap-controller-capsman",
                  "label": "How CAPsMAN works (wireless package)",
                  "key": "wireless/abgn/capsman/ap-controller-capsman"
                },
                {
                  "type": "doc",
                  "id": "wireless/abgn/capsman/capsman-with-vlans",
                  "label": "Wi-Fi for an office with CAPsMAN (wireless package)",
                  "key": "wireless/abgn/capsman/capsman-with-vlans"
                }
              ],
              "key": "wireless/abgn/capsman"
            },
            {
              "type": "doc",
              "id": "wireless/abgn/hwmpplus-mesh",
              "label": "HWMP+ mesh",
              "key": "wireless/abgn/hwmpplus-mesh"
            },
            {
              "type": "doc",
              "id": "wireless/abgn/interworking-profiles",
              "label": "Interworking profiles",
              "key": "wireless/abgn/interworking-profiles"
            },
            {
              "type": "doc",
              "id": "wireless/abgn/nv2",
              "label": "Nv2",
              "key": "wireless/abgn/nv2"
            },
            {
              "type": "doc",
              "id": "wireless/abgn/spectral-scan",
              "label": "Spectral scan",
              "key": "wireless/abgn/spectral-scan"
            },
            {
              "type": "doc",
              "id": "wireless/abgn/vlans-on-wireless",
              "label": "VLANs on wireless",
              "key": "wireless/abgn/vlans-on-wireless"
            },
            {
              "type": "doc",
              "id": "wireless/abgn/wireless-interface",
              "label": "wireless-interface",
              "key": "wireless/abgn/wireless-interface"
            },
            {
              "type": "doc",
              "id": "wireless/abgn/wireless-troubleshooting",
              "label": "Wireless troubleshooting",
              "key": "wireless/abgn/wireless-troubleshooting"
            }
          ],
          "key": "wireless/abgn"
        },
        {
          "type": "category",
          "label": "60 GHz (W60G)",
          "link": {
            "type": "doc",
            "id": "wireless/w60g"
          },
          "items": [
            {
              "type": "doc",
              "id": "wireless/w60g/distance-guide",
              "label": "Distance guide",
              "key": "wireless/w60g/distance-guide"
            },
            {
              "type": "doc",
              "id": "wireless/w60g/fail-over-ptmp-cli-example",
              "label": "Fail-over PtMP CLI example",
              "key": "wireless/w60g/fail-over-ptmp-cli-example"
            },
            {
              "type": "doc",
              "id": "wireless/w60g/fail-over-ptp-cli-example",
              "label": "Fail-over PtP CLI example",
              "key": "wireless/w60g/fail-over-ptp-cli-example"
            },
            {
              "type": "doc",
              "id": "wireless/w60g/ptp-cli-example",
              "label": "PtP CLI example",
              "key": "wireless/w60g/ptp-cli-example"
            }
          ],
          "key": "wireless/w60g"
        },
        {
          "type": "category",
          "label": "User Guides",
          "link": {
            "type": "doc",
            "id": "wireless/user-guides"
          },
          "items": [
            {
              "type": "doc",
              "id": "wireless/user-guides/enterprise-wireless-security-user",
              "label": "Enterprise wireless security with User Manager",
              "key": "wireless/user-guides/enterprise-wireless-security-user"
            },
            {
              "type": "doc",
              "id": "wireless/user-guides/wireless-station-modes",
              "label": "Wireless Station Modes",
              "key": "wireless/user-guides/wireless-station-modes"
            }
          ],
          "key": "wireless/user-guides"
        }
      ],
      "key": "wireless"
    },
    {
      "type": "category",
      "label": "Mobile Networking",
      "link": {
        "type": "doc",
        "id": "mobile-networking"
      },
      "items": [
        {
          "type": "doc",
          "id": "mobile-networking/lte-5g",
          "label": "LTE/5G",
          "key": "mobile-networking/lte-5g"
        },
        {
          "type": "category",
          "label": "GPS",
          "link": {
            "type": "doc",
            "id": "mobile-networking/gps"
          },
          "items": [
            {
              "type": "doc",
              "id": "mobile-networking/gps/gps-tracking-using-http-post",
              "label": "GPS-tracking using HTTP POST",
              "key": "mobile-networking/gps/gps-tracking-using-http-post"
            },
            {
              "type": "doc",
              "id": "mobile-networking/gps/gps-tracking-using-mqtt-and-thingsboard",
              "label": "GPS-tracking using MQTT and ThingsBoard",
              "key": "mobile-networking/gps/gps-tracking-using-mqtt-and-thingsboard"
            }
          ],
          "key": "mobile-networking/gps"
        },
        {
          "type": "doc",
          "id": "mobile-networking/mikrotik-connectivity",
          "label": "MikroTik Connectivity",
          "key": "mobile-networking/mikrotik-connectivity"
        },
        {
          "type": "doc",
          "id": "mobile-networking/sms",
          "label": "SMS",
          "key": "mobile-networking/sms"
        },
        {
          "type": "doc",
          "id": "mobile-networking/ppp",
          "label": "PPP",
          "key": "mobile-networking/ppp"
        },
        {
          "type": "category",
          "label": "User Guides",
          "items": [
            {
              "type": "category",
              "label": "BG77 modem AT commands",
              "link": {
                "type": "doc",
                "id": "mobile-networking/bg77-modem-at-commands"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "mobile-networking/bg77-modem-at-commands/wwan-and-gnss-priority-automatization",
                  "label": "WWAN and GNSS priority automatization",
                  "key": "mobile-networking/bg77-modem-at-commands/wwan-and-gnss-priority-automatization"
                }
              ],
              "key": "mobile-networking/bg77-modem-at-commands"
            },
            {
              "type": "doc",
              "id": "mobile-networking/dual-sim-application",
              "label": "Dual SIM Application",
              "key": "mobile-networking/dual-sim-application"
            }
          ],
          "key": "mobile-networking/user-guides"
        }
      ],
      "key": "mobile-networking"
    },
    {
      "type": "category",
      "label": "Bridging and Switching",
      "link": {
        "type": "doc",
        "id": "bridging-and-switching"
      },
      "items": [
        {
          "type": "doc",
          "id": "bridging-and-switching/marvell-prestera-switch-chip-features",
          "label": "Marvell Prestera switch chip features",
          "key": "bridging-and-switching/marvell-prestera-switch-chip-features"
        },
        {
          "type": "doc",
          "id": "bridging-and-switching/l3-hardware-offloading",
          "label": "L3 Hardware Offloading",
          "key": "bridging-and-switching/l3-hardware-offloading"
        },
        {
          "type": "doc",
          "id": "bridging-and-switching/quality-of-service",
          "label": "Quality of Service",
          "key": "bridging-and-switching/quality-of-service"
        },
        {
          "type": "doc",
          "id": "bridging-and-switching/macsec",
          "label": "MACsec",
          "key": "bridging-and-switching/macsec"
        },
        {
          "type": "doc",
          "id": "bridging-and-switching/macvlan",
          "label": "MACVLAN",
          "key": "bridging-and-switching/macvlan"
        },
        {
          "type": "doc",
          "id": "bridging-and-switching/vxlan",
          "label": "VXLAN",
          "key": "bridging-and-switching/vxlan"
        },
        {
          "type": "doc",
          "id": "bridging-and-switching/switch-chip-features",
          "label": "Other Switch Chip Features",
          "key": "bridging-and-switching/switch-chip-features"
        },
        {
          "type": "doc",
          "id": "bridging-and-switching/vlan",
          "label": "VLAN",
          "key": "bridging-and-switching/vlan"
        },
        {
          "type": "category",
          "label": "Introduction to SwitchOS (SwOS)",
          "link": {
            "type": "doc",
            "id": "bridging-and-switching/swos"
          },
          "items": [
            {
              "type": "doc",
              "id": "bridging-and-switching/swos/crs3",
              "label": "CRS3xx and CSS3xx Series Manual",
              "key": "bridging-and-switching/swos/crs3"
            },
            {
              "type": "doc",
              "id": "bridging-and-switching/swos/css106",
              "label": "CSS106 (RB260) series Manual",
              "key": "bridging-and-switching/swos/css106"
            },
            {
              "type": "doc",
              "id": "bridging-and-switching/swos/css610",
              "label": "CSS610 series Manual",
              "key": "bridging-and-switching/swos/css610"
            },
            {
              "type": "doc",
              "id": "bridging-and-switching/swos/gpen21",
              "label": "GPEN21 series Manual",
              "key": "bridging-and-switching/swos/gpen21"
            },
            {
              "type": "doc",
              "id": "bridging-and-switching/swos/troubleshooting",
              "label": "Cannot upgrade SwOS",
              "key": "bridging-and-switching/swos/troubleshooting"
            }
          ],
          "key": "bridging-and-switching/swos"
        },
        {
          "type": "category",
          "label": "User Guides",
          "link": {
            "type": "doc",
            "id": "bridging-and-switching/user-guides"
          },
          "items": [
            {
              "type": "doc",
              "id": "bridging-and-switching/user-guides/basic-vlan-switching",
              "label": "Basic VLAN switching",
              "key": "bridging-and-switching/user-guides/basic-vlan-switching"
            },
            {
              "type": "doc",
              "id": "bridging-and-switching/user-guides/bridge-igmp-mld-snooping",
              "label": "Bridge IGMP/MLD snooping",
              "key": "bridging-and-switching/user-guides/bridge-igmp-mld-snooping"
            },
            {
              "type": "doc",
              "id": "bridging-and-switching/user-guides/bridge-vlan-table",
              "label": "Bridge VLAN Table",
              "key": "bridging-and-switching/user-guides/bridge-vlan-table"
            },
            {
              "type": "doc",
              "id": "bridging-and-switching/user-guides/crs1xx-2xx-series-switches-examples",
              "label": "CRS1xx/2xx series switch examples",
              "key": "bridging-and-switching/user-guides/crs1xx-2xx-series-switches-examples"
            },
            {
              "type": "doc",
              "id": "bridging-and-switching/user-guides/layer2-misconfiguration",
              "label": "Layer2 misconfiguration",
              "key": "bridging-and-switching/user-guides/layer2-misconfiguration"
            },
            {
              "type": "doc",
              "id": "bridging-and-switching/user-guides/loop-protect",
              "label": "Loop Protect",
              "key": "bridging-and-switching/user-guides/loop-protect"
            },
            {
              "type": "category",
              "label": "NVIDIA DGX Spark clusters",
              "link": {
                "type": "doc",
                "id": "bridging-and-switching/user-guides/nvidia-dgx-spark"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "bridging-and-switching/user-guides/nvidia-dgx-spark/deepseek-v4-1-flash",
                  "label": "DeepSeek V4.1 Flash for a small team",
                  "key": "bridging-and-switching/user-guides/nvidia-dgx-spark/deepseek-v4-1-flash"
                },
                {
                  "type": "doc",
                  "id": "bridging-and-switching/user-guides/nvidia-dgx-spark/spark-ds41f",
                  "label": "Faster DeepSeek V4.1 Flash with spark-ds41f",
                  "key": "bridging-and-switching/user-guides/nvidia-dgx-spark/spark-ds41f"
                }
              ],
              "key": "bridging-and-switching/user-guides/nvidia-dgx-spark"
            },
            {
              "type": "doc",
              "id": "bridging-and-switching/user-guides/spanning-tree-protocol",
              "label": "Spanning Tree Protocol",
              "key": "bridging-and-switching/user-guides/spanning-tree-protocol"
            },
            {
              "type": "doc",
              "id": "bridging-and-switching/user-guides/wireless-vlan-trunk",
              "label": "Wireless VLAN Trunk",
              "key": "bridging-and-switching/user-guides/wireless-vlan-trunk"
            },
            {
              "type": "doc",
              "id": "bridging-and-switching/user-guides/wmm-and-vlan-priority",
              "label": "WMM and VLAN priority",
              "key": "bridging-and-switching/user-guides/wmm-and-vlan-priority"
            }
          ],
          "key": "bridging-and-switching/user-guides"
        }
      ],
      "key": "bridging-and-switching"
    },
    {
      "type": "category",
      "label": "Network Services",
      "link": {
        "type": "doc",
        "id": "network-management"
      },
      "items": [
        {
          "type": "category",
          "label": "Cloud",
          "link": {
            "type": "doc",
            "id": "network-management/cloud"
          },
          "items": [
            {
              "type": "doc",
              "id": "network-management/cloud/back-to-home",
              "label": "Back To Home",
              "key": "network-management/cloud/back-to-home"
            },
            {
              "type": "doc",
              "id": "network-management/cloud/cloud-backup",
              "label": "Cloud backup",
              "key": "network-management/cloud/cloud-backup"
            },
            {
              "type": "doc",
              "id": "network-management/cloud/communication-mikrotik-cloud-servers",
              "label": "Communication with MikroTik Cloud Services",
              "key": "network-management/cloud/communication-mikrotik-cloud-servers"
            },
            {
              "type": "doc",
              "id": "network-management/cloud/file-share",
              "label": "File Share",
              "key": "network-management/cloud/file-share"
            }
          ],
          "key": "network-management/cloud"
        },
        {
          "type": "category",
          "label": "DHCP",
          "link": {
            "type": "doc",
            "id": "network-management/dhcp"
          },
          "items": [
            {
              "type": "doc",
              "id": "network-management/dhcp/client",
              "label": "DHCP Client",
              "key": "network-management/dhcp/client"
            },
            {
              "type": "doc",
              "id": "network-management/dhcp/server",
              "label": "DHCP Server",
              "key": "network-management/dhcp/server"
            },
            {
              "type": "doc",
              "id": "network-management/dhcp/relay",
              "label": "DHCP Relay",
              "key": "network-management/dhcp/relay"
            },
            {
              "type": "doc",
              "id": "network-management/dhcp/dhcpv6-client",
              "label": "DHCPv6 Client",
              "key": "network-management/dhcp/dhcpv6-client"
            },
            {
              "type": "doc",
              "id": "network-management/dhcp/dhcpv6-server",
              "label": "DHCPv6 Server",
              "key": "network-management/dhcp/dhcpv6-server"
            }
          ],
          "key": "network-management/dhcp"
        },
        {
          "type": "doc",
          "id": "network-management/dns",
          "label": "DNS",
          "key": "network-management/dns"
        },
        {
          "type": "doc",
          "id": "network-management/openflow",
          "label": "OpenFlow",
          "key": "network-management/openflow"
        },
        {
          "type": "category",
          "label": "Proxy",
          "link": {
            "type": "doc",
            "id": "network-management/proxy"
          },
          "items": [
            {
              "type": "doc",
              "id": "network-management/proxy/web-proxy",
              "label": "Web Proxy",
              "key": "network-management/proxy/web-proxy"
            },
            {
              "type": "doc",
              "id": "network-management/proxy/reverse-proxy",
              "label": "Reverse Proxy",
              "key": "network-management/proxy/reverse-proxy"
            }
          ],
          "key": "network-management/proxy"
        },
        {
          "type": "category",
          "label": "SOCKS",
          "link": {
            "type": "doc",
            "id": "network-management/socks"
          },
          "items": [
            {
              "type": "doc",
              "id": "network-management/socks/socksify",
              "label": "Socksify",
              "key": "network-management/socks/socksify"
            }
          ],
          "key": "network-management/socks"
        }
      ],
      "key": "network-management"
    },
    {
      "type": "category",
      "label": "Routing and Networking Protocols",
      "link": {
        "type": "doc",
        "id": "user-guides/routing-and-networking-protocols"
      },
      "items": [
        {
          "type": "doc",
          "id": "user-guides/routing-and-networking-protocols/routing-decision",
          "label": "Routing Decision",
          "key": "user-guides/routing-and-networking-protocols/routing-decision"
        },
        {
          "type": "doc",
          "id": "user-guides/routing-and-networking-protocols/moving-from-rosv6-to-rosv7",
          "label": "Moving from ROSv6 to ROSv7",
          "key": "user-guides/routing-and-networking-protocols/moving-from-rosv6-to-rosv7"
        },
        {
          "type": "doc",
          "id": "user-guides/routing-and-networking-protocols/routing-protocol-multi-core-support",
          "label": "Routing Protocol Multi-core Support",
          "key": "user-guides/routing-and-networking-protocols/routing-protocol-multi-core-support"
        },
        {
          "type": "doc",
          "id": "user-guides/routing-and-networking-protocols/policy-routing",
          "label": "Policy Routing",
          "key": "user-guides/routing-and-networking-protocols/policy-routing"
        },
        {
          "type": "doc",
          "id": "user-guides/routing-and-networking-protocols/vrf",
          "label": "VRF",
          "key": "user-guides/routing-and-networking-protocols/vrf"
        },
        {
          "type": "category",
          "label": "Unicast",
          "link": {
            "type": "doc",
            "id": "user-guides/routing-and-networking-protocols/unicast"
          },
          "items": [
            {
              "type": "doc",
              "id": "user-guides/routing-and-networking-protocols/unicast/bfd",
              "label": "BFD",
              "key": "user-guides/routing-and-networking-protocols/unicast/bfd"
            },
            {
              "type": "category",
              "label": "BGP",
              "link": {
                "type": "doc",
                "id": "user-guides/routing-and-networking-protocols/unicast/bgp"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "user-guides/routing-and-networking-protocols/unicast/bgp/understanding-bgp",
                  "label": "Understanding BGP",
                  "key": "user-guides/routing-and-networking-protocols/unicast/bgp/understanding-bgp"
                },
                {
                  "type": "doc",
                  "id": "user-guides/routing-and-networking-protocols/unicast/bgp/peering-sessions",
                  "label": "Peering sessions",
                  "key": "user-guides/routing-and-networking-protocols/unicast/bgp/peering-sessions"
                },
                {
                  "type": "doc",
                  "id": "user-guides/routing-and-networking-protocols/unicast/bgp/nexthop-selection",
                  "label": "Nexthop selection",
                  "key": "user-guides/routing-and-networking-protocols/unicast/bgp/nexthop-selection"
                },
                {
                  "type": "doc",
                  "id": "user-guides/routing-and-networking-protocols/unicast/bgp/route-leak-prevention",
                  "label": "Route leak prevention",
                  "key": "user-guides/routing-and-networking-protocols/unicast/bgp/route-leak-prevention"
                },
                {
                  "type": "doc",
                  "id": "user-guides/routing-and-networking-protocols/unicast/bgp/faq",
                  "label": "FAQ",
                  "key": "user-guides/routing-and-networking-protocols/unicast/bgp/faq"
                },
                {
                  "type": "doc",
                  "id": "user-guides/routing-and-networking-protocols/unicast/bgp/two-providers",
                  "label": "Connect to two providers with BGP",
                  "key": "user-guides/routing-and-networking-protocols/unicast/bgp/two-providers"
                }
              ],
              "key": "user-guides/routing-and-networking-protocols/unicast/bgp"
            },
            {
              "type": "doc",
              "id": "user-guides/routing-and-networking-protocols/unicast/evpn",
              "label": "EVPN",
              "key": "user-guides/routing-and-networking-protocols/unicast/evpn"
            },
            {
              "type": "doc",
              "id": "user-guides/routing-and-networking-protocols/unicast/is-is",
              "label": "IS-IS",
              "key": "user-guides/routing-and-networking-protocols/unicast/is-is"
            },
            {
              "type": "category",
              "label": "OSPF",
              "link": {
                "type": "doc",
                "id": "user-guides/routing-and-networking-protocols/unicast/ospf"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "user-guides/routing-and-networking-protocols/unicast/ospf/understanding-ospf",
                  "label": "Understanding OSPF",
                  "key": "user-guides/routing-and-networking-protocols/unicast/ospf/understanding-ospf"
                },
                {
                  "type": "doc",
                  "id": "user-guides/routing-and-networking-protocols/unicast/ospf/neighbour-relationship",
                  "label": "Neighbor Relationship",
                  "key": "user-guides/routing-and-networking-protocols/unicast/ospf/neighbour-relationship"
                },
                {
                  "type": "doc",
                  "id": "user-guides/routing-and-networking-protocols/unicast/ospf/routing-calculation",
                  "label": "Routing Table Calculation",
                  "key": "user-guides/routing-and-networking-protocols/unicast/ospf/routing-calculation"
                },
                {
                  "type": "doc",
                  "id": "user-guides/routing-and-networking-protocols/unicast/ospf/areas-and-virtual-links",
                  "label": "Areas and Virtual Links",
                  "key": "user-guides/routing-and-networking-protocols/unicast/ospf/areas-and-virtual-links"
                },
                {
                  "type": "doc",
                  "id": "user-guides/routing-and-networking-protocols/unicast/ospf/faq",
                  "label": "Troubleshooting",
                  "key": "user-guides/routing-and-networking-protocols/unicast/ospf/faq"
                }
              ],
              "key": "user-guides/routing-and-networking-protocols/unicast/ospf"
            },
            {
              "type": "doc",
              "id": "user-guides/routing-and-networking-protocols/unicast/rip",
              "label": "RIP",
              "key": "user-guides/routing-and-networking-protocols/unicast/rip"
            },
            {
              "type": "doc",
              "id": "user-guides/routing-and-networking-protocols/unicast/rpki",
              "label": "RPKI",
              "key": "user-guides/routing-and-networking-protocols/unicast/rpki"
            }
          ],
          "key": "user-guides/routing-and-networking-protocols/unicast"
        },
        {
          "type": "category",
          "label": "MPLS",
          "link": {
            "type": "doc",
            "id": "user-guides/routing-and-networking-protocols/mpls"
          },
          "items": [
            {
              "type": "doc",
              "id": "user-guides/routing-and-networking-protocols/mpls/exp-bit-and-mpls-queuing",
              "label": "EXP bit and MPLS queuing",
              "key": "user-guides/routing-and-networking-protocols/mpls/exp-bit-and-mpls-queuing"
            },
            {
              "type": "doc",
              "id": "user-guides/routing-and-networking-protocols/mpls/ldp",
              "label": "LDP",
              "key": "user-guides/routing-and-networking-protocols/mpls/ldp"
            },
            {
              "type": "doc",
              "id": "user-guides/routing-and-networking-protocols/mpls/traffic-eng",
              "label": "Traffic engineering",
              "key": "user-guides/routing-and-networking-protocols/mpls/traffic-eng"
            },
            {
              "type": "category",
              "label": "VPLS",
              "link": {
                "type": "doc",
                "id": "user-guides/routing-and-networking-protocols/mpls/vpls"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "user-guides/routing-and-networking-protocols/mpls/vpls/control-word",
                  "label": "Control word",
                  "key": "user-guides/routing-and-networking-protocols/mpls/vpls/control-word"
                }
              ],
              "key": "user-guides/routing-and-networking-protocols/mpls/vpls"
            }
          ],
          "key": "user-guides/routing-and-networking-protocols/mpls"
        },
        {
          "type": "category",
          "label": "Multicast",
          "link": {
            "type": "doc",
            "id": "user-guides/routing-and-networking-protocols/multicast"
          },
          "items": [
            {
              "type": "doc",
              "id": "user-guides/routing-and-networking-protocols/multicast/group-management-protocol",
              "label": "Group Management Protocol",
              "key": "user-guides/routing-and-networking-protocols/multicast/group-management-protocol"
            },
            {
              "type": "doc",
              "id": "user-guides/routing-and-networking-protocols/multicast/igmp-proxy",
              "label": "IGMP Proxy",
              "key": "user-guides/routing-and-networking-protocols/multicast/igmp-proxy"
            },
            {
              "type": "doc",
              "id": "user-guides/routing-and-networking-protocols/multicast/pim-sm",
              "label": "PIM-SM",
              "key": "user-guides/routing-and-networking-protocols/multicast/pim-sm"
            }
          ],
          "key": "user-guides/routing-and-networking-protocols/multicast"
        },
        {
          "type": "doc",
          "id": "user-guides/routing-and-networking-protocols/route-distinguisher-and-route-target",
          "label": "Route Distinguisher and Route Target",
          "key": "user-guides/routing-and-networking-protocols/route-distinguisher-and-route-target"
        },
        {
          "type": "doc",
          "id": "user-guides/routing-and-networking-protocols/route-selection-and-filtering",
          "label": "Route Selection and Filtering",
          "key": "user-guides/routing-and-networking-protocols/route-selection-and-filtering"
        }
      ],
      "key": "user-guides/routing-and-networking-protocols"
    },
    {
      "type": "category",
      "label": "Firewall and Quality of Service",
      "link": {
        "type": "doc",
        "id": "firewall-and-quality-of-service"
      },
      "items": [
        {
          "type": "category",
          "label": "Firewall",
          "link": {
            "type": "doc",
            "id": "firewall-and-quality-of-service/firewall"
          },
          "items": [
            {
              "type": "doc",
              "id": "firewall-and-quality-of-service/firewall/address-lists",
              "label": "Address lists",
              "key": "firewall-and-quality-of-service/firewall/address-lists"
            },
            {
              "type": "doc",
              "id": "firewall-and-quality-of-service/firewall/common-firewall-matchers-and-actions",
              "label": "Common Firewall Matchers and Actions",
              "key": "firewall-and-quality-of-service/firewall/common-firewall-matchers-and-actions"
            },
            {
              "type": "doc",
              "id": "firewall-and-quality-of-service/firewall/filter",
              "label": "Filter",
              "key": "firewall-and-quality-of-service/firewall/filter"
            },
            {
              "type": "doc",
              "id": "firewall-and-quality-of-service/firewall/layer7",
              "label": "Layer7",
              "key": "firewall-and-quality-of-service/firewall/layer7"
            },
            {
              "type": "doc",
              "id": "firewall-and-quality-of-service/firewall/mangle",
              "label": "Mangle",
              "key": "firewall-and-quality-of-service/firewall/mangle"
            },
            {
              "type": "doc",
              "id": "firewall-and-quality-of-service/firewall/nat",
              "label": "NAT",
              "key": "firewall-and-quality-of-service/firewall/nat"
            },
            {
              "type": "doc",
              "id": "firewall-and-quality-of-service/firewall/raw",
              "label": "RAW",
              "key": "firewall-and-quality-of-service/firewall/raw"
            }
          ],
          "key": "firewall-and-quality-of-service/firewall"
        },
        {
          "type": "doc",
          "id": "firewall-and-quality-of-service/packet-flow-in-routeros",
          "label": "Packet Flow in RouterOS",
          "key": "firewall-and-quality-of-service/packet-flow-in-routeros"
        },
        {
          "type": "doc",
          "id": "firewall-and-quality-of-service/connection-tracking",
          "label": "Connection tracking",
          "key": "firewall-and-quality-of-service/connection-tracking"
        },
        {
          "type": "category",
          "label": "Queues",
          "link": {
            "type": "doc",
            "id": "firewall-and-quality-of-service/queues"
          },
          "items": [
            {
              "type": "doc",
              "id": "firewall-and-quality-of-service/queues/simple-queue",
              "label": "Simple queue",
              "key": "firewall-and-quality-of-service/queues/simple-queue"
            },
            {
              "type": "doc",
              "id": "firewall-and-quality-of-service/queues/queue-tree",
              "label": "Queue tree",
              "key": "firewall-and-quality-of-service/queues/queue-tree"
            },
            {
              "type": "doc",
              "id": "firewall-and-quality-of-service/queues/htb-hierarchical-token-bucket",
              "label": "HTB (Hierarchical Token Bucket)",
              "key": "firewall-and-quality-of-service/queues/htb-hierarchical-token-bucket"
            },
            {
              "type": "doc",
              "id": "firewall-and-quality-of-service/queues/pcq-example",
              "label": "PCQ example",
              "key": "firewall-and-quality-of-service/queues/pcq-example"
            },
            {
              "type": "doc",
              "id": "firewall-and-quality-of-service/queues/queue-burst",
              "label": "Queue Burst",
              "key": "firewall-and-quality-of-service/queues/queue-burst"
            },
            {
              "type": "doc",
              "id": "firewall-and-quality-of-service/queues/queue-size",
              "label": "Queue size",
              "key": "firewall-and-quality-of-service/queues/queue-size"
            },
            {
              "type": "category",
              "label": "Queue types",
              "link": {
                "type": "doc",
                "id": "firewall-and-quality-of-service/queues/queue-types"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "firewall-and-quality-of-service/queues/queue-types/cake",
                  "label": "CAKE",
                  "key": "firewall-and-quality-of-service/queues/queue-types/cake"
                },
                {
                  "type": "doc",
                  "id": "firewall-and-quality-of-service/queues/queue-types/codel-fq-codel",
                  "label": "CoDel and FQ-CoDel",
                  "key": "firewall-and-quality-of-service/queues/queue-types/codel-fq-codel"
                },
                {
                  "type": "doc",
                  "id": "firewall-and-quality-of-service/queues/queue-types/pcq",
                  "label": "PCQ",
                  "key": "firewall-and-quality-of-service/queues/queue-types/pcq"
                },
                {
                  "type": "doc",
                  "id": "firewall-and-quality-of-service/queues/queue-types/pfifo-bfifo",
                  "label": "FIFO queue types",
                  "key": "firewall-and-quality-of-service/queues/queue-types/pfifo-bfifo"
                },
                {
                  "type": "doc",
                  "id": "firewall-and-quality-of-service/queues/queue-types/red",
                  "label": "RED",
                  "key": "firewall-and-quality-of-service/queues/queue-types/red"
                },
                {
                  "type": "doc",
                  "id": "firewall-and-quality-of-service/queues/queue-types/sfq",
                  "label": "SFQ",
                  "key": "firewall-and-quality-of-service/queues/queue-types/sfq"
                }
              ],
              "key": "firewall-and-quality-of-service/queues/queue-types"
            }
          ],
          "key": "firewall-and-quality-of-service/queues"
        },
        {
          "type": "doc",
          "id": "firewall-and-quality-of-service/kid-control",
          "label": "Kid Control",
          "key": "firewall-and-quality-of-service/kid-control"
        },
        {
          "type": "doc",
          "id": "firewall-and-quality-of-service/nat-pmp",
          "label": "NAT-PMP",
          "key": "firewall-and-quality-of-service/nat-pmp"
        },
        {
          "type": "doc",
          "id": "firewall-and-quality-of-service/upnp",
          "label": "UPnP",
          "key": "firewall-and-quality-of-service/upnp"
        },
        {
          "type": "category",
          "label": "User Guides",
          "link": {
            "type": "doc",
            "id": "firewall-and-quality-of-service/user-guides"
          },
          "items": [
            {
              "type": "doc",
              "id": "firewall-and-quality-of-service/user-guides/bruteforce-prevention",
              "label": "SSH brute-force protection",
              "key": "firewall-and-quality-of-service/user-guides/bruteforce-prevention"
            },
            {
              "type": "doc",
              "id": "firewall-and-quality-of-service/user-guides/building-advanced-firewall",
              "label": "Building Advanced Firewall",
              "key": "firewall-and-quality-of-service/user-guides/building-advanced-firewall"
            },
            {
              "type": "doc",
              "id": "firewall-and-quality-of-service/user-guides/connection-rate",
              "label": "Connection rate",
              "key": "firewall-and-quality-of-service/user-guides/connection-rate"
            },
            {
              "type": "doc",
              "id": "firewall-and-quality-of-service/user-guides/ddos-protection",
              "label": "DDoS protection",
              "key": "firewall-and-quality-of-service/user-guides/ddos-protection"
            },
            {
              "type": "doc",
              "id": "firewall-and-quality-of-service/user-guides/port-knocking",
              "label": "Port knocking",
              "key": "firewall-and-quality-of-service/user-guides/port-knocking"
            }
          ],
          "key": "firewall-and-quality-of-service/user-guides"
        }
      ],
      "key": "firewall-and-quality-of-service"
    },
    {
      "type": "category",
      "label": "Virtual Private Networks",
      "link": {
        "type": "doc",
        "id": "virtual-private-networks"
      },
      "items": [
        {
          "type": "doc",
          "id": "virtual-private-networks/6to4",
          "label": "6to4",
          "key": "virtual-private-networks/6to4"
        },
        {
          "type": "doc",
          "id": "virtual-private-networks/eoip",
          "label": "EoIP",
          "key": "virtual-private-networks/eoip"
        },
        {
          "type": "doc",
          "id": "virtual-private-networks/gre",
          "label": "GRE",
          "key": "virtual-private-networks/gre"
        },
        {
          "type": "doc",
          "id": "virtual-private-networks/ipip",
          "label": "IPIP",
          "key": "virtual-private-networks/ipip"
        },
        {
          "type": "category",
          "label": "IPsec",
          "link": {
            "type": "doc",
            "id": "virtual-private-networks/ipsec"
          },
          "items": [
            {
              "type": "doc",
              "id": "virtual-private-networks/ipsec/site-to-site",
              "label": "Site-to-site tunnel",
              "key": "virtual-private-networks/ipsec/site-to-site"
            },
            {
              "type": "doc",
              "id": "virtual-private-networks/ipsec/road-warrior-ikev2-certificates",
              "label": "Road warrior with certificates",
              "key": "virtual-private-networks/ipsec/road-warrior-ikev2-certificates"
            },
            {
              "type": "doc",
              "id": "virtual-private-networks/ipsec/road-warrior-ikev2-eap",
              "label": "Road warrior with EAP and User Manager",
              "key": "virtual-private-networks/ipsec/road-warrior-ikev2-eap"
            },
            {
              "type": "doc",
              "id": "virtual-private-networks/ipsec/route-based-ipsec-xfrm",
              "label": "Route-based IPsec with XFRM",
              "key": "virtual-private-networks/ipsec/route-based-ipsec-xfrm"
            },
            {
              "type": "doc",
              "id": "virtual-private-networks/ipsec/firewall-and-routing",
              "label": "Firewall and routing for IPsec",
              "key": "virtual-private-networks/ipsec/firewall-and-routing"
            },
            {
              "type": "doc",
              "id": "virtual-private-networks/ipsec/troubleshooting",
              "label": "Troubleshooting",
              "key": "virtual-private-networks/ipsec/troubleshooting"
            },
            {
              "type": "doc",
              "id": "virtual-private-networks/ipsec/ikev2-eap-between-nordvpn-and-routeros",
              "label": "IKEv2 EAP between NordVPN and RouterOS",
              "key": "virtual-private-networks/ipsec/ikev2-eap-between-nordvpn-and-routeros"
            },
            {
              "type": "doc",
              "id": "virtual-private-networks/ipsec/qkd-integration-in-routeros-ipsec-ppk",
              "label": "QKD Integration in RouterOS IPsec (PPK)",
              "key": "virtual-private-networks/ipsec/qkd-integration-in-routeros-ipsec-ppk"
            }
          ],
          "key": "virtual-private-networks/ipsec"
        },
        {
          "type": "category",
          "label": "L2TP",
          "link": {
            "type": "doc",
            "id": "virtual-private-networks/l2tp"
          },
          "items": [
            {
              "type": "doc",
              "id": "virtual-private-networks/l2tp/lac-and-lns-setup-with-cisco-as-lac",
              "label": "LAC and LNS setup with Cisco as LAC",
              "key": "virtual-private-networks/l2tp/lac-and-lns-setup-with-cisco-as-lac"
            }
          ],
          "key": "virtual-private-networks/l2tp"
        },
        {
          "type": "doc",
          "id": "virtual-private-networks/openvpn",
          "label": "OpenVPN",
          "key": "virtual-private-networks/openvpn"
        },
        {
          "type": "category",
          "label": "PPPoE",
          "link": {
            "type": "doc",
            "id": "virtual-private-networks/pppoe"
          },
          "items": [
            {
              "type": "doc",
              "id": "virtual-private-networks/pppoe/ipv6-pd-over-ppp",
              "label": "IPv6 PD over PPP",
              "key": "virtual-private-networks/pppoe/ipv6-pd-over-ppp"
            },
            {
              "type": "doc",
              "id": "virtual-private-networks/pppoe/mlppp-over-single-and-multiple-links",
              "label": "MLPPP over single and multiple links",
              "key": "virtual-private-networks/pppoe/mlppp-over-single-and-multiple-links"
            }
          ],
          "key": "virtual-private-networks/pppoe"
        },
        {
          "type": "doc",
          "id": "virtual-private-networks/pptp",
          "label": "PPTP",
          "key": "virtual-private-networks/pptp"
        },
        {
          "type": "doc",
          "id": "virtual-private-networks/sstp",
          "label": "SSTP",
          "key": "virtual-private-networks/sstp"
        },
        {
          "type": "doc",
          "id": "virtual-private-networks/wireguard",
          "label": "WireGuard",
          "key": "virtual-private-networks/wireguard"
        },
        {
          "type": "doc",
          "id": "virtual-private-networks/zerotier-controller",
          "label": "Self-hosted ZeroTier controller on a hAP ax³",
          "key": "virtual-private-networks/zerotier-controller"
        },
        {
          "type": "doc",
          "id": "virtual-private-networks/zerotier",
          "label": "ZeroTier",
          "key": "virtual-private-networks/zerotier"
        }
      ],
      "key": "virtual-private-networks"
    },
    {
      "type": "category",
      "label": "AAA and User Management",
      "link": {
        "type": "doc",
        "id": "authentication-authorization-accounting"
      },
      "items": [
        {
          "type": "doc",
          "id": "authentication-authorization-accounting/certificates",
          "label": "Certificates",
          "key": "authentication-authorization-accounting/certificates"
        },
        {
          "type": "doc",
          "id": "authentication-authorization-accounting/dot1x",
          "label": "Dot1X",
          "key": "authentication-authorization-accounting/dot1x"
        },
        {
          "type": "category",
          "label": "HotSpot - Captive portal",
          "link": {
            "type": "doc",
            "id": "authentication-authorization-accounting/hotspot-captive-portal"
          },
          "items": [
            {
              "type": "doc",
              "id": "authentication-authorization-accounting/hotspot-captive-portal/hotspot-customisation",
              "label": "Hotspot customisation",
              "key": "authentication-authorization-accounting/hotspot-captive-portal/hotspot-customisation"
            }
          ],
          "key": "authentication-authorization-accounting/hotspot-captive-portal"
        },
        {
          "type": "doc",
          "id": "authentication-authorization-accounting/ppp-aaa",
          "label": "PPP AAA",
          "key": "authentication-authorization-accounting/ppp-aaa"
        },
        {
          "type": "doc",
          "id": "authentication-authorization-accounting/radius",
          "label": "RADIUS",
          "key": "authentication-authorization-accounting/radius"
        },
        {
          "type": "doc",
          "id": "authentication-authorization-accounting/user-manager",
          "label": "User Manager",
          "key": "authentication-authorization-accounting/user-manager"
        },
        {
          "type": "doc",
          "id": "authentication-authorization-accounting/user",
          "label": "User",
          "key": "authentication-authorization-accounting/user"
        }
      ],
      "key": "authentication-authorization-accounting"
    },
    {
      "type": "category",
      "label": "High Availability Solutions",
      "link": {
        "type": "doc",
        "id": "high-availability-solutions"
      },
      "items": [
        {
          "type": "doc",
          "id": "high-availability-solutions/bonding",
          "label": "Bonding",
          "key": "high-availability-solutions/bonding"
        },
        {
          "type": "category",
          "label": "Load Balancing",
          "link": {
            "type": "doc",
            "id": "high-availability-solutions/load-balancing"
          },
          "items": [
            {
              "type": "doc",
              "id": "high-availability-solutions/load-balancing/failover-wan-backup",
              "label": "Failover (WAN Backup)",
              "key": "high-availability-solutions/load-balancing/failover-wan-backup"
            },
            {
              "type": "doc",
              "id": "high-availability-solutions/load-balancing/per-connection-classifier",
              "label": "Per connection classifier",
              "key": "high-availability-solutions/load-balancing/per-connection-classifier"
            }
          ],
          "key": "high-availability-solutions/load-balancing"
        },
        {
          "type": "doc",
          "id": "high-availability-solutions/multi-chassis-link-aggregation-group",
          "label": "Multi-chassis Link Aggregation Group",
          "key": "high-availability-solutions/multi-chassis-link-aggregation-group"
        },
        {
          "type": "category",
          "label": "User Guides",
          "items": [
            {
              "type": "doc",
              "id": "high-availability-solutions/user-guides/bonding-examples",
              "label": "Bonding Examples",
              "key": "high-availability-solutions/user-guides/bonding-examples"
            },
            {
              "type": "doc",
              "id": "high-availability-solutions/user-guides/vrrp-configuration-examples",
              "label": "VRRP Configuration Examples",
              "key": "high-availability-solutions/user-guides/vrrp-configuration-examples"
            }
          ],
          "key": "high-availability-solutions/user-guides"
        },
        {
          "type": "doc",
          "id": "high-availability-solutions/vrrp",
          "label": "VRRP",
          "key": "high-availability-solutions/vrrp"
        }
      ],
      "key": "high-availability-solutions"
    },
    {
      "type": "category",
      "label": "Internet of Things",
      "link": {
        "type": "doc",
        "id": "internet-of-things"
      },
      "items": [
        {
          "type": "category",
          "label": "Bluetooth",
          "link": {
            "type": "doc",
            "id": "internet-of-things/bluetooth"
          },
          "items": [
            {
              "type": "category",
              "label": "MikroTik Beacon Manager",
              "link": {
                "type": "doc",
                "id": "internet-of-things/bluetooth/mikrotik-beacon-manager"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "internet-of-things/bluetooth/mikrotik-beacon-manager/mikrotik-beacon-manager-android-devices",
                  "label": "MikroTik Beacon Manager for Android devices",
                  "key": "internet-of-things/bluetooth/mikrotik-beacon-manager/mikrotik-beacon-manager-android-devices"
                },
                {
                  "type": "doc",
                  "id": "internet-of-things/bluetooth/mikrotik-beacon-manager/mikrotik-beacon-manager-for-ios-devices",
                  "label": "MikroTik Beacon Manager for iOS devices",
                  "key": "internet-of-things/bluetooth/mikrotik-beacon-manager/mikrotik-beacon-manager-for-ios-devices"
                },
                {
                  "type": "doc",
                  "id": "internet-of-things/bluetooth/mikrotik-beacon-manager/mikrotik-bluetooth-tg-bt5-xx-tag",
                  "label": "MikroTik Bluetooth TG-BT5-XX tag changelog",
                  "key": "internet-of-things/bluetooth/mikrotik-beacon-manager/mikrotik-bluetooth-tg-bt5-xx-tag"
                },
                {
                  "type": "doc",
                  "id": "internet-of-things/bluetooth/mikrotik-beacon-manager/mikrotik-tag-advertisement-formats",
                  "label": "MikroTik Tag advertisement formats",
                  "key": "internet-of-things/bluetooth/mikrotik-beacon-manager/mikrotik-tag-advertisement-formats"
                }
              ],
              "key": "internet-of-things/bluetooth/mikrotik-beacon-manager"
            },
            {
              "type": "category",
              "label": "User Guides",
              "items": [
                {
                  "type": "doc",
                  "id": "internet-of-things/bluetooth/user-guides/bluetooth-tag-tracking-mqtt-thingsboard",
                  "label": "Bluetooth tag-tracking using MQTT and ThingsBoard",
                  "key": "internet-of-things/bluetooth/user-guides/bluetooth-tag-tracking-mqtt-thingsboard"
                },
                {
                  "type": "doc",
                  "id": "internet-of-things/bluetooth/user-guides/email-notification-mikrotik-ble-tag-s",
                  "label": "Email notification on the MikroTik BLE tag's accelerometer triggers",
                  "key": "internet-of-things/bluetooth/user-guides/email-notification-mikrotik-ble-tag-s"
                },
                {
                  "type": "doc",
                  "id": "internet-of-things/bluetooth/user-guides/https-post-and-azure-configuration",
                  "label": "HTTPS post and Azure configuration",
                  "key": "internet-of-things/bluetooth/user-guides/https-post-and-azure-configuration"
                },
                {
                  "type": "doc",
                  "id": "internet-of-things/bluetooth/user-guides/ifttt-app-notifications-ble-tag",
                  "label": "IFTTT app notifications on BLE tag appearance in KNOT's range",
                  "key": "internet-of-things/bluetooth/user-guides/ifttt-app-notifications-ble-tag"
                },
                {
                  "type": "doc",
                  "id": "internet-of-things/bluetooth/user-guides/mqtt-and-azure-configuration",
                  "label": "MQTT and Azure configuration",
                  "key": "internet-of-things/bluetooth/user-guides/mqtt-and-azure-configuration"
                },
                {
                  "type": "doc",
                  "id": "internet-of-things/bluetooth/user-guides/mqtt-https-and-aws-configuration",
                  "label": "MQTT/HTTPS and AWS configuration",
                  "key": "internet-of-things/bluetooth/user-guides/mqtt-https-and-aws-configuration"
                },
                {
                  "type": "doc",
                  "id": "internet-of-things/bluetooth/user-guides/sending-temperature-readings-from-tg",
                  "label": "Sending temperature readings from the TG-BT5-OUT tag to ThingsBoard",
                  "key": "internet-of-things/bluetooth/user-guides/sending-temperature-readings-from-tg"
                }
              ],
              "key": "internet-of-things/bluetooth/user-guides"
            }
          ],
          "key": "internet-of-things/bluetooth"
        },
        {
          "type": "category",
          "label": "GPIO",
          "link": {
            "type": "doc",
            "id": "internet-of-things/gpio"
          },
          "items": [
            {
              "type": "doc",
              "id": "internet-of-things/gpio/using-gpio-as-pulse-input-from-meter",
              "label": "Using the GPIO as pulse input from a meter device",
              "key": "internet-of-things/gpio/using-gpio-as-pulse-input-from-meter"
            }
          ],
          "key": "internet-of-things/gpio"
        },
        {
          "type": "category",
          "label": "Lora",
          "link": {
            "type": "doc",
            "id": "internet-of-things/lora"
          },
          "items": [
            {
              "type": "doc",
              "id": "internet-of-things/lora/general-properties",
              "label": "General Properties",
              "key": "internet-of-things/lora/general-properties"
            },
            {
              "type": "category",
              "label": "User Guides",
              "link": {
                "type": "doc",
                "id": "internet-of-things/lora/user-guides"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "internet-of-things/lora/user-guides/aws-lorawan-configuration",
                  "label": "AWS LoRaWAN configuration",
                  "key": "internet-of-things/lora/user-guides/aws-lorawan-configuration"
                },
                {
                  "type": "doc",
                  "id": "internet-of-things/lora/user-guides/chirpstack",
                  "label": "ChirpStack",
                  "key": "internet-of-things/lora/user-guides/chirpstack"
                },
                {
                  "type": "doc",
                  "id": "internet-of-things/lora/user-guides/step-by-step-installation",
                  "label": "Step by step installation",
                  "key": "internet-of-things/lora/user-guides/step-by-step-installation"
                },
                {
                  "type": "doc",
                  "id": "internet-of-things/lora/user-guides/the-things-stack",
                  "label": "The Things Stack",
                  "key": "internet-of-things/lora/user-guides/the-things-stack"
                }
              ],
              "key": "internet-of-things/lora/user-guides"
            }
          ],
          "key": "internet-of-things/lora"
        },
        {
          "type": "doc",
          "id": "internet-of-things/modbus",
          "label": "Modbus",
          "key": "internet-of-things/modbus"
        },
        {
          "type": "category",
          "label": "MQTT",
          "link": {
            "type": "doc",
            "id": "internet-of-things/mqtt"
          },
          "items": [
            {
              "type": "doc",
              "id": "internet-of-things/mqtt/kaa-iot-setup",
              "label": "Kaa IoT setup",
              "key": "internet-of-things/mqtt/kaa-iot-setup"
            },
            {
              "type": "doc",
              "id": "internet-of-things/mqtt/mqtt-and-thingsboard-configuration",
              "label": "MQTT and ThingsBoard configuration",
              "key": "internet-of-things/mqtt/mqtt-and-thingsboard-configuration"
            }
          ],
          "key": "internet-of-things/mqtt"
        },
        {
          "type": "doc",
          "id": "internet-of-things/wiliot",
          "label": "Wiliot",
          "key": "internet-of-things/wiliot"
        }
      ],
      "key": "internet-of-things"
    },
    {
      "type": "category",
      "label": "Storage",
      "link": {
        "type": "doc",
        "id": "storage"
      },
      "items": [
        {
          "type": "category",
          "label": "Btrfs",
          "link": {
            "type": "doc",
            "id": "storage/btrfs"
          },
          "items": [
            {
              "type": "doc",
              "id": "storage/btrfs/maintenance",
              "label": "Btrfs maintenance",
              "key": "storage/btrfs/maintenance"
            },
            {
              "type": "doc",
              "id": "storage/btrfs/raid",
              "label": "Btrfs RAID",
              "key": "storage/btrfs/raid"
            },
            {
              "type": "doc",
              "id": "storage/btrfs/snapshots",
              "label": "Btrfs subvolumes and snapshots",
              "key": "storage/btrfs/snapshots"
            }
          ],
          "key": "storage/btrfs"
        },
        {
          "type": "doc",
          "id": "storage/dlna",
          "label": "DLNA Media Server",
          "key": "storage/dlna"
        },
        {
          "type": "doc",
          "id": "storage/encrypted-storage",
          "label": "Encrypted storage (dm-crypt)",
          "key": "storage/encrypted-storage"
        },
        {
          "type": "doc",
          "id": "storage/iscsi",
          "label": "iSCSI",
          "key": "storage/iscsi"
        },
        {
          "type": "doc",
          "id": "storage/nfs",
          "label": "NFS",
          "key": "storage/nfs"
        },
        {
          "type": "doc",
          "id": "storage/nvme-over-tcp",
          "label": "NVMe over TCP",
          "key": "storage/nvme-over-tcp"
        },
        {
          "type": "category",
          "label": "RAID",
          "link": {
            "type": "doc",
            "id": "storage/raid"
          },
          "items": [
            {
              "type": "doc",
              "id": "storage/raid/hot-spare",
              "label": "Set a hot spare disk",
              "key": "storage/raid/hot-spare"
            },
            {
              "type": "doc",
              "id": "storage/raid/moving-array",
              "label": "Moving your RAID array to a different device",
              "key": "storage/raid/moving-array"
            }
          ],
          "key": "storage/raid"
        },
        {
          "type": "doc",
          "id": "storage/ramdisk",
          "label": "Ramdisk",
          "key": "storage/ramdisk"
        },
        {
          "type": "doc",
          "id": "storage/rsync",
          "label": "Rsync",
          "key": "storage/rsync"
        },
        {
          "type": "doc",
          "id": "storage/self-encrypting-drives",
          "label": "Self-encrypting drives (SED)",
          "key": "storage/self-encrypting-drives"
        },
        {
          "type": "doc",
          "id": "storage/smb",
          "label": "SMB",
          "key": "storage/smb"
        },
        {
          "type": "doc",
          "id": "storage/sshfs",
          "label": "SSHFS",
          "key": "storage/sshfs"
        },
        {
          "type": "doc",
          "id": "storage/tmpfs",
          "label": "Tmpfs",
          "key": "storage/tmpfs"
        }
      ],
      "key": "storage"
    },
    {
      "type": "category",
      "label": "Containers",
      "link": {
        "type": "doc",
        "id": "containers"
      },
      "items": [
        {
          "type": "category",
          "label": "Apps",
          "link": {
            "type": "doc",
            "id": "containers/apps"
          },
          "items": [
            {
              "type": "doc",
              "id": "containers/apps/available-apps",
              "label": "List of available Apps",
              "key": "containers/apps/available-apps"
            }
          ],
          "key": "containers/apps"
        },
        {
          "type": "doc",
          "id": "containers/veth",
          "label": "VETH",
          "key": "containers/veth"
        },
        {
          "type": "category",
          "label": "User Guides",
          "items": [
            {
              "type": "doc",
              "id": "containers/user-guides/claire-homeassistant",
              "label": "Claire and Home Assistant",
              "key": "containers/user-guides/claire-homeassistant"
            },
            {
              "type": "doc",
              "id": "containers/user-guides/container-freeradius-server",
              "label": "Container - FreeRADIUS server",
              "key": "containers/user-guides/container-freeradius-server"
            },
            {
              "type": "doc",
              "id": "containers/user-guides/container-haproxy",
              "label": "Container - HAProxy",
              "key": "containers/user-guides/container-haproxy"
            },
            {
              "type": "doc",
              "id": "containers/user-guides/container-homeassistant",
              "label": "Container - HomeAssistant",
              "key": "containers/user-guides/container-homeassistant"
            },
            {
              "type": "doc",
              "id": "containers/user-guides/container-matrix-synapse",
              "label": "Container - Matrix (Synapse)",
              "key": "containers/user-guides/container-matrix-synapse"
            },
            {
              "type": "doc",
              "id": "containers/user-guides/container-mosquitto-mqtt-server",
              "label": "Container - mosquitto MQTT server",
              "key": "containers/user-guides/container-mosquitto-mqtt-server"
            },
            {
              "type": "doc",
              "id": "containers/user-guides/container-postgres",
              "label": "Container - Postgres",
              "key": "containers/user-guides/container-postgres"
            },
            {
              "type": "doc",
              "id": "containers/user-guides/container-rke2-kubernetes",
              "label": "Container - Kubernetes (RKE2) single-node cluster",
              "key": "containers/user-guides/container-rke2-kubernetes"
            },
            {
              "type": "doc",
              "id": "containers/user-guides/container-thingsboard-mqtt-http-server",
              "label": "Container - ThingsBoard MQTT/HTTP server",
              "key": "containers/user-guides/container-thingsboard-mqtt-http-server"
            }
          ],
          "key": "containers/user-guides"
        }
      ],
      "key": "containers"
    },
    {
      "type": "category",
      "label": "Developer Guides",
      "link": {
        "type": "doc",
        "id": "developer-guides"
      },
      "items": [
        {
          "type": "category",
          "label": "API",
          "link": {
            "type": "doc",
            "id": "developer-guides/api"
          },
          "items": [
            {
              "type": "doc",
              "id": "developer-guides/api/python3-example",
              "label": "Python3 Example",
              "key": "developer-guides/api/python3-example"
            }
          ],
          "key": "developer-guides/api"
        },
        {
          "type": "doc",
          "id": "developer-guides/rest-api",
          "label": "REST API",
          "key": "developer-guides/rest-api"
        },
        {
          "type": "category",
          "label": "Scripting",
          "link": {
            "type": "doc",
            "id": "developer-guides/scripting"
          },
          "items": [
            {
              "type": "doc",
              "id": "developer-guides/scripting/console-inspect",
              "label": "Console inspect",
              "key": "developer-guides/scripting/console-inspect"
            },
            {
              "type": "doc",
              "id": "developer-guides/scripting/scripting-examples",
              "label": "Scripting examples",
              "key": "developer-guides/scripting/scripting-examples"
            },
            {
              "type": "doc",
              "id": "developer-guides/scripting/scripting-tips-and-tricks",
              "label": "Scripting Tips and Tricks",
              "key": "developer-guides/scripting/scripting-tips-and-tricks"
            }
          ],
          "key": "developer-guides/scripting"
        }
      ],
      "key": "developer-guides"
    },
    {
      "type": "category",
      "label": "CLI Reference",
      "link": {
        "type": "doc",
        "id": "cli-reference"
      },
      "items": [
        {
          "type": "doc",
          "id": "cli-reference/compare-versions",
          "label": "Version comparison",
          "key": "cli-reference/compare-versions"
        },
        {
          "type": "category",
          "label": "app",
          "link": {
            "type": "doc",
            "id": "cli-reference/app"
          },
          "items": [
            {
              "type": "doc",
              "id": "cli-reference/app/check-update",
              "label": "check-update",
              "key": "cli-reference/app/check-update"
            },
            {
              "type": "doc",
              "id": "cli-reference/app/cleanup",
              "label": "cleanup",
              "key": "cli-reference/app/cleanup"
            },
            {
              "type": "doc",
              "id": "cli-reference/app/network",
              "label": "network",
              "key": "cli-reference/app/network"
            },
            {
              "type": "doc",
              "id": "cli-reference/app/remove",
              "label": "remove",
              "key": "cli-reference/app/remove"
            },
            {
              "type": "doc",
              "id": "cli-reference/app/restart",
              "label": "restart",
              "key": "cli-reference/app/restart"
            },
            {
              "type": "category",
              "label": "settings",
              "link": {
                "type": "doc",
                "id": "cli-reference/app/settings"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/app/settings/remove-certificate",
                  "label": "remove-certificate",
                  "key": "cli-reference/app/settings/remove-certificate"
                }
              ],
              "key": "cli-reference/app/settings"
            },
            {
              "type": "doc",
              "id": "cli-reference/app/setup",
              "label": "setup",
              "key": "cli-reference/app/setup"
            },
            {
              "type": "doc",
              "id": "cli-reference/app/update",
              "label": "update",
              "key": "cli-reference/app/update"
            }
          ],
          "key": "cli-reference/app"
        },
        {
          "type": "doc",
          "id": "cli-reference/beep",
          "label": "beep",
          "key": "cli-reference/beep"
        },
        {
          "type": "doc",
          "id": "cli-reference/blink",
          "label": "blink",
          "key": "cli-reference/blink"
        },
        {
          "type": "category",
          "label": "caps-man",
          "items": [
            {
              "type": "doc",
              "id": "cli-reference/caps-man/aaa",
              "label": "aaa",
              "key": "cli-reference/caps-man/aaa"
            },
            {
              "type": "doc",
              "id": "cli-reference/caps-man/access-list",
              "label": "access-list",
              "key": "cli-reference/caps-man/access-list"
            },
            {
              "type": "doc",
              "id": "cli-reference/caps-man/actual-interface-configuration",
              "label": "actual-interface-configuration",
              "key": "cli-reference/caps-man/actual-interface-configuration"
            },
            {
              "type": "doc",
              "id": "cli-reference/caps-man/channel",
              "label": "channel",
              "key": "cli-reference/caps-man/channel"
            },
            {
              "type": "doc",
              "id": "cli-reference/caps-man/configuration",
              "label": "configuration",
              "key": "cli-reference/caps-man/configuration"
            },
            {
              "type": "doc",
              "id": "cli-reference/caps-man/datapath",
              "label": "datapath",
              "key": "cli-reference/caps-man/datapath"
            },
            {
              "type": "category",
              "label": "interface",
              "link": {
                "type": "doc",
                "id": "cli-reference/caps-man/interface"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/caps-man/interface/hw-info",
                  "label": "hw-info",
                  "key": "cli-reference/caps-man/interface/hw-info"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/caps-man/interface/possible-channels",
                  "label": "possible-channels",
                  "key": "cli-reference/caps-man/interface/possible-channels"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/caps-man/interface/reselect-channel",
                  "label": "reselect-channel",
                  "key": "cli-reference/caps-man/interface/reselect-channel"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/caps-man/interface/scan",
                  "label": "scan",
                  "key": "cli-reference/caps-man/interface/scan"
                }
              ],
              "key": "cli-reference/caps-man/interface"
            },
            {
              "type": "category",
              "label": "manager",
              "link": {
                "type": "doc",
                "id": "cli-reference/caps-man/manager"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/caps-man/manager/interface",
                  "label": "interface",
                  "key": "cli-reference/caps-man/manager/interface"
                }
              ],
              "key": "cli-reference/caps-man/manager"
            },
            {
              "type": "doc",
              "id": "cli-reference/caps-man/provisioning",
              "label": "provisioning",
              "key": "cli-reference/caps-man/provisioning"
            },
            {
              "type": "category",
              "label": "radio",
              "link": {
                "type": "doc",
                "id": "cli-reference/caps-man/radio"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/caps-man/radio/hw-info",
                  "label": "hw-info",
                  "key": "cli-reference/caps-man/radio/hw-info"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/caps-man/radio/provision",
                  "label": "provision",
                  "key": "cli-reference/caps-man/radio/provision"
                }
              ],
              "key": "cli-reference/caps-man/radio"
            },
            {
              "type": "doc",
              "id": "cli-reference/caps-man/rates",
              "label": "rates",
              "key": "cli-reference/caps-man/rates"
            },
            {
              "type": "doc",
              "id": "cli-reference/caps-man/registration-table",
              "label": "registration-table",
              "key": "cli-reference/caps-man/registration-table"
            },
            {
              "type": "category",
              "label": "remote-cap",
              "link": {
                "type": "doc",
                "id": "cli-reference/caps-man/remote-cap"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/caps-man/remote-cap/provision",
                  "label": "provision",
                  "key": "cli-reference/caps-man/remote-cap/provision"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/caps-man/remote-cap/set-identity",
                  "label": "set-identity",
                  "key": "cli-reference/caps-man/remote-cap/set-identity"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/caps-man/remote-cap/upgrade",
                  "label": "upgrade",
                  "key": "cli-reference/caps-man/remote-cap/upgrade"
                }
              ],
              "key": "cli-reference/caps-man/remote-cap"
            },
            {
              "type": "doc",
              "id": "cli-reference/caps-man/security",
              "label": "security",
              "key": "cli-reference/caps-man/security"
            }
          ],
          "key": "cli-reference/caps-man"
        },
        {
          "type": "category",
          "label": "certificate",
          "link": {
            "type": "doc",
            "id": "cli-reference/certificate"
          },
          "items": [
            {
              "type": "doc",
              "id": "cli-reference/certificate/acme-renew",
              "label": "acme-renew",
              "key": "cli-reference/certificate/acme-renew"
            },
            {
              "type": "doc",
              "id": "cli-reference/certificate/add-acme",
              "label": "add-acme",
              "key": "cli-reference/certificate/add-acme"
            },
            {
              "type": "doc",
              "id": "cli-reference/certificate/add-scep",
              "label": "add-scep",
              "key": "cli-reference/certificate/add-scep"
            },
            {
              "type": "doc",
              "id": "cli-reference/certificate/builtin",
              "label": "builtin",
              "key": "cli-reference/certificate/builtin"
            },
            {
              "type": "doc",
              "id": "cli-reference/certificate/card-reinstall",
              "label": "card-reinstall",
              "key": "cli-reference/certificate/card-reinstall"
            },
            {
              "type": "doc",
              "id": "cli-reference/certificate/card-verify",
              "label": "card-verify",
              "key": "cli-reference/certificate/card-verify"
            },
            {
              "type": "doc",
              "id": "cli-reference/certificate/create-certificate-request",
              "label": "create-certificate-request",
              "key": "cli-reference/certificate/create-certificate-request"
            },
            {
              "type": "category",
              "label": "crl",
              "link": {
                "type": "doc",
                "id": "cli-reference/certificate/crl"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/certificate/crl/download",
                  "label": "download",
                  "key": "cli-reference/certificate/crl/download"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/certificate/crl/flush",
                  "label": "flush",
                  "key": "cli-reference/certificate/crl/flush"
                }
              ],
              "key": "cli-reference/certificate/crl"
            },
            {
              "type": "doc",
              "id": "cli-reference/certificate/enable-ssl-certificate",
              "label": "enable-ssl-certificate",
              "key": "cli-reference/certificate/enable-ssl-certificate"
            },
            {
              "type": "doc",
              "id": "cli-reference/certificate/export-certificate",
              "label": "export-certificate",
              "key": "cli-reference/certificate/export-certificate"
            },
            {
              "type": "doc",
              "id": "cli-reference/certificate/import",
              "label": "import",
              "key": "cli-reference/certificate/import"
            },
            {
              "type": "doc",
              "id": "cli-reference/certificate/issued-revoke",
              "label": "issued-revoke",
              "key": "cli-reference/certificate/issued-revoke"
            },
            {
              "type": "doc",
              "id": "cli-reference/certificate/scep-renew",
              "label": "scep-renew",
              "key": "cli-reference/certificate/scep-renew"
            },
            {
              "type": "category",
              "label": "scep-server",
              "link": {
                "type": "doc",
                "id": "cli-reference/certificate/scep-server"
              },
              "items": [
                {
                  "type": "category",
                  "label": "otp",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/certificate/scep-server/otp"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/certificate/scep-server/otp/generate",
                      "label": "generate",
                      "key": "cli-reference/certificate/scep-server/otp/generate"
                    }
                  ],
                  "key": "cli-reference/certificate/scep-server/otp"
                },
                {
                  "type": "category",
                  "label": "ra",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/certificate/scep-server/ra"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/certificate/scep-server/ra/renew",
                      "label": "renew",
                      "key": "cli-reference/certificate/scep-server/ra/renew"
                    }
                  ],
                  "key": "cli-reference/certificate/scep-server/ra"
                },
                {
                  "type": "category",
                  "label": "requests",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/certificate/scep-server/requests"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/certificate/scep-server/requests/grant",
                      "label": "grant",
                      "key": "cli-reference/certificate/scep-server/requests/grant"
                    }
                  ],
                  "key": "cli-reference/certificate/scep-server/requests"
                }
              ],
              "key": "cli-reference/certificate/scep-server"
            },
            {
              "type": "doc",
              "id": "cli-reference/certificate/settings",
              "label": "settings",
              "key": "cli-reference/certificate/settings"
            },
            {
              "type": "doc",
              "id": "cli-reference/certificate/sign-certificate-request",
              "label": "sign-certificate-request",
              "key": "cli-reference/certificate/sign-certificate-request"
            },
            {
              "type": "doc",
              "id": "cli-reference/certificate/sign",
              "label": "sign",
              "key": "cli-reference/certificate/sign"
            }
          ],
          "key": "cli-reference/certificate"
        },
        {
          "type": "category",
          "label": "cmr",
          "link": {
            "type": "doc",
            "id": "cli-reference/cmr"
          },
          "items": [
            {
              "type": "category",
              "label": "alert",
              "link": {
                "type": "doc",
                "id": "cli-reference/cmr/alert"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/cmr/alert/show-devices",
                  "label": "show-devices",
                  "key": "cli-reference/cmr/alert/show-devices"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/cmr/alert/test",
                  "label": "test",
                  "key": "cli-reference/cmr/alert/test"
                }
              ],
              "key": "cli-reference/cmr/alert"
            },
            {
              "type": "category",
              "label": "client",
              "link": {
                "type": "doc",
                "id": "cli-reference/cmr/client"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/cmr/client/forget",
                  "label": "forget",
                  "key": "cli-reference/cmr/client/forget"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/cmr/client/pair",
                  "label": "pair",
                  "key": "cli-reference/cmr/client/pair"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/cmr/client/push-button",
                  "label": "push-button",
                  "key": "cli-reference/cmr/client/push-button"
                }
              ],
              "key": "cli-reference/cmr/client"
            },
            {
              "type": "category",
              "label": "device",
              "link": {
                "type": "doc",
                "id": "cli-reference/cmr/device"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/cmr/device/apptraffic",
                  "label": "apptraffic",
                  "key": "cli-reference/cmr/device/apptraffic"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/cmr/device/dashboard",
                  "label": "dashboard",
                  "key": "cli-reference/cmr/device/dashboard"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/cmr/device/pair",
                  "label": "pair",
                  "key": "cli-reference/cmr/device/pair"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/cmr/device/reboot",
                  "label": "reboot",
                  "key": "cli-reference/cmr/device/reboot"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/cmr/device/run-script",
                  "label": "run-script",
                  "key": "cli-reference/cmr/device/run-script"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/cmr/device/upgrade",
                  "label": "upgrade",
                  "key": "cli-reference/cmr/device/upgrade"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/cmr/device/wifi-logs",
                  "label": "wifi-logs",
                  "key": "cli-reference/cmr/device/wifi-logs"
                }
              ],
              "key": "cli-reference/cmr/device"
            },
            {
              "type": "category",
              "label": "layout",
              "link": {
                "type": "doc",
                "id": "cli-reference/cmr/layout"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/cmr/layout/add-devices",
                  "label": "add-devices",
                  "key": "cli-reference/cmr/layout/add-devices"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/cmr/layout/link",
                  "label": "link",
                  "key": "cli-reference/cmr/layout/link"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/cmr/layout/node",
                  "label": "node",
                  "key": "cli-reference/cmr/layout/node"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/cmr/layout/rebuild-links",
                  "label": "rebuild-links",
                  "key": "cli-reference/cmr/layout/rebuild-links"
                }
              ],
              "key": "cli-reference/cmr/layout"
            },
            {
              "type": "doc",
              "id": "cli-reference/cmr/push-button",
              "label": "push-button",
              "key": "cli-reference/cmr/push-button"
            },
            {
              "type": "category",
              "label": "upgrade",
              "link": {
                "type": "doc",
                "id": "cli-reference/cmr/upgrade"
              },
              "items": [
                {
                  "type": "category",
                  "label": "job",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/cmr/upgrade/job"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/cmr/upgrade/job/run-next",
                      "label": "run-next",
                      "key": "cli-reference/cmr/upgrade/job/run-next"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/cmr/upgrade/job/show-devices",
                      "label": "show-devices",
                      "key": "cli-reference/cmr/upgrade/job/show-devices"
                    }
                  ],
                  "key": "cli-reference/cmr/upgrade/job"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/cmr/upgrade/show-devices",
                  "label": "show-devices",
                  "key": "cli-reference/cmr/upgrade/show-devices"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/cmr/upgrade/trigger",
                  "label": "trigger",
                  "key": "cli-reference/cmr/upgrade/trigger"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/cmr/upgrade/version-check",
                  "label": "version-check",
                  "key": "cli-reference/cmr/upgrade/version-check"
                }
              ],
              "key": "cli-reference/cmr/upgrade"
            },
            {
              "type": "doc",
              "id": "cli-reference/cmr/vlan",
              "label": "vlan",
              "key": "cli-reference/cmr/vlan"
            },
            {
              "type": "category",
              "label": "wifi",
              "link": {
                "type": "doc",
                "id": "cli-reference/cmr/wifi"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/cmr/wifi/radio",
                  "label": "radio",
                  "key": "cli-reference/cmr/wifi/radio"
                }
              ],
              "key": "cli-reference/cmr/wifi"
            }
          ],
          "key": "cli-reference/cmr"
        },
        {
          "type": "category",
          "label": "console",
          "items": [
            {
              "type": "doc",
              "id": "cli-reference/console/inspect",
              "label": "inspect",
              "key": "cli-reference/console/inspect"
            },
            {
              "type": "doc",
              "id": "cli-reference/console/settings",
              "label": "settings",
              "key": "cli-reference/console/settings"
            }
          ],
          "key": "cli-reference/console"
        },
        {
          "type": "category",
          "label": "container",
          "link": {
            "type": "doc",
            "id": "cli-reference/container"
          },
          "items": [
            {
              "type": "doc",
              "id": "cli-reference/container/check-update",
              "label": "check-update",
              "key": "cli-reference/container/check-update"
            },
            {
              "type": "doc",
              "id": "cli-reference/container/config",
              "label": "config",
              "key": "cli-reference/container/config"
            },
            {
              "type": "doc",
              "id": "cli-reference/container/envs",
              "label": "envs",
              "key": "cli-reference/container/envs"
            },
            {
              "type": "doc",
              "id": "cli-reference/container/kill",
              "label": "kill",
              "key": "cli-reference/container/kill"
            },
            {
              "type": "doc",
              "id": "cli-reference/container/layers",
              "label": "layers",
              "key": "cli-reference/container/layers"
            },
            {
              "type": "doc",
              "id": "cli-reference/container/log",
              "label": "log",
              "key": "cli-reference/container/log"
            },
            {
              "type": "doc",
              "id": "cli-reference/container/mounts",
              "label": "mounts",
              "key": "cli-reference/container/mounts"
            },
            {
              "type": "doc",
              "id": "cli-reference/container/repull",
              "label": "repull",
              "key": "cli-reference/container/repull"
            },
            {
              "type": "doc",
              "id": "cli-reference/container/restart",
              "label": "restart",
              "key": "cli-reference/container/restart"
            },
            {
              "type": "doc",
              "id": "cli-reference/container/save",
              "label": "save",
              "key": "cli-reference/container/save"
            },
            {
              "type": "doc",
              "id": "cli-reference/container/start",
              "label": "start",
              "key": "cli-reference/container/start"
            },
            {
              "type": "doc",
              "id": "cli-reference/container/stop",
              "label": "stop",
              "key": "cli-reference/container/stop"
            },
            {
              "type": "doc",
              "id": "cli-reference/container/update",
              "label": "update",
              "key": "cli-reference/container/update"
            }
          ],
          "key": "cli-reference/container"
        },
        {
          "type": "category",
          "label": "disk",
          "link": {
            "type": "doc",
            "id": "cli-reference/disk"
          },
          "items": [
            {
              "type": "doc",
              "id": "cli-reference/disk/blink",
              "label": "blink",
              "key": "cli-reference/disk/blink"
            },
            {
              "type": "category",
              "label": "btrfs",
              "link": {
                "type": "doc",
                "id": "cli-reference/disk/btrfs"
              },
              "items": [
                {
                  "type": "category",
                  "label": "filesystem",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/disk/btrfs/filesystem"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/disk/btrfs/filesystem/add-device",
                      "label": "add-device",
                      "key": "cli-reference/disk/btrfs/filesystem/add-device"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/disk/btrfs/filesystem/balance-cancel",
                      "label": "balance-cancel",
                      "key": "cli-reference/disk/btrfs/filesystem/balance-cancel"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/disk/btrfs/filesystem/balance-start",
                      "label": "balance-start",
                      "key": "cli-reference/disk/btrfs/filesystem/balance-start"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/disk/btrfs/filesystem/remove-device",
                      "label": "remove-device",
                      "key": "cli-reference/disk/btrfs/filesystem/remove-device"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/disk/btrfs/filesystem/replace-cancel",
                      "label": "replace-cancel",
                      "key": "cli-reference/disk/btrfs/filesystem/replace-cancel"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/disk/btrfs/filesystem/replace-device",
                      "label": "replace-device",
                      "key": "cli-reference/disk/btrfs/filesystem/replace-device"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/disk/btrfs/filesystem/reset-counters",
                      "label": "reset-counters",
                      "key": "cli-reference/disk/btrfs/filesystem/reset-counters"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/disk/btrfs/filesystem/scrub-cancel",
                      "label": "scrub-cancel",
                      "key": "cli-reference/disk/btrfs/filesystem/scrub-cancel"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/disk/btrfs/filesystem/scrub-start",
                      "label": "scrub-start",
                      "key": "cli-reference/disk/btrfs/filesystem/scrub-start"
                    }
                  ],
                  "key": "cli-reference/disk/btrfs/filesystem"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/disk/btrfs/subvolume",
                  "label": "subvolume",
                  "key": "cli-reference/disk/btrfs/subvolume"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/disk/btrfs/transfer",
                  "label": "transfer",
                  "key": "cli-reference/disk/btrfs/transfer"
                }
              ],
              "key": "cli-reference/disk/btrfs"
            },
            {
              "type": "doc",
              "id": "cli-reference/disk/check",
              "label": "check",
              "key": "cli-reference/disk/check"
            },
            {
              "type": "doc",
              "id": "cli-reference/disk/copy",
              "label": "copy",
              "key": "cli-reference/disk/copy"
            },
            {
              "type": "doc",
              "id": "cli-reference/disk/eject",
              "label": "eject",
              "key": "cli-reference/disk/eject"
            },
            {
              "type": "doc",
              "id": "cli-reference/disk/format",
              "label": "format",
              "key": "cli-reference/disk/format"
            },
            {
              "type": "doc",
              "id": "cli-reference/disk/monitor-traffic",
              "label": "monitor-traffic",
              "key": "cli-reference/disk/monitor-traffic"
            },
            {
              "type": "doc",
              "id": "cli-reference/disk/nvme-discover",
              "label": "nvme-discover",
              "key": "cli-reference/disk/nvme-discover"
            },
            {
              "type": "doc",
              "id": "cli-reference/disk/raid-scrub-cancel",
              "label": "raid-scrub-cancel",
              "key": "cli-reference/disk/raid-scrub-cancel"
            },
            {
              "type": "doc",
              "id": "cli-reference/disk/raid-scrub",
              "label": "raid-scrub",
              "key": "cli-reference/disk/raid-scrub"
            },
            {
              "type": "doc",
              "id": "cli-reference/disk/repair",
              "label": "repair",
              "key": "cli-reference/disk/repair"
            },
            {
              "type": "doc",
              "id": "cli-reference/disk/reset-counters",
              "label": "reset-counters",
              "key": "cli-reference/disk/reset-counters"
            },
            {
              "type": "doc",
              "id": "cli-reference/disk/scan",
              "label": "scan",
              "key": "cli-reference/disk/scan"
            },
            {
              "type": "doc",
              "id": "cli-reference/disk/settings",
              "label": "settings",
              "key": "cli-reference/disk/settings"
            },
            {
              "type": "doc",
              "id": "cli-reference/disk/smart-info",
              "label": "smart-info",
              "key": "cli-reference/disk/smart-info"
            },
            {
              "type": "doc",
              "id": "cli-reference/disk/test",
              "label": "test",
              "key": "cli-reference/disk/test"
            },
            {
              "type": "doc",
              "id": "cli-reference/disk/trim",
              "label": "trim",
              "key": "cli-reference/disk/trim"
            }
          ],
          "key": "cli-reference/disk"
        },
        {
          "type": "category",
          "label": "dude",
          "link": {
            "type": "doc",
            "id": "cli-reference/dude"
          },
          "items": [
            {
              "type": "doc",
              "id": "cli-reference/dude/agent",
              "label": "agent",
              "key": "cli-reference/dude/agent"
            },
            {
              "type": "doc",
              "id": "cli-reference/dude/device-type",
              "label": "device-type",
              "key": "cli-reference/dude/device-type"
            },
            {
              "type": "doc",
              "id": "cli-reference/dude/device",
              "label": "device",
              "key": "cli-reference/dude/device"
            },
            {
              "type": "doc",
              "id": "cli-reference/dude/export-db",
              "label": "export-db",
              "key": "cli-reference/dude/export-db"
            },
            {
              "type": "doc",
              "id": "cli-reference/dude/import-db",
              "label": "import-db",
              "key": "cli-reference/dude/import-db"
            },
            {
              "type": "doc",
              "id": "cli-reference/dude/notification",
              "label": "notification",
              "key": "cli-reference/dude/notification"
            },
            {
              "type": "doc",
              "id": "cli-reference/dude/probe",
              "label": "probe",
              "key": "cli-reference/dude/probe"
            },
            {
              "type": "category",
              "label": "ros",
              "link": {
                "type": "doc",
                "id": "cli-reference/dude/ros"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/dude/ros/address",
                  "label": "address",
                  "key": "cli-reference/dude/ros/address"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/dude/ros/arp",
                  "label": "arp",
                  "key": "cli-reference/dude/ros/arp"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/dude/ros/health",
                  "label": "health",
                  "key": "cli-reference/dude/ros/health"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/dude/ros/interface",
                  "label": "interface",
                  "key": "cli-reference/dude/ros/interface"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/dude/ros/lease",
                  "label": "lease",
                  "key": "cli-reference/dude/ros/lease"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/dude/ros/neighbor",
                  "label": "neighbor",
                  "key": "cli-reference/dude/ros/neighbor"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/dude/ros/queue",
                  "label": "queue",
                  "key": "cli-reference/dude/ros/queue"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/dude/ros/registration-table",
                  "label": "registration-table",
                  "key": "cli-reference/dude/ros/registration-table"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/dude/ros/resource",
                  "label": "resource",
                  "key": "cli-reference/dude/ros/resource"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/dude/ros/route",
                  "label": "route",
                  "key": "cli-reference/dude/ros/route"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/dude/ros/routerboard",
                  "label": "routerboard",
                  "key": "cli-reference/dude/ros/routerboard"
                }
              ],
              "key": "cli-reference/dude/ros"
            },
            {
              "type": "doc",
              "id": "cli-reference/dude/service",
              "label": "service",
              "key": "cli-reference/dude/service"
            },
            {
              "type": "doc",
              "id": "cli-reference/dude/settings",
              "label": "settings",
              "key": "cli-reference/dude/settings"
            },
            {
              "type": "doc",
              "id": "cli-reference/dude/vacuum-db",
              "label": "vacuum-db",
              "key": "cli-reference/dude/vacuum-db"
            }
          ],
          "key": "cli-reference/dude"
        },
        {
          "type": "doc",
          "id": "cli-reference/environment",
          "label": "environment",
          "key": "cli-reference/environment"
        },
        {
          "type": "category",
          "label": "file",
          "link": {
            "type": "doc",
            "id": "cli-reference/file"
          },
          "items": [
            {
              "type": "doc",
              "id": "cli-reference/file/copy",
              "label": "copy",
              "key": "cli-reference/file/copy"
            },
            {
              "type": "doc",
              "id": "cli-reference/file/head",
              "label": "head",
              "key": "cli-reference/file/head"
            },
            {
              "type": "doc",
              "id": "cli-reference/file/read",
              "label": "read",
              "key": "cli-reference/file/read"
            },
            {
              "type": "doc",
              "id": "cli-reference/file/rsync-daemon",
              "label": "rsync-daemon",
              "key": "cli-reference/file/rsync-daemon"
            },
            {
              "type": "category",
              "label": "sync",
              "link": {
                "type": "doc",
                "id": "cli-reference/file/sync"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/file/sync/monitor",
                  "label": "monitor",
                  "key": "cli-reference/file/sync/monitor"
                }
              ],
              "key": "cli-reference/file/sync"
            },
            {
              "type": "doc",
              "id": "cli-reference/file/tail",
              "label": "tail",
              "key": "cli-reference/file/tail"
            }
          ],
          "key": "cli-reference/file"
        },
        {
          "type": "doc",
          "id": "cli-reference/import",
          "label": "import",
          "key": "cli-reference/import"
        },
        {
          "type": "category",
          "label": "interface",
          "link": {
            "type": "doc",
            "id": "cli-reference/interface"
          },
          "items": [
            {
              "type": "doc",
              "id": "cli-reference/interface/6to4",
              "label": "6to4",
              "key": "cli-reference/interface/6to4"
            },
            {
              "type": "doc",
              "id": "cli-reference/interface/blink",
              "label": "blink",
              "key": "cli-reference/interface/blink"
            },
            {
              "type": "category",
              "label": "bonding",
              "link": {
                "type": "doc",
                "id": "cli-reference/interface/bonding"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/interface/bonding/monitor-slaves",
                  "label": "monitor-slaves",
                  "key": "cli-reference/interface/bonding/monitor-slaves"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/bonding/monitor",
                  "label": "monitor",
                  "key": "cli-reference/interface/bonding/monitor"
                }
              ],
              "key": "cli-reference/interface/bonding"
            },
            {
              "type": "category",
              "label": "bridge",
              "link": {
                "type": "doc",
                "id": "cli-reference/interface/bridge"
              },
              "items": [
                {
                  "type": "category",
                  "label": "calea",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/interface/bridge/calea"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/bridge/calea/reset-counters-all",
                      "label": "reset-counters-all",
                      "key": "cli-reference/interface/bridge/calea/reset-counters-all"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/bridge/calea/reset-counters",
                      "label": "reset-counters",
                      "key": "cli-reference/interface/bridge/calea/reset-counters"
                    }
                  ],
                  "key": "cli-reference/interface/bridge/calea"
                },
                {
                  "type": "category",
                  "label": "filter",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/interface/bridge/filter"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/bridge/filter/reset-counters-all",
                      "label": "reset-counters-all",
                      "key": "cli-reference/interface/bridge/filter/reset-counters-all"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/bridge/filter/reset-counters",
                      "label": "reset-counters",
                      "key": "cli-reference/interface/bridge/filter/reset-counters"
                    }
                  ],
                  "key": "cli-reference/interface/bridge/filter"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/bridge/host",
                  "label": "host",
                  "key": "cli-reference/interface/bridge/host"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/bridge/mdb",
                  "label": "mdb",
                  "key": "cli-reference/interface/bridge/mdb"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/bridge/monitor",
                  "label": "monitor",
                  "key": "cli-reference/interface/bridge/monitor"
                },
                {
                  "type": "category",
                  "label": "msti",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/interface/bridge/msti"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/bridge/msti/monitor",
                      "label": "monitor",
                      "key": "cli-reference/interface/bridge/msti/monitor"
                    }
                  ],
                  "key": "cli-reference/interface/bridge/msti"
                },
                {
                  "type": "category",
                  "label": "nat",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/interface/bridge/nat"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/bridge/nat/reset-counters-all",
                      "label": "reset-counters-all",
                      "key": "cli-reference/interface/bridge/nat/reset-counters-all"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/bridge/nat/reset-counters",
                      "label": "reset-counters",
                      "key": "cli-reference/interface/bridge/nat/reset-counters"
                    }
                  ],
                  "key": "cli-reference/interface/bridge/nat"
                },
                {
                  "type": "category",
                  "label": "port",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/interface/bridge/port"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/bridge/port/monitor",
                      "label": "monitor",
                      "key": "cli-reference/interface/bridge/port/monitor"
                    },
                    {
                      "type": "category",
                      "label": "mst-override",
                      "link": {
                        "type": "doc",
                        "id": "cli-reference/interface/bridge/port/mst-override"
                      },
                      "items": [
                        {
                          "type": "doc",
                          "id": "cli-reference/interface/bridge/port/mst-override/monitor",
                          "label": "monitor",
                          "key": "cli-reference/interface/bridge/port/mst-override/monitor"
                        }
                      ],
                      "key": "cli-reference/interface/bridge/port/mst-override"
                    }
                  ],
                  "key": "cli-reference/interface/bridge/port"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/bridge/settings",
                  "label": "settings",
                  "key": "cli-reference/interface/bridge/settings"
                },
                {
                  "type": "category",
                  "label": "vlan",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/interface/bridge/vlan"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/bridge/vlan/mvrp",
                      "label": "mvrp",
                      "key": "cli-reference/interface/bridge/vlan/mvrp"
                    }
                  ],
                  "key": "cli-reference/interface/bridge/vlan"
                }
              ],
              "key": "cli-reference/interface/bridge"
            },
            {
              "type": "category",
              "label": "detect-internet",
              "link": {
                "type": "doc",
                "id": "cli-reference/interface/detect-internet"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/interface/detect-internet/state",
                  "label": "state",
                  "key": "cli-reference/interface/detect-internet/state"
                }
              ],
              "key": "cli-reference/interface/detect-internet"
            },
            {
              "type": "category",
              "label": "dot1x",
              "link": {
                "type": "doc",
                "id": "cli-reference/interface/dot1x"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/interface/dot1x/client",
                  "label": "client",
                  "key": "cli-reference/interface/dot1x/client"
                },
                {
                  "type": "category",
                  "label": "server",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/interface/dot1x/server"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/dot1x/server/active",
                      "label": "active",
                      "key": "cli-reference/interface/dot1x/server/active"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/dot1x/server/state",
                      "label": "state",
                      "key": "cli-reference/interface/dot1x/server/state"
                    }
                  ],
                  "key": "cli-reference/interface/dot1x/server"
                }
              ],
              "key": "cli-reference/interface/dot1x"
            },
            {
              "type": "doc",
              "id": "cli-reference/interface/eoip",
              "label": "eoip",
              "key": "cli-reference/interface/eoip"
            },
            {
              "type": "doc",
              "id": "cli-reference/interface/eoipv6",
              "label": "eoipv6",
              "key": "cli-reference/interface/eoipv6"
            },
            {
              "type": "category",
              "label": "ethernet",
              "link": {
                "type": "doc",
                "id": "cli-reference/interface/ethernet"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/interface/ethernet/blink",
                  "label": "blink",
                  "key": "cli-reference/interface/ethernet/blink"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/ethernet/cable-test",
                  "label": "cable-test",
                  "key": "cli-reference/interface/ethernet/cable-test"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/ethernet/monitor",
                  "label": "monitor",
                  "key": "cli-reference/interface/ethernet/monitor"
                },
                {
                  "type": "category",
                  "label": "poe",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/interface/ethernet/poe"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/ethernet/poe/monitor",
                      "label": "monitor",
                      "key": "cli-reference/interface/ethernet/poe/monitor"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/ethernet/poe/power-cycle",
                      "label": "power-cycle",
                      "key": "cli-reference/interface/ethernet/poe/power-cycle"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/ethernet/poe/settings",
                      "label": "settings",
                      "key": "cli-reference/interface/ethernet/poe/settings"
                    }
                  ],
                  "key": "cli-reference/interface/ethernet/poe"
                },
                {
                  "type": "category",
                  "label": "pon",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/interface/ethernet/pon"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/ethernet/pon/monitor",
                      "label": "monitor",
                      "key": "cli-reference/interface/ethernet/pon/monitor"
                    }
                  ],
                  "key": "cli-reference/interface/ethernet/pon"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/ethernet/reset-counters",
                  "label": "reset-counters",
                  "key": "cli-reference/interface/ethernet/reset-counters"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/ethernet/reset-mac-address",
                  "label": "reset-mac-address",
                  "key": "cli-reference/interface/ethernet/reset-mac-address"
                },
                {
                  "type": "category",
                  "label": "switch",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/interface/ethernet/switch"
                  },
                  "items": [
                    {
                      "type": "category",
                      "label": "acl",
                      "link": {
                        "type": "doc",
                        "id": "cli-reference/interface/ethernet/switch/acl"
                      },
                      "items": [
                        {
                          "type": "doc",
                          "id": "cli-reference/interface/ethernet/switch/acl/policer",
                          "label": "policer",
                          "key": "cli-reference/interface/ethernet/switch/acl/policer"
                        }
                      ],
                      "key": "cli-reference/interface/ethernet/switch/acl"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/ethernet/switch/dscp-qos-map",
                      "label": "dscp-qos-map",
                      "key": "cli-reference/interface/ethernet/switch/dscp-qos-map"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/ethernet/switch/dscp-to-dscp",
                      "label": "dscp-to-dscp",
                      "key": "cli-reference/interface/ethernet/switch/dscp-to-dscp"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/ethernet/switch/egress-vlan-tag",
                      "label": "egress-vlan-tag",
                      "key": "cli-reference/interface/ethernet/switch/egress-vlan-tag"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/ethernet/switch/egress-vlan-translation",
                      "label": "egress-vlan-translation",
                      "key": "cli-reference/interface/ethernet/switch/egress-vlan-translation"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/ethernet/switch/host",
                      "label": "host",
                      "key": "cli-reference/interface/ethernet/switch/host"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/ethernet/switch/ingress-port-policer",
                      "label": "ingress-port-policer",
                      "key": "cli-reference/interface/ethernet/switch/ingress-port-policer"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/ethernet/switch/ingress-vlan-translation",
                      "label": "ingress-vlan-translation",
                      "key": "cli-reference/interface/ethernet/switch/ingress-vlan-translation"
                    },
                    {
                      "type": "category",
                      "label": "l3hw-settings",
                      "link": {
                        "type": "doc",
                        "id": "cli-reference/interface/ethernet/switch/l3hw-settings"
                      },
                      "items": [
                        {
                          "type": "category",
                          "label": "advanced",
                          "link": {
                            "type": "doc",
                            "id": "cli-reference/interface/ethernet/switch/l3hw-settings/advanced"
                          },
                          "items": [
                            {
                              "type": "doc",
                              "id": "cli-reference/interface/ethernet/switch/l3hw-settings/advanced/monitor",
                              "label": "monitor",
                              "key": "cli-reference/interface/ethernet/switch/l3hw-settings/advanced/monitor"
                            }
                          ],
                          "key": "cli-reference/interface/ethernet/switch/l3hw-settings/advanced"
                        },
                        {
                          "type": "doc",
                          "id": "cli-reference/interface/ethernet/switch/l3hw-settings/monitor",
                          "label": "monitor",
                          "key": "cli-reference/interface/ethernet/switch/l3hw-settings/monitor"
                        }
                      ],
                      "key": "cli-reference/interface/ethernet/switch/l3hw-settings"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/ethernet/switch/mac-based-vlan",
                      "label": "mac-based-vlan",
                      "key": "cli-reference/interface/ethernet/switch/mac-based-vlan"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/ethernet/switch/multicast-fdb",
                      "label": "multicast-fdb",
                      "key": "cli-reference/interface/ethernet/switch/multicast-fdb"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/ethernet/switch/one2one-vlan-switching",
                      "label": "one2one-vlan-switching",
                      "key": "cli-reference/interface/ethernet/switch/one2one-vlan-switching"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/ethernet/switch/policer-qos-map",
                      "label": "policer-qos-map",
                      "key": "cli-reference/interface/ethernet/switch/policer-qos-map"
                    },
                    {
                      "type": "category",
                      "label": "port",
                      "link": {
                        "type": "doc",
                        "id": "cli-reference/interface/ethernet/switch/port"
                      },
                      "items": [
                        {
                          "type": "doc",
                          "id": "cli-reference/interface/ethernet/switch/port/reset-counters",
                          "label": "reset-counters",
                          "key": "cli-reference/interface/ethernet/switch/port/reset-counters"
                        }
                      ],
                      "key": "cli-reference/interface/ethernet/switch/port"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/ethernet/switch/port-isolation",
                      "label": "port-isolation",
                      "key": "cli-reference/interface/ethernet/switch/port-isolation"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/ethernet/switch/port-leakage",
                      "label": "port-leakage",
                      "key": "cli-reference/interface/ethernet/switch/port-leakage"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/ethernet/switch/protocol-based-vlan",
                      "label": "protocol-based-vlan",
                      "key": "cli-reference/interface/ethernet/switch/protocol-based-vlan"
                    },
                    {
                      "type": "category",
                      "label": "qos",
                      "link": {
                        "type": "doc",
                        "id": "cli-reference/interface/ethernet/switch/qos"
                      },
                      "items": [
                        {
                          "type": "category",
                          "label": "map",
                          "link": {
                            "type": "doc",
                            "id": "cli-reference/interface/ethernet/switch/qos/map"
                          },
                          "items": [
                            {
                              "type": "doc",
                              "id": "cli-reference/interface/ethernet/switch/qos/map/ip",
                              "label": "ip",
                              "key": "cli-reference/interface/ethernet/switch/qos/map/ip"
                            },
                            {
                              "type": "doc",
                              "id": "cli-reference/interface/ethernet/switch/qos/map/vlan",
                              "label": "vlan",
                              "key": "cli-reference/interface/ethernet/switch/qos/map/vlan"
                            }
                          ],
                          "key": "cli-reference/interface/ethernet/switch/qos/map"
                        },
                        {
                          "type": "doc",
                          "id": "cli-reference/interface/ethernet/switch/qos/monitor",
                          "label": "monitor",
                          "key": "cli-reference/interface/ethernet/switch/qos/monitor"
                        },
                        {
                          "type": "category",
                          "label": "port",
                          "link": {
                            "type": "doc",
                            "id": "cli-reference/interface/ethernet/switch/qos/port"
                          },
                          "items": [
                            {
                              "type": "doc",
                              "id": "cli-reference/interface/ethernet/switch/qos/port/reset-counters",
                              "label": "reset-counters",
                              "key": "cli-reference/interface/ethernet/switch/qos/port/reset-counters"
                            }
                          ],
                          "key": "cli-reference/interface/ethernet/switch/qos/port"
                        },
                        {
                          "type": "doc",
                          "id": "cli-reference/interface/ethernet/switch/qos/priority-flow-control",
                          "label": "priority-flow-control",
                          "key": "cli-reference/interface/ethernet/switch/qos/priority-flow-control"
                        },
                        {
                          "type": "doc",
                          "id": "cli-reference/interface/ethernet/switch/qos/profile",
                          "label": "profile",
                          "key": "cli-reference/interface/ethernet/switch/qos/profile"
                        },
                        {
                          "type": "doc",
                          "id": "cli-reference/interface/ethernet/switch/qos/reset-counters",
                          "label": "reset-counters",
                          "key": "cli-reference/interface/ethernet/switch/qos/reset-counters"
                        },
                        {
                          "type": "doc",
                          "id": "cli-reference/interface/ethernet/switch/qos/settings",
                          "label": "settings",
                          "key": "cli-reference/interface/ethernet/switch/qos/settings"
                        },
                        {
                          "type": "category",
                          "label": "tx-manager",
                          "link": {
                            "type": "doc",
                            "id": "cli-reference/interface/ethernet/switch/qos/tx-manager"
                          },
                          "items": [
                            {
                              "type": "doc",
                              "id": "cli-reference/interface/ethernet/switch/qos/tx-manager/queue",
                              "label": "queue",
                              "key": "cli-reference/interface/ethernet/switch/qos/tx-manager/queue"
                            }
                          ],
                          "key": "cli-reference/interface/ethernet/switch/qos/tx-manager"
                        }
                      ],
                      "key": "cli-reference/interface/ethernet/switch/qos"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/ethernet/switch/qos-group",
                      "label": "qos-group",
                      "key": "cli-reference/interface/ethernet/switch/qos-group"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/ethernet/switch/reserved-fdb",
                      "label": "reserved-fdb",
                      "key": "cli-reference/interface/ethernet/switch/reserved-fdb"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/ethernet/switch/reset-counters",
                      "label": "reset-counters",
                      "key": "cli-reference/interface/ethernet/switch/reset-counters"
                    },
                    {
                      "type": "category",
                      "label": "rule",
                      "link": {
                        "type": "doc",
                        "id": "cli-reference/interface/ethernet/switch/rule"
                      },
                      "items": [
                        {
                          "type": "doc",
                          "id": "cli-reference/interface/ethernet/switch/rule/reset-counters-all",
                          "label": "reset-counters-all",
                          "key": "cli-reference/interface/ethernet/switch/rule/reset-counters-all"
                        },
                        {
                          "type": "doc",
                          "id": "cli-reference/interface/ethernet/switch/rule/reset-counters",
                          "label": "reset-counters",
                          "key": "cli-reference/interface/ethernet/switch/rule/reset-counters"
                        }
                      ],
                      "key": "cli-reference/interface/ethernet/switch/rule"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/ethernet/switch/shaper",
                      "label": "shaper",
                      "key": "cli-reference/interface/ethernet/switch/shaper"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/ethernet/switch/stats",
                      "label": "stats",
                      "key": "cli-reference/interface/ethernet/switch/stats"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/ethernet/switch/trunk",
                      "label": "trunk",
                      "key": "cli-reference/interface/ethernet/switch/trunk"
                    },
                    {
                      "type": "category",
                      "label": "unicast-fdb",
                      "link": {
                        "type": "doc",
                        "id": "cli-reference/interface/ethernet/switch/unicast-fdb"
                      },
                      "items": [
                        {
                          "type": "doc",
                          "id": "cli-reference/interface/ethernet/switch/unicast-fdb/flush",
                          "label": "flush",
                          "key": "cli-reference/interface/ethernet/switch/unicast-fdb/flush"
                        }
                      ],
                      "key": "cli-reference/interface/ethernet/switch/unicast-fdb"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/ethernet/switch/vlan",
                      "label": "vlan",
                      "key": "cli-reference/interface/ethernet/switch/vlan"
                    }
                  ],
                  "key": "cli-reference/interface/ethernet/switch"
                }
              ],
              "key": "cli-reference/interface/ethernet"
            },
            {
              "type": "doc",
              "id": "cli-reference/interface/gre",
              "label": "gre",
              "key": "cli-reference/interface/gre"
            },
            {
              "type": "doc",
              "id": "cli-reference/interface/gre6",
              "label": "gre6",
              "key": "cli-reference/interface/gre6"
            },
            {
              "type": "doc",
              "id": "cli-reference/interface/ipip",
              "label": "ipip",
              "key": "cli-reference/interface/ipip"
            },
            {
              "type": "doc",
              "id": "cli-reference/interface/ipipv6",
              "label": "ipipv6",
              "key": "cli-reference/interface/ipipv6"
            },
            {
              "type": "category",
              "label": "l2tp-client",
              "link": {
                "type": "doc",
                "id": "cli-reference/interface/l2tp-client"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/interface/l2tp-client/monitor",
                  "label": "monitor",
                  "key": "cli-reference/interface/l2tp-client/monitor"
                }
              ],
              "key": "cli-reference/interface/l2tp-client"
            },
            {
              "type": "category",
              "label": "l2tp-ether",
              "link": {
                "type": "doc",
                "id": "cli-reference/interface/l2tp-ether"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/interface/l2tp-ether/monitor",
                  "label": "monitor",
                  "key": "cli-reference/interface/l2tp-ether/monitor"
                }
              ],
              "key": "cli-reference/interface/l2tp-ether"
            },
            {
              "type": "category",
              "label": "l2tp-server",
              "link": {
                "type": "doc",
                "id": "cli-reference/interface/l2tp-server"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/interface/l2tp-server/monitor",
                  "label": "monitor",
                  "key": "cli-reference/interface/l2tp-server/monitor"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/l2tp-server/server",
                  "label": "server",
                  "key": "cli-reference/interface/l2tp-server/server"
                }
              ],
              "key": "cli-reference/interface/l2tp-server"
            },
            {
              "type": "category",
              "label": "list",
              "link": {
                "type": "doc",
                "id": "cli-reference/interface/list"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/interface/list/member",
                  "label": "member",
                  "key": "cli-reference/interface/list/member"
                }
              ],
              "key": "cli-reference/interface/list"
            },
            {
              "type": "category",
              "label": "lte",
              "link": {
                "type": "doc",
                "id": "cli-reference/interface/lte"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/interface/lte/apn",
                  "label": "apn",
                  "key": "cli-reference/interface/lte/apn"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/lte/at-chat",
                  "label": "at-chat",
                  "key": "cli-reference/interface/lte/at-chat"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/lte/cell-monitor",
                  "label": "cell-monitor",
                  "key": "cli-reference/interface/lte/cell-monitor"
                },
                {
                  "type": "category",
                  "label": "esim",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/interface/lte/esim"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/lte/esim/activate",
                      "label": "activate",
                      "key": "cli-reference/interface/lte/esim/activate"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/lte/esim/deactivate",
                      "label": "deactivate",
                      "key": "cli-reference/interface/lte/esim/deactivate"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/lte/esim/delete",
                      "label": "delete",
                      "key": "cli-reference/interface/lte/esim/delete"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/lte/esim/esim-id",
                      "label": "esim-id",
                      "key": "cli-reference/interface/lte/esim/esim-id"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/lte/esim/provision",
                      "label": "provision",
                      "key": "cli-reference/interface/lte/esim/provision"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/lte/esim/refresh-profile-list",
                      "label": "refresh-profile-list",
                      "key": "cli-reference/interface/lte/esim/refresh-profile-list"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/lte/esim/send-notifications",
                      "label": "send-notifications",
                      "key": "cli-reference/interface/lte/esim/send-notifications"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/lte/esim/set-nickname",
                      "label": "set-nickname",
                      "key": "cli-reference/interface/lte/esim/set-nickname"
                    }
                  ],
                  "key": "cli-reference/interface/lte/esim"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/lte/firmware-upgrade",
                  "label": "firmware-upgrade",
                  "key": "cli-reference/interface/lte/firmware-upgrade"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/lte/monitor",
                  "label": "monitor",
                  "key": "cli-reference/interface/lte/monitor"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/lte/run-modem-update",
                  "label": "run-modem-update",
                  "key": "cli-reference/interface/lte/run-modem-update"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/lte/scan",
                  "label": "scan",
                  "key": "cli-reference/interface/lte/scan"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/lte/settings",
                  "label": "settings",
                  "key": "cli-reference/interface/lte/settings"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/lte/show-capabilities",
                  "label": "show-capabilities",
                  "key": "cli-reference/interface/lte/show-capabilities"
                }
              ],
              "key": "cli-reference/interface/lte"
            },
            {
              "type": "category",
              "label": "macsec",
              "link": {
                "type": "doc",
                "id": "cli-reference/interface/macsec"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/interface/macsec/monitor",
                  "label": "monitor",
                  "key": "cli-reference/interface/macsec/monitor"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/macsec/profile",
                  "label": "profile",
                  "key": "cli-reference/interface/macsec/profile"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/macsec/reset-counters",
                  "label": "reset-counters",
                  "key": "cli-reference/interface/macsec/reset-counters"
                }
              ],
              "key": "cli-reference/interface/macsec"
            },
            {
              "type": "doc",
              "id": "cli-reference/interface/macvlan",
              "label": "macvlan",
              "key": "cli-reference/interface/macvlan"
            },
            {
              "type": "category",
              "label": "mesh",
              "link": {
                "type": "doc",
                "id": "cli-reference/interface/mesh"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/interface/mesh/fdb",
                  "label": "fdb",
                  "key": "cli-reference/interface/mesh/fdb"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/mesh/port",
                  "label": "port",
                  "key": "cli-reference/interface/mesh/port"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/mesh/traceroute",
                  "label": "traceroute",
                  "key": "cli-reference/interface/mesh/traceroute"
                }
              ],
              "key": "cli-reference/interface/mesh"
            },
            {
              "type": "doc",
              "id": "cli-reference/interface/monitor-traffic",
              "label": "monitor-traffic",
              "key": "cli-reference/interface/monitor-traffic"
            },
            {
              "type": "category",
              "label": "ovpn-client",
              "link": {
                "type": "doc",
                "id": "cli-reference/interface/ovpn-client"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/interface/ovpn-client/import-ovpn-configuration",
                  "label": "import-ovpn-configuration",
                  "key": "cli-reference/interface/ovpn-client/import-ovpn-configuration"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/ovpn-client/monitor",
                  "label": "monitor",
                  "key": "cli-reference/interface/ovpn-client/monitor"
                }
              ],
              "key": "cli-reference/interface/ovpn-client"
            },
            {
              "type": "category",
              "label": "ovpn-server",
              "link": {
                "type": "doc",
                "id": "cli-reference/interface/ovpn-server"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/interface/ovpn-server/monitor",
                  "label": "monitor",
                  "key": "cli-reference/interface/ovpn-server/monitor"
                },
                {
                  "type": "category",
                  "label": "server",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/interface/ovpn-server/server"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/ovpn-server/server/export-client-configuration",
                      "label": "export-client-configuration",
                      "key": "cli-reference/interface/ovpn-server/server/export-client-configuration"
                    }
                  ],
                  "key": "cli-reference/interface/ovpn-server/server"
                }
              ],
              "key": "cli-reference/interface/ovpn-server"
            },
            {
              "type": "category",
              "label": "ppp-client",
              "link": {
                "type": "doc",
                "id": "cli-reference/interface/ppp-client"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/interface/ppp-client/at-chat",
                  "label": "at-chat",
                  "key": "cli-reference/interface/ppp-client/at-chat"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/ppp-client/firmware-upgrade",
                  "label": "firmware-upgrade",
                  "key": "cli-reference/interface/ppp-client/firmware-upgrade"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/ppp-client/info",
                  "label": "info",
                  "key": "cli-reference/interface/ppp-client/info"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/ppp-client/monitor",
                  "label": "monitor",
                  "key": "cli-reference/interface/ppp-client/monitor"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/ppp-client/scan",
                  "label": "scan",
                  "key": "cli-reference/interface/ppp-client/scan"
                }
              ],
              "key": "cli-reference/interface/ppp-client"
            },
            {
              "type": "category",
              "label": "ppp-server",
              "link": {
                "type": "doc",
                "id": "cli-reference/interface/ppp-server"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/interface/ppp-server/monitor",
                  "label": "monitor",
                  "key": "cli-reference/interface/ppp-server/monitor"
                }
              ],
              "key": "cli-reference/interface/ppp-server"
            },
            {
              "type": "category",
              "label": "pppoe-client",
              "link": {
                "type": "doc",
                "id": "cli-reference/interface/pppoe-client"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/interface/pppoe-client/monitor",
                  "label": "monitor",
                  "key": "cli-reference/interface/pppoe-client/monitor"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/pppoe-client/scan",
                  "label": "scan",
                  "key": "cli-reference/interface/pppoe-client/scan"
                }
              ],
              "key": "cli-reference/interface/pppoe-client"
            },
            {
              "type": "category",
              "label": "pppoe-server",
              "link": {
                "type": "doc",
                "id": "cli-reference/interface/pppoe-server"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/interface/pppoe-server/monitor",
                  "label": "monitor",
                  "key": "cli-reference/interface/pppoe-server/monitor"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/pppoe-server/server",
                  "label": "server",
                  "key": "cli-reference/interface/pppoe-server/server"
                }
              ],
              "key": "cli-reference/interface/pppoe-server"
            },
            {
              "type": "category",
              "label": "pptp-client",
              "link": {
                "type": "doc",
                "id": "cli-reference/interface/pptp-client"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/interface/pptp-client/monitor",
                  "label": "monitor",
                  "key": "cli-reference/interface/pptp-client/monitor"
                }
              ],
              "key": "cli-reference/interface/pptp-client"
            },
            {
              "type": "category",
              "label": "pptp-server",
              "link": {
                "type": "doc",
                "id": "cli-reference/interface/pptp-server"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/interface/pptp-server/monitor",
                  "label": "monitor",
                  "key": "cli-reference/interface/pptp-server/monitor"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/pptp-server/server",
                  "label": "server",
                  "key": "cli-reference/interface/pptp-server/server"
                }
              ],
              "key": "cli-reference/interface/pptp-server"
            },
            {
              "type": "category",
              "label": "pwr-line",
              "link": {
                "type": "doc",
                "id": "cli-reference/interface/pwr-line"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/interface/pwr-line/blink",
                  "label": "blink",
                  "key": "cli-reference/interface/pwr-line/blink"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/pwr-line/configure",
                  "label": "configure",
                  "key": "cli-reference/interface/pwr-line/configure"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/pwr-line/join",
                  "label": "join",
                  "key": "cli-reference/interface/pwr-line/join"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/pwr-line/leave",
                  "label": "leave",
                  "key": "cli-reference/interface/pwr-line/leave"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/pwr-line/monitor",
                  "label": "monitor",
                  "key": "cli-reference/interface/pwr-line/monitor"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/pwr-line/reset-counters",
                  "label": "reset-counters",
                  "key": "cli-reference/interface/pwr-line/reset-counters"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/pwr-line/reset-mac-address",
                  "label": "reset-mac-address",
                  "key": "cli-reference/interface/pwr-line/reset-mac-address"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/pwr-line/upgrade-firmware",
                  "label": "upgrade-firmware",
                  "key": "cli-reference/interface/pwr-line/upgrade-firmware"
                }
              ],
              "key": "cli-reference/interface/pwr-line"
            },
            {
              "type": "doc",
              "id": "cli-reference/interface/reset-counters",
              "label": "reset-counters",
              "key": "cli-reference/interface/reset-counters"
            },
            {
              "type": "category",
              "label": "sstp-client",
              "link": {
                "type": "doc",
                "id": "cli-reference/interface/sstp-client"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/interface/sstp-client/monitor",
                  "label": "monitor",
                  "key": "cli-reference/interface/sstp-client/monitor"
                }
              ],
              "key": "cli-reference/interface/sstp-client"
            },
            {
              "type": "category",
              "label": "sstp-server",
              "link": {
                "type": "doc",
                "id": "cli-reference/interface/sstp-server"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/interface/sstp-server/monitor",
                  "label": "monitor",
                  "key": "cli-reference/interface/sstp-server/monitor"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/sstp-server/server",
                  "label": "server",
                  "key": "cli-reference/interface/sstp-server/server"
                }
              ],
              "key": "cli-reference/interface/sstp-server"
            },
            {
              "type": "doc",
              "id": "cli-reference/interface/veth",
              "label": "veth",
              "key": "cli-reference/interface/veth"
            },
            {
              "type": "doc",
              "id": "cli-reference/interface/vlan",
              "label": "vlan",
              "key": "cli-reference/interface/vlan"
            },
            {
              "type": "category",
              "label": "vpls",
              "link": {
                "type": "doc",
                "id": "cli-reference/interface/vpls"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/interface/vpls/monitor",
                  "label": "monitor",
                  "key": "cli-reference/interface/vpls/monitor"
                }
              ],
              "key": "cli-reference/interface/vpls"
            },
            {
              "type": "doc",
              "id": "cli-reference/interface/vrrp",
              "label": "vrrp",
              "key": "cli-reference/interface/vrrp"
            },
            {
              "type": "category",
              "label": "vxlan",
              "link": {
                "type": "doc",
                "id": "cli-reference/interface/vxlan"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/interface/vxlan/fdb",
                  "label": "fdb",
                  "key": "cli-reference/interface/vxlan/fdb"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/vxlan/vteps",
                  "label": "vteps",
                  "key": "cli-reference/interface/vxlan/vteps"
                }
              ],
              "key": "cli-reference/interface/vxlan"
            },
            {
              "type": "category",
              "label": "w60g",
              "link": {
                "type": "doc",
                "id": "cli-reference/interface/w60g"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/interface/w60g/align",
                  "label": "align",
                  "key": "cli-reference/interface/w60g/align"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/w60g/monitor",
                  "label": "monitor",
                  "key": "cli-reference/interface/w60g/monitor"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/w60g/reset-configuration",
                  "label": "reset-configuration",
                  "key": "cli-reference/interface/w60g/reset-configuration"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/w60g/scan",
                  "label": "scan",
                  "key": "cli-reference/interface/w60g/scan"
                },
                {
                  "type": "category",
                  "label": "station",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/interface/w60g/station"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/w60g/station/monitor",
                      "label": "monitor",
                      "key": "cli-reference/interface/w60g/station/monitor"
                    }
                  ],
                  "key": "cli-reference/interface/w60g/station"
                }
              ],
              "key": "cli-reference/interface/w60g"
            },
            {
              "type": "category",
              "label": "wifi",
              "link": {
                "type": "doc",
                "id": "cli-reference/interface/wifi"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/interface/wifi/aaa",
                  "label": "aaa",
                  "key": "cli-reference/interface/wifi/aaa"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/wifi/access-list",
                  "label": "access-list",
                  "key": "cli-reference/interface/wifi/access-list"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/wifi/cap",
                  "label": "cap",
                  "key": "cli-reference/interface/wifi/cap"
                },
                {
                  "type": "category",
                  "label": "capsman",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/interface/wifi/capsman"
                  },
                  "items": [
                    {
                      "type": "category",
                      "label": "remote-cap",
                      "link": {
                        "type": "doc",
                        "id": "cli-reference/interface/wifi/capsman/remote-cap"
                      },
                      "items": [
                        {
                          "type": "doc",
                          "id": "cli-reference/interface/wifi/capsman/remote-cap/provision",
                          "label": "provision",
                          "key": "cli-reference/interface/wifi/capsman/remote-cap/provision"
                        },
                        {
                          "type": "doc",
                          "id": "cli-reference/interface/wifi/capsman/remote-cap/set-identity",
                          "label": "set-identity",
                          "key": "cli-reference/interface/wifi/capsman/remote-cap/set-identity"
                        },
                        {
                          "type": "doc",
                          "id": "cli-reference/interface/wifi/capsman/remote-cap/upgrade",
                          "label": "upgrade",
                          "key": "cli-reference/interface/wifi/capsman/remote-cap/upgrade"
                        }
                      ],
                      "key": "cli-reference/interface/wifi/capsman/remote-cap"
                    }
                  ],
                  "key": "cli-reference/interface/wifi/capsman"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/wifi/channel",
                  "label": "channel",
                  "key": "cli-reference/interface/wifi/channel"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/wifi/configuration",
                  "label": "configuration",
                  "key": "cli-reference/interface/wifi/configuration"
                },
                {
                  "type": "category",
                  "label": "dashboard",
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/wifi/dashboard/settings",
                      "label": "settings",
                      "key": "cli-reference/interface/wifi/dashboard/settings"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/wifi/dashboard/show-clients",
                      "label": "show-clients",
                      "key": "cli-reference/interface/wifi/dashboard/show-clients"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/wifi/dashboard/show-logs",
                      "label": "show-logs",
                      "key": "cli-reference/interface/wifi/dashboard/show-logs"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/wifi/dashboard/show",
                      "label": "show",
                      "key": "cli-reference/interface/wifi/dashboard/show"
                    }
                  ],
                  "key": "cli-reference/interface/wifi/dashboard"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/wifi/datapath",
                  "label": "datapath",
                  "key": "cli-reference/interface/wifi/datapath"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/wifi/devel",
                  "label": "devel",
                  "key": "cli-reference/interface/wifi/devel"
                },
                {
                  "type": "category",
                  "label": "easymesh",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/interface/wifi/easymesh"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/wifi/easymesh/bss",
                      "label": "bss",
                      "key": "cli-reference/interface/wifi/easymesh/bss"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/wifi/easymesh/dpp-trigger",
                      "label": "dpp-trigger",
                      "key": "cli-reference/interface/wifi/easymesh/dpp-trigger"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/wifi/easymesh/sta",
                      "label": "sta",
                      "key": "cli-reference/interface/wifi/easymesh/sta"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/wifi/easymesh/topology",
                      "label": "topology",
                      "key": "cli-reference/interface/wifi/easymesh/topology"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/wifi/easymesh/wps-push-button",
                      "label": "wps-push-button",
                      "key": "cli-reference/interface/wifi/easymesh/wps-push-button"
                    }
                  ],
                  "key": "cli-reference/interface/wifi/easymesh"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/wifi/flat-snoop",
                  "label": "flat-snoop",
                  "key": "cli-reference/interface/wifi/flat-snoop"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/wifi/frequency-scan",
                  "label": "frequency-scan",
                  "key": "cli-reference/interface/wifi/frequency-scan"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/wifi/interworking",
                  "label": "interworking",
                  "key": "cli-reference/interface/wifi/interworking"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/wifi/liberate",
                  "label": "liberate",
                  "key": "cli-reference/interface/wifi/liberate"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/wifi/meshpoint-paths",
                  "label": "meshpoint-paths",
                  "key": "cli-reference/interface/wifi/meshpoint-paths"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/wifi/monitor",
                  "label": "monitor",
                  "key": "cli-reference/interface/wifi/monitor"
                },
                {
                  "type": "category",
                  "label": "network",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/interface/wifi/network"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/wifi/network/radio",
                      "label": "radio",
                      "key": "cli-reference/interface/wifi/network/radio"
                    }
                  ],
                  "key": "cli-reference/interface/wifi/network"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/wifi/provisioning",
                  "label": "provisioning",
                  "key": "cli-reference/interface/wifi/provisioning"
                },
                {
                  "type": "category",
                  "label": "radio",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/interface/wifi/radio"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/wifi/radio/provision",
                      "label": "provision",
                      "key": "cli-reference/interface/wifi/radio/provision"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/wifi/radio/reg-info",
                      "label": "reg-info",
                      "key": "cli-reference/interface/wifi/radio/reg-info"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/wifi/radio/settings",
                      "label": "settings",
                      "key": "cli-reference/interface/wifi/radio/settings"
                    }
                  ],
                  "key": "cli-reference/interface/wifi/radio"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/wifi/registration-table",
                  "label": "registration-table",
                  "key": "cli-reference/interface/wifi/registration-table"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/wifi/reset-mac-address",
                  "label": "reset-mac-address",
                  "key": "cli-reference/interface/wifi/reset-mac-address"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/wifi/roam",
                  "label": "roam",
                  "key": "cli-reference/interface/wifi/roam"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/wifi/scan",
                  "label": "scan",
                  "key": "cli-reference/interface/wifi/scan"
                },
                {
                  "type": "category",
                  "label": "security",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/interface/wifi/security"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/wifi/security/multi-passphrase",
                      "label": "multi-passphrase",
                      "key": "cli-reference/interface/wifi/security/multi-passphrase"
                    }
                  ],
                  "key": "cli-reference/interface/wifi/security"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/wifi/sniffer",
                  "label": "sniffer",
                  "key": "cli-reference/interface/wifi/sniffer"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/wifi/spectral-scan",
                  "label": "spectral-scan",
                  "key": "cli-reference/interface/wifi/spectral-scan"
                },
                {
                  "type": "category",
                  "label": "steering",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/interface/wifi/steering"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/wifi/steering/neighbor-group",
                      "label": "neighbor-group",
                      "key": "cli-reference/interface/wifi/steering/neighbor-group"
                    }
                  ],
                  "key": "cli-reference/interface/wifi/steering"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/wifi/trigger-radar",
                  "label": "trigger-radar",
                  "key": "cli-reference/interface/wifi/trigger-radar"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/wifi/wps-client",
                  "label": "wps-client",
                  "key": "cli-reference/interface/wifi/wps-client"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/wifi/wps-push-button",
                  "label": "wps-push-button",
                  "key": "cli-reference/interface/wifi/wps-push-button"
                }
              ],
              "key": "cli-reference/interface/wifi"
            },
            {
              "type": "category",
              "label": "wireguard",
              "link": {
                "type": "doc",
                "id": "cli-reference/interface/wireguard"
              },
              "items": [
                {
                  "type": "category",
                  "label": "peers",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/interface/wireguard/peers"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/wireguard/peers/show-client-config",
                      "label": "show-client-config",
                      "key": "cli-reference/interface/wireguard/peers/show-client-config"
                    }
                  ],
                  "key": "cli-reference/interface/wireguard/peers"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/wireguard/wg-export",
                  "label": "wg-export",
                  "key": "cli-reference/interface/wireguard/wg-export"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/wireguard/wg-import",
                  "label": "wg-import",
                  "key": "cli-reference/interface/wireguard/wg-import"
                }
              ],
              "key": "cli-reference/interface/wireguard"
            },
            {
              "type": "category",
              "label": "wireless",
              "link": {
                "type": "doc",
                "id": "cli-reference/interface/wireless"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/interface/wireless/access-list",
                  "label": "access-list",
                  "key": "cli-reference/interface/wireless/access-list"
                },
                {
                  "type": "category",
                  "label": "align",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/interface/wireless/align"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/wireless/align/monitor",
                      "label": "monitor",
                      "key": "cli-reference/interface/wireless/align/monitor"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/wireless/align/test-audio",
                      "label": "test-audio",
                      "key": "cli-reference/interface/wireless/align/test-audio"
                    }
                  ],
                  "key": "cli-reference/interface/wireless/align"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/wireless/cap",
                  "label": "cap",
                  "key": "cli-reference/interface/wireless/cap"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/wireless/channels",
                  "label": "channels",
                  "key": "cli-reference/interface/wireless/channels"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/wireless/connect-list",
                  "label": "connect-list",
                  "key": "cli-reference/interface/wireless/connect-list"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/wireless/frequency-monitor",
                  "label": "frequency-monitor",
                  "key": "cli-reference/interface/wireless/frequency-monitor"
                },
                {
                  "type": "category",
                  "label": "info",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/interface/wireless/info"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/wireless/info/allowed-channels",
                      "label": "allowed-channels",
                      "key": "cli-reference/interface/wireless/info/allowed-channels"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/wireless/info/country-info",
                      "label": "country-info",
                      "key": "cli-reference/interface/wireless/info/country-info"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/wireless/info/country-list",
                      "label": "country-list",
                      "key": "cli-reference/interface/wireless/info/country-list"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/wireless/info/default-scan-list",
                      "label": "default-scan-list",
                      "key": "cli-reference/interface/wireless/info/default-scan-list"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/wireless/info/hw-info",
                      "label": "hw-info",
                      "key": "cli-reference/interface/wireless/info/hw-info"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/wireless/info/scan-list",
                      "label": "scan-list",
                      "key": "cli-reference/interface/wireless/info/scan-list"
                    }
                  ],
                  "key": "cli-reference/interface/wireless/info"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/wireless/interworking-profiles",
                  "label": "interworking-profiles",
                  "key": "cli-reference/interface/wireless/interworking-profiles"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/wireless/manual-tx-power-table",
                  "label": "manual-tx-power-table",
                  "key": "cli-reference/interface/wireless/manual-tx-power-table"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/wireless/monitor",
                  "label": "monitor",
                  "key": "cli-reference/interface/wireless/monitor"
                },
                {
                  "type": "category",
                  "label": "nstreme-dual",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/interface/wireless/nstreme-dual"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/wireless/nstreme-dual/monitor",
                      "label": "monitor",
                      "key": "cli-reference/interface/wireless/nstreme-dual/monitor"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/wireless/nstreme-dual/reset-counters",
                      "label": "reset-counters",
                      "key": "cli-reference/interface/wireless/nstreme-dual/reset-counters"
                    }
                  ],
                  "key": "cli-reference/interface/wireless/nstreme-dual"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/wireless/nstreme",
                  "label": "nstreme",
                  "key": "cli-reference/interface/wireless/nstreme"
                },
                {
                  "type": "category",
                  "label": "registration-table",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/interface/wireless/registration-table"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/wireless/registration-table/reset-counters",
                      "label": "reset-counters",
                      "key": "cli-reference/interface/wireless/registration-table/reset-counters"
                    }
                  ],
                  "key": "cli-reference/interface/wireless/registration-table"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/wireless/reset-configuration",
                  "label": "reset-configuration",
                  "key": "cli-reference/interface/wireless/reset-configuration"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/wireless/reset-mac-address",
                  "label": "reset-mac-address",
                  "key": "cli-reference/interface/wireless/reset-mac-address"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/wireless/scan",
                  "label": "scan",
                  "key": "cli-reference/interface/wireless/scan"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/wireless/security-profiles",
                  "label": "security-profiles",
                  "key": "cli-reference/interface/wireless/security-profiles"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/wireless/setup-repeater",
                  "label": "setup-repeater",
                  "key": "cli-reference/interface/wireless/setup-repeater"
                },
                {
                  "type": "category",
                  "label": "sniffer",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/interface/wireless/sniffer"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/wireless/sniffer/packet",
                      "label": "packet",
                      "key": "cli-reference/interface/wireless/sniffer/packet"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/wireless/sniffer/save",
                      "label": "save",
                      "key": "cli-reference/interface/wireless/sniffer/save"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/wireless/sniffer/sniff",
                      "label": "sniff",
                      "key": "cli-reference/interface/wireless/sniffer/sniff"
                    }
                  ],
                  "key": "cli-reference/interface/wireless/sniffer"
                },
                {
                  "type": "category",
                  "label": "snooper",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/interface/wireless/snooper"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/wireless/snooper/flat-snoop",
                      "label": "flat-snoop",
                      "key": "cli-reference/interface/wireless/snooper/flat-snoop"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/wireless/snooper/snoop",
                      "label": "snoop",
                      "key": "cli-reference/interface/wireless/snooper/snoop"
                    }
                  ],
                  "key": "cli-reference/interface/wireless/snooper"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/wireless/spectral-scan",
                  "label": "spectral-scan",
                  "key": "cli-reference/interface/wireless/spectral-scan"
                },
                {
                  "type": "category",
                  "label": "wds",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/interface/wireless/wds"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/interface/wireless/wds/monitor",
                      "label": "monitor",
                      "key": "cli-reference/interface/wireless/wds/monitor"
                    }
                  ],
                  "key": "cli-reference/interface/wireless/wds"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/wireless/wps-client",
                  "label": "wps-client",
                  "key": "cli-reference/interface/wireless/wps-client"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/interface/wireless/wps-push-button",
                  "label": "wps-push-button",
                  "key": "cli-reference/interface/wireless/wps-push-button"
                }
              ],
              "key": "cli-reference/interface/wireless"
            },
            {
              "type": "doc",
              "id": "cli-reference/interface/xfrm",
              "label": "xfrm",
              "key": "cli-reference/interface/xfrm"
            }
          ],
          "key": "cli-reference/interface"
        },
        {
          "type": "category",
          "label": "iot",
          "items": [
            {
              "type": "category",
              "label": "bluetooth",
              "link": {
                "type": "doc",
                "id": "cli-reference/iot/bluetooth"
              },
              "items": [
                {
                  "type": "category",
                  "label": "advertisers",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/iot/bluetooth/advertisers"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/iot/bluetooth/advertisers/ad-structures",
                      "label": "ad-structures",
                      "key": "cli-reference/iot/bluetooth/advertisers/ad-structures"
                    }
                  ],
                  "key": "cli-reference/iot/bluetooth/advertisers"
                },
                {
                  "type": "category",
                  "label": "connections",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/iot/bluetooth/connections"
                  },
                  "items": [
                    {
                      "type": "category",
                      "label": "async-data",
                      "link": {
                        "type": "doc",
                        "id": "cli-reference/iot/bluetooth/connections/async-data"
                      },
                      "items": [
                        {
                          "type": "doc",
                          "id": "cli-reference/iot/bluetooth/connections/async-data/clear",
                          "label": "clear",
                          "key": "cli-reference/iot/bluetooth/connections/async-data/clear"
                        }
                      ],
                      "key": "cli-reference/iot/bluetooth/connections/async-data"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/iot/bluetooth/connections/characteristics",
                      "label": "characteristics",
                      "key": "cli-reference/iot/bluetooth/connections/characteristics"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/iot/bluetooth/connections/connect",
                      "label": "connect",
                      "key": "cli-reference/iot/bluetooth/connections/connect"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/iot/bluetooth/connections/disconnect",
                      "label": "disconnect",
                      "key": "cli-reference/iot/bluetooth/connections/disconnect"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/iot/bluetooth/connections/read",
                      "label": "read",
                      "key": "cli-reference/iot/bluetooth/connections/read"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/iot/bluetooth/connections/subscribe",
                      "label": "subscribe",
                      "key": "cli-reference/iot/bluetooth/connections/subscribe"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/iot/bluetooth/connections/unsubscribe",
                      "label": "unsubscribe",
                      "key": "cli-reference/iot/bluetooth/connections/unsubscribe"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/iot/bluetooth/connections/write-no-resp",
                      "label": "write-no-resp",
                      "key": "cli-reference/iot/bluetooth/connections/write-no-resp"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/iot/bluetooth/connections/write",
                      "label": "write",
                      "key": "cli-reference/iot/bluetooth/connections/write"
                    }
                  ],
                  "key": "cli-reference/iot/bluetooth/connections"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/iot/bluetooth/decode-ad",
                  "label": "decode-ad",
                  "key": "cli-reference/iot/bluetooth/decode-ad"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/iot/bluetooth/peripheral-devices",
                  "label": "peripheral-devices",
                  "key": "cli-reference/iot/bluetooth/peripheral-devices"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/iot/bluetooth/reset-counters",
                  "label": "reset-counters",
                  "key": "cli-reference/iot/bluetooth/reset-counters"
                },
                {
                  "type": "category",
                  "label": "scanners",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/iot/bluetooth/scanners"
                  },
                  "items": [
                    {
                      "type": "category",
                      "label": "advertisements",
                      "link": {
                        "type": "doc",
                        "id": "cli-reference/iot/bluetooth/scanners/advertisements"
                      },
                      "items": [
                        {
                          "type": "doc",
                          "id": "cli-reference/iot/bluetooth/scanners/advertisements/clear",
                          "label": "clear",
                          "key": "cli-reference/iot/bluetooth/scanners/advertisements/clear"
                        }
                      ],
                      "key": "cli-reference/iot/bluetooth/scanners/advertisements"
                    }
                  ],
                  "key": "cli-reference/iot/bluetooth/scanners"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/iot/bluetooth/whitelist",
                  "label": "whitelist",
                  "key": "cli-reference/iot/bluetooth/whitelist"
                }
              ],
              "key": "cli-reference/iot/bluetooth"
            },
            {
              "type": "category",
              "label": "gpio",
              "link": {
                "type": "doc",
                "id": "cli-reference/iot/gpio"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/iot/gpio/analog",
                  "label": "analog",
                  "key": "cli-reference/iot/gpio/analog"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/iot/gpio/digital",
                  "label": "digital",
                  "key": "cli-reference/iot/gpio/digital"
                }
              ],
              "key": "cli-reference/iot/gpio"
            },
            {
              "type": "category",
              "label": "lora",
              "link": {
                "type": "doc",
                "id": "cli-reference/iot/lora"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/iot/lora/channels",
                  "label": "channels",
                  "key": "cli-reference/iot/lora/channels"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/iot/lora/joineui",
                  "label": "joineui",
                  "key": "cli-reference/iot/lora/joineui"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/iot/lora/netid",
                  "label": "netid",
                  "key": "cli-reference/iot/lora/netid"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/iot/lora/radios",
                  "label": "radios",
                  "key": "cli-reference/iot/lora/radios"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/iot/lora/reset-devices",
                  "label": "reset-devices",
                  "key": "cli-reference/iot/lora/reset-devices"
                },
                {
                  "type": "category",
                  "label": "servers",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/iot/lora/servers"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/iot/lora/servers/reset-servers",
                      "label": "reset-servers",
                      "key": "cli-reference/iot/lora/servers/reset-servers"
                    }
                  ],
                  "key": "cli-reference/iot/lora/servers"
                },
                {
                  "type": "category",
                  "label": "traffic",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/iot/lora/traffic"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/iot/lora/traffic/clear",
                      "label": "clear",
                      "key": "cli-reference/iot/lora/traffic/clear"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/iot/lora/traffic/options",
                      "label": "options",
                      "key": "cli-reference/iot/lora/traffic/options"
                    }
                  ],
                  "key": "cli-reference/iot/lora/traffic"
                }
              ],
              "key": "cli-reference/iot/lora"
            },
            {
              "type": "category",
              "label": "modbus",
              "link": {
                "type": "doc",
                "id": "cli-reference/iot/modbus"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/iot/modbus/read-holding-registers",
                  "label": "read-holding-registers",
                  "key": "cli-reference/iot/modbus/read-holding-registers"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/iot/modbus/security-rules",
                  "label": "security-rules",
                  "key": "cli-reference/iot/modbus/security-rules"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/iot/modbus/transceive",
                  "label": "transceive",
                  "key": "cli-reference/iot/modbus/transceive"
                }
              ],
              "key": "cli-reference/iot/modbus"
            },
            {
              "type": "category",
              "label": "mqtt",
              "link": {
                "type": "doc",
                "id": "cli-reference/iot/mqtt"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/iot/mqtt/brokers",
                  "label": "brokers",
                  "key": "cli-reference/iot/mqtt/brokers"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/iot/mqtt/connect",
                  "label": "connect",
                  "key": "cli-reference/iot/mqtt/connect"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/iot/mqtt/disconnect",
                  "label": "disconnect",
                  "key": "cli-reference/iot/mqtt/disconnect"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/iot/mqtt/publish",
                  "label": "publish",
                  "key": "cli-reference/iot/mqtt/publish"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/iot/mqtt/subscribe",
                  "label": "subscribe",
                  "key": "cli-reference/iot/mqtt/subscribe"
                },
                {
                  "type": "category",
                  "label": "subscriptions",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/iot/mqtt/subscriptions"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/iot/mqtt/subscriptions/monitor-data",
                      "label": "monitor-data",
                      "key": "cli-reference/iot/mqtt/subscriptions/monitor-data"
                    },
                    {
                      "type": "category",
                      "label": "recv",
                      "link": {
                        "type": "doc",
                        "id": "cli-reference/iot/mqtt/subscriptions/recv"
                      },
                      "items": [
                        {
                          "type": "doc",
                          "id": "cli-reference/iot/mqtt/subscriptions/recv/clear",
                          "label": "clear",
                          "key": "cli-reference/iot/mqtt/subscriptions/recv/clear"
                        }
                      ],
                      "key": "cli-reference/iot/mqtt/subscriptions/recv"
                    }
                  ],
                  "key": "cli-reference/iot/mqtt/subscriptions"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/iot/mqtt/unsubscribe",
                  "label": "unsubscribe",
                  "key": "cli-reference/iot/mqtt/unsubscribe"
                }
              ],
              "key": "cli-reference/iot/mqtt"
            },
            {
              "type": "category",
              "label": "wiliot",
              "link": {
                "type": "doc",
                "id": "cli-reference/iot/wiliot"
              },
              "items": [
                {
                  "type": "category",
                  "label": "bluetooth-traffic",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/iot/wiliot/bluetooth-traffic"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/iot/wiliot/bluetooth-traffic/clear",
                      "label": "clear",
                      "key": "cli-reference/iot/wiliot/bluetooth-traffic/clear"
                    }
                  ],
                  "key": "cli-reference/iot/wiliot/bluetooth-traffic"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/iot/wiliot/clear",
                  "label": "clear",
                  "key": "cli-reference/iot/wiliot/clear"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/iot/wiliot/disable",
                  "label": "disable",
                  "key": "cli-reference/iot/wiliot/disable"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/iot/wiliot/enable",
                  "label": "enable",
                  "key": "cli-reference/iot/wiliot/enable"
                },
                {
                  "type": "category",
                  "label": "mqtt-traffic",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/iot/wiliot/mqtt-traffic"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/iot/wiliot/mqtt-traffic/clear",
                      "label": "clear",
                      "key": "cli-reference/iot/wiliot/mqtt-traffic/clear"
                    }
                  ],
                  "key": "cli-reference/iot/wiliot/mqtt-traffic"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/iot/wiliot/options",
                  "label": "options",
                  "key": "cli-reference/iot/wiliot/options"
                },
                {
                  "type": "category",
                  "label": "servers",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/iot/wiliot/servers"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/iot/wiliot/servers/defaults",
                      "label": "defaults",
                      "key": "cli-reference/iot/wiliot/servers/defaults"
                    }
                  ],
                  "key": "cli-reference/iot/wiliot/servers"
                }
              ],
              "key": "cli-reference/iot/wiliot"
            }
          ],
          "key": "cli-reference/iot"
        },
        {
          "type": "category",
          "label": "ip",
          "items": [
            {
              "type": "doc",
              "id": "cli-reference/ip/address",
              "label": "address",
              "key": "cli-reference/ip/address"
            },
            {
              "type": "doc",
              "id": "cli-reference/ip/arp",
              "label": "arp",
              "key": "cli-reference/ip/arp"
            },
            {
              "type": "category",
              "label": "cloud",
              "link": {
                "type": "doc",
                "id": "cli-reference/ip/cloud"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/ip/cloud/advanced",
                  "label": "advanced",
                  "key": "cli-reference/ip/cloud/advanced"
                },
                {
                  "type": "category",
                  "label": "back-to-home-file",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/ip/cloud/back-to-home-file"
                  },
                  "items": [
                    {
                      "type": "category",
                      "label": "settings",
                      "link": {
                        "type": "doc",
                        "id": "cli-reference/ip/cloud/back-to-home-file/settings"
                      },
                      "items": [
                        {
                          "type": "doc",
                          "id": "cli-reference/ip/cloud/back-to-home-file/settings/remove-certificate",
                          "label": "remove-certificate",
                          "key": "cli-reference/ip/cloud/back-to-home-file/settings/remove-certificate"
                        }
                      ],
                      "key": "cli-reference/ip/cloud/back-to-home-file/settings"
                    }
                  ],
                  "key": "cli-reference/ip/cloud/back-to-home-file"
                },
                {
                  "type": "category",
                  "label": "back-to-home-user",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/ip/cloud/back-to-home-user"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/ip/cloud/back-to-home-user/show-client-config",
                      "label": "show-client-config",
                      "key": "cli-reference/ip/cloud/back-to-home-user/show-client-config"
                    }
                  ],
                  "key": "cli-reference/ip/cloud/back-to-home-user"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/ip/cloud/force-update",
                  "label": "force-update",
                  "key": "cli-reference/ip/cloud/force-update"
                }
              ],
              "key": "cli-reference/ip/cloud"
            },
            {
              "type": "category",
              "label": "dhcp-client",
              "link": {
                "type": "doc",
                "id": "cli-reference/ip/dhcp-client"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/ip/dhcp-client/option",
                  "label": "option",
                  "key": "cli-reference/ip/dhcp-client/option"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/ip/dhcp-client/release",
                  "label": "release",
                  "key": "cli-reference/ip/dhcp-client/release"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/ip/dhcp-client/renew",
                  "label": "renew",
                  "key": "cli-reference/ip/dhcp-client/renew"
                }
              ],
              "key": "cli-reference/ip/dhcp-client"
            },
            {
              "type": "category",
              "label": "dhcp-relay",
              "link": {
                "type": "doc",
                "id": "cli-reference/ip/dhcp-relay"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/ip/dhcp-relay/monitor",
                  "label": "monitor",
                  "key": "cli-reference/ip/dhcp-relay/monitor"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/ip/dhcp-relay/reset-counters",
                  "label": "reset-counters",
                  "key": "cli-reference/ip/dhcp-relay/reset-counters"
                }
              ],
              "key": "cli-reference/ip/dhcp-relay"
            },
            {
              "type": "category",
              "label": "dhcp-server",
              "link": {
                "type": "doc",
                "id": "cli-reference/ip/dhcp-server"
              },
              "items": [
                {
                  "type": "category",
                  "label": "alert",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/ip/dhcp-server/alert"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/ip/dhcp-server/alert/reset-alert",
                      "label": "reset-alert",
                      "key": "cli-reference/ip/dhcp-server/alert/reset-alert"
                    }
                  ],
                  "key": "cli-reference/ip/dhcp-server/alert"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/ip/dhcp-server/config",
                  "label": "config",
                  "key": "cli-reference/ip/dhcp-server/config"
                },
                {
                  "type": "category",
                  "label": "lease",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/ip/dhcp-server/lease"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/ip/dhcp-server/lease/check-status",
                      "label": "check-status",
                      "key": "cli-reference/ip/dhcp-server/lease/check-status"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/ip/dhcp-server/lease/make-static",
                      "label": "make-static",
                      "key": "cli-reference/ip/dhcp-server/lease/make-static"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/ip/dhcp-server/lease/send-reconfigure",
                      "label": "send-reconfigure",
                      "key": "cli-reference/ip/dhcp-server/lease/send-reconfigure"
                    }
                  ],
                  "key": "cli-reference/ip/dhcp-server/lease"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/ip/dhcp-server/matcher",
                  "label": "matcher",
                  "key": "cli-reference/ip/dhcp-server/matcher"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/ip/dhcp-server/network",
                  "label": "network",
                  "key": "cli-reference/ip/dhcp-server/network"
                },
                {
                  "type": "category",
                  "label": "option",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/ip/dhcp-server/option"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/ip/dhcp-server/option/sets",
                      "label": "sets",
                      "key": "cli-reference/ip/dhcp-server/option/sets"
                    }
                  ],
                  "key": "cli-reference/ip/dhcp-server/option"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/ip/dhcp-server/setup",
                  "label": "setup",
                  "key": "cli-reference/ip/dhcp-server/setup"
                }
              ],
              "key": "cli-reference/ip/dhcp-server"
            },
            {
              "type": "category",
              "label": "dns",
              "link": {
                "type": "doc",
                "id": "cli-reference/ip/dns"
              },
              "items": [
                {
                  "type": "category",
                  "label": "adlist",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/ip/dns/adlist"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/ip/dns/adlist/pause",
                      "label": "pause",
                      "key": "cli-reference/ip/dns/adlist/pause"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/ip/dns/adlist/reload",
                      "label": "reload",
                      "key": "cli-reference/ip/dns/adlist/reload"
                    }
                  ],
                  "key": "cli-reference/ip/dns/adlist"
                },
                {
                  "type": "category",
                  "label": "cache",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/ip/dns/cache"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/ip/dns/cache/all",
                      "label": "all",
                      "key": "cli-reference/ip/dns/cache/all"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/ip/dns/cache/flush",
                      "label": "flush",
                      "key": "cli-reference/ip/dns/cache/flush"
                    }
                  ],
                  "key": "cli-reference/ip/dns/cache"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/ip/dns/forwarders",
                  "label": "forwarders",
                  "key": "cli-reference/ip/dns/forwarders"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/ip/dns/static",
                  "label": "static",
                  "key": "cli-reference/ip/dns/static"
                }
              ],
              "key": "cli-reference/ip/dns"
            },
            {
              "type": "category",
              "label": "firewall",
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/ip/firewall/address-list",
                  "label": "address-list",
                  "key": "cli-reference/ip/firewall/address-list"
                },
                {
                  "type": "category",
                  "label": "calea",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/ip/firewall/calea"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/ip/firewall/calea/reset-counters-all",
                      "label": "reset-counters-all",
                      "key": "cli-reference/ip/firewall/calea/reset-counters-all"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/ip/firewall/calea/reset-counters",
                      "label": "reset-counters",
                      "key": "cli-reference/ip/firewall/calea/reset-counters"
                    }
                  ],
                  "key": "cli-reference/ip/firewall/calea"
                },
                {
                  "type": "category",
                  "label": "connection",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/ip/firewall/connection"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/ip/firewall/connection/tracking",
                      "label": "tracking",
                      "key": "cli-reference/ip/firewall/connection/tracking"
                    }
                  ],
                  "key": "cli-reference/ip/firewall/connection"
                },
                {
                  "type": "category",
                  "label": "filter",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/ip/firewall/filter"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/ip/firewall/filter/reset-counters-all",
                      "label": "reset-counters-all",
                      "key": "cli-reference/ip/firewall/filter/reset-counters-all"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/ip/firewall/filter/reset-counters",
                      "label": "reset-counters",
                      "key": "cli-reference/ip/firewall/filter/reset-counters"
                    }
                  ],
                  "key": "cli-reference/ip/firewall/filter"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/ip/firewall/layer7-protocol",
                  "label": "layer7-protocol",
                  "key": "cli-reference/ip/firewall/layer7-protocol"
                },
                {
                  "type": "category",
                  "label": "mangle",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/ip/firewall/mangle"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/ip/firewall/mangle/reset-counters-all",
                      "label": "reset-counters-all",
                      "key": "cli-reference/ip/firewall/mangle/reset-counters-all"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/ip/firewall/mangle/reset-counters",
                      "label": "reset-counters",
                      "key": "cli-reference/ip/firewall/mangle/reset-counters"
                    }
                  ],
                  "key": "cli-reference/ip/firewall/mangle"
                },
                {
                  "type": "category",
                  "label": "nat",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/ip/firewall/nat"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/ip/firewall/nat/reset-counters-all",
                      "label": "reset-counters-all",
                      "key": "cli-reference/ip/firewall/nat/reset-counters-all"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/ip/firewall/nat/reset-counters",
                      "label": "reset-counters",
                      "key": "cli-reference/ip/firewall/nat/reset-counters"
                    }
                  ],
                  "key": "cli-reference/ip/firewall/nat"
                },
                {
                  "type": "category",
                  "label": "raw",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/ip/firewall/raw"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/ip/firewall/raw/reset-counters-all",
                      "label": "reset-counters-all",
                      "key": "cli-reference/ip/firewall/raw/reset-counters-all"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/ip/firewall/raw/reset-counters",
                      "label": "reset-counters",
                      "key": "cli-reference/ip/firewall/raw/reset-counters"
                    }
                  ],
                  "key": "cli-reference/ip/firewall/raw"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/ip/firewall/service-port",
                  "label": "service-port",
                  "key": "cli-reference/ip/firewall/service-port"
                }
              ],
              "key": "cli-reference/ip/firewall"
            },
            {
              "type": "category",
              "label": "hotspot",
              "link": {
                "type": "doc",
                "id": "cli-reference/ip/hotspot"
              },
              "items": [
                {
                  "type": "category",
                  "label": "active",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/ip/hotspot/active"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/ip/hotspot/active/login",
                      "label": "login",
                      "key": "cli-reference/ip/hotspot/active/login"
                    }
                  ],
                  "key": "cli-reference/ip/hotspot/active"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/ip/hotspot/cookie",
                  "label": "cookie",
                  "key": "cli-reference/ip/hotspot/cookie"
                },
                {
                  "type": "category",
                  "label": "host",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/ip/hotspot/host"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/ip/hotspot/host/make-binding",
                      "label": "make-binding",
                      "key": "cli-reference/ip/hotspot/host/make-binding"
                    }
                  ],
                  "key": "cli-reference/ip/hotspot/host"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/ip/hotspot/ip-binding",
                  "label": "ip-binding",
                  "key": "cli-reference/ip/hotspot/ip-binding"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/ip/hotspot/profile",
                  "label": "profile",
                  "key": "cli-reference/ip/hotspot/profile"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/ip/hotspot/reset-html",
                  "label": "reset-html",
                  "key": "cli-reference/ip/hotspot/reset-html"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/ip/hotspot/service-port",
                  "label": "service-port",
                  "key": "cli-reference/ip/hotspot/service-port"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/ip/hotspot/setup",
                  "label": "setup",
                  "key": "cli-reference/ip/hotspot/setup"
                },
                {
                  "type": "category",
                  "label": "user",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/ip/hotspot/user"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/ip/hotspot/user/profile",
                      "label": "profile",
                      "key": "cli-reference/ip/hotspot/user/profile"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/ip/hotspot/user/reset-counters",
                      "label": "reset-counters",
                      "key": "cli-reference/ip/hotspot/user/reset-counters"
                    }
                  ],
                  "key": "cli-reference/ip/hotspot/user"
                },
                {
                  "type": "category",
                  "label": "walled-garden",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/ip/hotspot/walled-garden"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/ip/hotspot/walled-garden/ip",
                      "label": "ip",
                      "key": "cli-reference/ip/hotspot/walled-garden/ip"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/ip/hotspot/walled-garden/reset-counters-all",
                      "label": "reset-counters-all",
                      "key": "cli-reference/ip/hotspot/walled-garden/reset-counters-all"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/ip/hotspot/walled-garden/reset-counters",
                      "label": "reset-counters",
                      "key": "cli-reference/ip/hotspot/walled-garden/reset-counters"
                    }
                  ],
                  "key": "cli-reference/ip/hotspot/walled-garden"
                }
              ],
              "key": "cli-reference/ip/hotspot"
            },
            {
              "type": "category",
              "label": "ipsec",
              "items": [
                {
                  "type": "category",
                  "label": "active-peers",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/ip/ipsec/active-peers"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/ip/ipsec/active-peers/kill-connections",
                      "label": "kill-connections",
                      "key": "cli-reference/ip/ipsec/active-peers/kill-connections"
                    }
                  ],
                  "key": "cli-reference/ip/ipsec/active-peers"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/ip/ipsec/identity",
                  "label": "identity",
                  "key": "cli-reference/ip/ipsec/identity"
                },
                {
                  "type": "category",
                  "label": "installed-sa",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/ip/ipsec/installed-sa"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/ip/ipsec/installed-sa/flush",
                      "label": "flush",
                      "key": "cli-reference/ip/ipsec/installed-sa/flush"
                    }
                  ],
                  "key": "cli-reference/ip/ipsec/installed-sa"
                },
                {
                  "type": "category",
                  "label": "key",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/ip/ipsec/key"
                  },
                  "items": [
                    {
                      "type": "category",
                      "label": "psk",
                      "link": {
                        "type": "doc",
                        "id": "cli-reference/ip/ipsec/key/psk"
                      },
                      "items": [
                        {
                          "type": "doc",
                          "id": "cli-reference/ip/ipsec/key/psk/generate",
                          "label": "generate",
                          "key": "cli-reference/ip/ipsec/key/psk/generate"
                        }
                      ],
                      "key": "cli-reference/ip/ipsec/key/psk"
                    },
                    {
                      "type": "category",
                      "label": "rsa",
                      "link": {
                        "type": "doc",
                        "id": "cli-reference/ip/ipsec/key/rsa"
                      },
                      "items": [
                        {
                          "type": "doc",
                          "id": "cli-reference/ip/ipsec/key/rsa/export-pub-key",
                          "label": "export-pub-key",
                          "key": "cli-reference/ip/ipsec/key/rsa/export-pub-key"
                        },
                        {
                          "type": "doc",
                          "id": "cli-reference/ip/ipsec/key/rsa/generate-key",
                          "label": "generate-key",
                          "key": "cli-reference/ip/ipsec/key/rsa/generate-key"
                        },
                        {
                          "type": "doc",
                          "id": "cli-reference/ip/ipsec/key/rsa/import",
                          "label": "import",
                          "key": "cli-reference/ip/ipsec/key/rsa/import"
                        }
                      ],
                      "key": "cli-reference/ip/ipsec/key/rsa"
                    }
                  ],
                  "key": "cli-reference/ip/ipsec/key"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/ip/ipsec/mode-config",
                  "label": "mode-config",
                  "key": "cli-reference/ip/ipsec/mode-config"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/ip/ipsec/peer",
                  "label": "peer",
                  "key": "cli-reference/ip/ipsec/peer"
                },
                {
                  "type": "category",
                  "label": "policy",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/ip/ipsec/policy"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/ip/ipsec/policy/group",
                      "label": "group",
                      "key": "cli-reference/ip/ipsec/policy/group"
                    }
                  ],
                  "key": "cli-reference/ip/ipsec/policy"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/ip/ipsec/profile",
                  "label": "profile",
                  "key": "cli-reference/ip/ipsec/profile"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/ip/ipsec/proposal",
                  "label": "proposal",
                  "key": "cli-reference/ip/ipsec/proposal"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/ip/ipsec/settings",
                  "label": "settings",
                  "key": "cli-reference/ip/ipsec/settings"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/ip/ipsec/statistics",
                  "label": "statistics",
                  "key": "cli-reference/ip/ipsec/statistics"
                }
              ],
              "key": "cli-reference/ip/ipsec"
            },
            {
              "type": "category",
              "label": "kid-control",
              "link": {
                "type": "doc",
                "id": "cli-reference/ip/kid-control"
              },
              "items": [
                {
                  "type": "category",
                  "label": "device",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/ip/kid-control/device"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/ip/kid-control/device/reset-counters",
                      "label": "reset-counters",
                      "key": "cli-reference/ip/kid-control/device/reset-counters"
                    }
                  ],
                  "key": "cli-reference/ip/kid-control/device"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/ip/kid-control/pause",
                  "label": "pause",
                  "key": "cli-reference/ip/kid-control/pause"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/ip/kid-control/resume",
                  "label": "resume",
                  "key": "cli-reference/ip/kid-control/resume"
                }
              ],
              "key": "cli-reference/ip/kid-control"
            },
            {
              "type": "category",
              "label": "media",
              "link": {
                "type": "doc",
                "id": "cli-reference/ip/media"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/ip/media/settings",
                  "label": "settings",
                  "key": "cli-reference/ip/media/settings"
                }
              ],
              "key": "cli-reference/ip/media"
            },
            {
              "type": "category",
              "label": "nat-pmp",
              "link": {
                "type": "doc",
                "id": "cli-reference/ip/nat-pmp"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/ip/nat-pmp/interfaces",
                  "label": "interfaces",
                  "key": "cli-reference/ip/nat-pmp/interfaces"
                }
              ],
              "key": "cli-reference/ip/nat-pmp"
            },
            {
              "type": "category",
              "label": "neighbor",
              "link": {
                "type": "doc",
                "id": "cli-reference/ip/neighbor"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/ip/neighbor/discovery-settings",
                  "label": "discovery-settings",
                  "key": "cli-reference/ip/neighbor/discovery-settings"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/ip/neighbor/lldp",
                  "label": "lldp",
                  "key": "cli-reference/ip/neighbor/lldp"
                }
              ],
              "key": "cli-reference/ip/neighbor"
            },
            {
              "type": "doc",
              "id": "cli-reference/ip/packing",
              "label": "packing",
              "key": "cli-reference/ip/packing"
            },
            {
              "type": "category",
              "label": "pool",
              "link": {
                "type": "doc",
                "id": "cli-reference/ip/pool"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/ip/pool/used",
                  "label": "used",
                  "key": "cli-reference/ip/pool/used"
                }
              ],
              "key": "cli-reference/ip/pool"
            },
            {
              "type": "category",
              "label": "proxy",
              "link": {
                "type": "doc",
                "id": "cli-reference/ip/proxy"
              },
              "items": [
                {
                  "type": "category",
                  "label": "access",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/ip/proxy/access"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/ip/proxy/access/reset-counters-all",
                      "label": "reset-counters-all",
                      "key": "cli-reference/ip/proxy/access/reset-counters-all"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/ip/proxy/access/reset-counters",
                      "label": "reset-counters",
                      "key": "cli-reference/ip/proxy/access/reset-counters"
                    }
                  ],
                  "key": "cli-reference/ip/proxy/access"
                },
                {
                  "type": "category",
                  "label": "cache",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/ip/proxy/cache"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/ip/proxy/cache/reset-counters-all",
                      "label": "reset-counters-all",
                      "key": "cli-reference/ip/proxy/cache/reset-counters-all"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/ip/proxy/cache/reset-counters",
                      "label": "reset-counters",
                      "key": "cli-reference/ip/proxy/cache/reset-counters"
                    }
                  ],
                  "key": "cli-reference/ip/proxy/cache"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/ip/proxy/cache-contents",
                  "label": "cache-contents",
                  "key": "cli-reference/ip/proxy/cache-contents"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/ip/proxy/clear-cache",
                  "label": "clear-cache",
                  "key": "cli-reference/ip/proxy/clear-cache"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/ip/proxy/connections",
                  "label": "connections",
                  "key": "cli-reference/ip/proxy/connections"
                },
                {
                  "type": "category",
                  "label": "direct",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/ip/proxy/direct"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/ip/proxy/direct/reset-counters-all",
                      "label": "reset-counters-all",
                      "key": "cli-reference/ip/proxy/direct/reset-counters-all"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/ip/proxy/direct/reset-counters",
                      "label": "reset-counters",
                      "key": "cli-reference/ip/proxy/direct/reset-counters"
                    }
                  ],
                  "key": "cli-reference/ip/proxy/direct"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/ip/proxy/inserts",
                  "label": "inserts",
                  "key": "cli-reference/ip/proxy/inserts"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/ip/proxy/lookups",
                  "label": "lookups",
                  "key": "cli-reference/ip/proxy/lookups"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/ip/proxy/monitor",
                  "label": "monitor",
                  "key": "cli-reference/ip/proxy/monitor"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/ip/proxy/refreshes",
                  "label": "refreshes",
                  "key": "cli-reference/ip/proxy/refreshes"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/ip/proxy/reset-html",
                  "label": "reset-html",
                  "key": "cli-reference/ip/proxy/reset-html"
                }
              ],
              "key": "cli-reference/ip/proxy"
            },
            {
              "type": "doc",
              "id": "cli-reference/ip/reverse-proxy",
              "label": "reverse-proxy",
              "key": "cli-reference/ip/reverse-proxy"
            },
            {
              "type": "category",
              "label": "route",
              "link": {
                "type": "doc",
                "id": "cli-reference/ip/route"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/ip/route/check",
                  "label": "check",
                  "key": "cli-reference/ip/route/check"
                }
              ],
              "key": "cli-reference/ip/route"
            },
            {
              "type": "category",
              "label": "service",
              "link": {
                "type": "doc",
                "id": "cli-reference/ip/service"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/ip/service/webserver",
                  "label": "webserver",
                  "key": "cli-reference/ip/service/webserver"
                }
              ],
              "key": "cli-reference/ip/service"
            },
            {
              "type": "doc",
              "id": "cli-reference/ip/settings",
              "label": "settings",
              "key": "cli-reference/ip/settings"
            },
            {
              "type": "category",
              "label": "smb",
              "link": {
                "type": "doc",
                "id": "cli-reference/ip/smb"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/ip/smb/shares",
                  "label": "shares",
                  "key": "cli-reference/ip/smb/shares"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/ip/smb/users",
                  "label": "users",
                  "key": "cli-reference/ip/smb/users"
                }
              ],
              "key": "cli-reference/ip/smb"
            },
            {
              "type": "category",
              "label": "socks",
              "link": {
                "type": "doc",
                "id": "cli-reference/ip/socks"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/ip/socks/access",
                  "label": "access",
                  "key": "cli-reference/ip/socks/access"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/ip/socks/connections",
                  "label": "connections",
                  "key": "cli-reference/ip/socks/connections"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/ip/socks/users",
                  "label": "users",
                  "key": "cli-reference/ip/socks/users"
                }
              ],
              "key": "cli-reference/ip/socks"
            },
            {
              "type": "doc",
              "id": "cli-reference/ip/socksify",
              "label": "socksify",
              "key": "cli-reference/ip/socksify"
            },
            {
              "type": "category",
              "label": "ssh",
              "link": {
                "type": "doc",
                "id": "cli-reference/ip/ssh"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/ip/ssh/export-host-key",
                  "label": "export-host-key",
                  "key": "cli-reference/ip/ssh/export-host-key"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/ip/ssh/import-host-key",
                  "label": "import-host-key",
                  "key": "cli-reference/ip/ssh/import-host-key"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/ip/ssh/known-hosts",
                  "label": "known-hosts",
                  "key": "cli-reference/ip/ssh/known-hosts"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/ip/ssh/regenerate-host-key",
                  "label": "regenerate-host-key",
                  "key": "cli-reference/ip/ssh/regenerate-host-key"
                }
              ],
              "key": "cli-reference/ip/ssh"
            },
            {
              "type": "category",
              "label": "tftp",
              "link": {
                "type": "doc",
                "id": "cli-reference/ip/tftp"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/ip/tftp/settings",
                  "label": "settings",
                  "key": "cli-reference/ip/tftp/settings"
                }
              ],
              "key": "cli-reference/ip/tftp"
            },
            {
              "type": "category",
              "label": "traffic-flow",
              "link": {
                "type": "doc",
                "id": "cli-reference/ip/traffic-flow"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/ip/traffic-flow/ipfix",
                  "label": "ipfix",
                  "key": "cli-reference/ip/traffic-flow/ipfix"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/ip/traffic-flow/monitor",
                  "label": "monitor",
                  "key": "cli-reference/ip/traffic-flow/monitor"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/ip/traffic-flow/target",
                  "label": "target",
                  "key": "cli-reference/ip/traffic-flow/target"
                }
              ],
              "key": "cli-reference/ip/traffic-flow"
            },
            {
              "type": "category",
              "label": "upnp",
              "link": {
                "type": "doc",
                "id": "cli-reference/ip/upnp"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/ip/upnp/interfaces",
                  "label": "interfaces",
                  "key": "cli-reference/ip/upnp/interfaces"
                }
              ],
              "key": "cli-reference/ip/upnp"
            },
            {
              "type": "doc",
              "id": "cli-reference/ip/vrf",
              "label": "vrf",
              "key": "cli-reference/ip/vrf"
            }
          ],
          "key": "cli-reference/ip"
        },
        {
          "type": "category",
          "label": "ipv6",
          "items": [
            {
              "type": "doc",
              "id": "cli-reference/ipv6/address",
              "label": "address",
              "key": "cli-reference/ipv6/address"
            },
            {
              "type": "category",
              "label": "dhcp-client",
              "link": {
                "type": "doc",
                "id": "cli-reference/ipv6/dhcp-client"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/ipv6/dhcp-client/option",
                  "label": "option",
                  "key": "cli-reference/ipv6/dhcp-client/option"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/ipv6/dhcp-client/release",
                  "label": "release",
                  "key": "cli-reference/ipv6/dhcp-client/release"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/ipv6/dhcp-client/renew",
                  "label": "renew",
                  "key": "cli-reference/ipv6/dhcp-client/renew"
                }
              ],
              "key": "cli-reference/ipv6/dhcp-client"
            },
            {
              "type": "category",
              "label": "dhcp-relay",
              "link": {
                "type": "doc",
                "id": "cli-reference/ipv6/dhcp-relay"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/ipv6/dhcp-relay/monitor",
                  "label": "monitor",
                  "key": "cli-reference/ipv6/dhcp-relay/monitor"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/ipv6/dhcp-relay/option",
                  "label": "option",
                  "key": "cli-reference/ipv6/dhcp-relay/option"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/ipv6/dhcp-relay/reset-counters",
                  "label": "reset-counters",
                  "key": "cli-reference/ipv6/dhcp-relay/reset-counters"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/ipv6/dhcp-relay/routes",
                  "label": "routes",
                  "key": "cli-reference/ipv6/dhcp-relay/routes"
                }
              ],
              "key": "cli-reference/ipv6/dhcp-relay"
            },
            {
              "type": "category",
              "label": "dhcp-server",
              "link": {
                "type": "doc",
                "id": "cli-reference/ipv6/dhcp-server"
              },
              "items": [
                {
                  "type": "category",
                  "label": "binding",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/ipv6/dhcp-server/binding"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/ipv6/dhcp-server/binding/make-static",
                      "label": "make-static",
                      "key": "cli-reference/ipv6/dhcp-server/binding/make-static"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/ipv6/dhcp-server/binding/send-reconfigure",
                      "label": "send-reconfigure",
                      "key": "cli-reference/ipv6/dhcp-server/binding/send-reconfigure"
                    }
                  ],
                  "key": "cli-reference/ipv6/dhcp-server/binding"
                },
                {
                  "type": "category",
                  "label": "option",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/ipv6/dhcp-server/option"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/ipv6/dhcp-server/option/sets",
                      "label": "sets",
                      "key": "cli-reference/ipv6/dhcp-server/option/sets"
                    }
                  ],
                  "key": "cli-reference/ipv6/dhcp-server/option"
                }
              ],
              "key": "cli-reference/ipv6/dhcp-server"
            },
            {
              "type": "category",
              "label": "firewall",
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/ipv6/firewall/address-list",
                  "label": "address-list",
                  "key": "cli-reference/ipv6/firewall/address-list"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/ipv6/firewall/connection",
                  "label": "connection",
                  "key": "cli-reference/ipv6/firewall/connection"
                },
                {
                  "type": "category",
                  "label": "filter",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/ipv6/firewall/filter"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/ipv6/firewall/filter/reset-counters-all",
                      "label": "reset-counters-all",
                      "key": "cli-reference/ipv6/firewall/filter/reset-counters-all"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/ipv6/firewall/filter/reset-counters",
                      "label": "reset-counters",
                      "key": "cli-reference/ipv6/firewall/filter/reset-counters"
                    }
                  ],
                  "key": "cli-reference/ipv6/firewall/filter"
                },
                {
                  "type": "category",
                  "label": "mangle",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/ipv6/firewall/mangle"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/ipv6/firewall/mangle/reset-counters-all",
                      "label": "reset-counters-all",
                      "key": "cli-reference/ipv6/firewall/mangle/reset-counters-all"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/ipv6/firewall/mangle/reset-counters",
                      "label": "reset-counters",
                      "key": "cli-reference/ipv6/firewall/mangle/reset-counters"
                    }
                  ],
                  "key": "cli-reference/ipv6/firewall/mangle"
                },
                {
                  "type": "category",
                  "label": "nat",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/ipv6/firewall/nat"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/ipv6/firewall/nat/reset-counters-all",
                      "label": "reset-counters-all",
                      "key": "cli-reference/ipv6/firewall/nat/reset-counters-all"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/ipv6/firewall/nat/reset-counters",
                      "label": "reset-counters",
                      "key": "cli-reference/ipv6/firewall/nat/reset-counters"
                    }
                  ],
                  "key": "cli-reference/ipv6/firewall/nat"
                },
                {
                  "type": "category",
                  "label": "raw",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/ipv6/firewall/raw"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/ipv6/firewall/raw/reset-counters-all",
                      "label": "reset-counters-all",
                      "key": "cli-reference/ipv6/firewall/raw/reset-counters-all"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/ipv6/firewall/raw/reset-counters",
                      "label": "reset-counters",
                      "key": "cli-reference/ipv6/firewall/raw/reset-counters"
                    }
                  ],
                  "key": "cli-reference/ipv6/firewall/raw"
                }
              ],
              "key": "cli-reference/ipv6/firewall"
            },
            {
              "type": "category",
              "label": "nd",
              "link": {
                "type": "doc",
                "id": "cli-reference/ipv6/nd"
              },
              "items": [
                {
                  "type": "category",
                  "label": "prefix",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/ipv6/nd/prefix"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/ipv6/nd/prefix/default",
                      "label": "default",
                      "key": "cli-reference/ipv6/nd/prefix/default"
                    }
                  ],
                  "key": "cli-reference/ipv6/nd/prefix"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/ipv6/nd/proxy",
                  "label": "proxy",
                  "key": "cli-reference/ipv6/nd/proxy"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/ipv6/nd/settings",
                  "label": "settings",
                  "key": "cli-reference/ipv6/nd/settings"
                }
              ],
              "key": "cli-reference/ipv6/nd"
            },
            {
              "type": "doc",
              "id": "cli-reference/ipv6/neighbor",
              "label": "neighbor",
              "key": "cli-reference/ipv6/neighbor"
            },
            {
              "type": "category",
              "label": "pool",
              "link": {
                "type": "doc",
                "id": "cli-reference/ipv6/pool"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/ipv6/pool/used",
                  "label": "used",
                  "key": "cli-reference/ipv6/pool/used"
                }
              ],
              "key": "cli-reference/ipv6/pool"
            },
            {
              "type": "doc",
              "id": "cli-reference/ipv6/route",
              "label": "route",
              "key": "cli-reference/ipv6/route"
            },
            {
              "type": "doc",
              "id": "cli-reference/ipv6/settings",
              "label": "settings",
              "key": "cli-reference/ipv6/settings"
            }
          ],
          "key": "cli-reference/ipv6"
        },
        {
          "type": "category",
          "label": "lcd",
          "link": {
            "type": "doc",
            "id": "cli-reference/lcd"
          },
          "items": [
            {
              "type": "doc",
              "id": "cli-reference/lcd/backlight",
              "label": "backlight",
              "key": "cli-reference/lcd/backlight"
            },
            {
              "type": "category",
              "label": "interface",
              "link": {
                "type": "doc",
                "id": "cli-reference/lcd/interface"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/lcd/interface/default-wireless",
                  "label": "default-wireless",
                  "key": "cli-reference/lcd/interface/default-wireless"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/lcd/interface/display",
                  "label": "display",
                  "key": "cli-reference/lcd/interface/display"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/lcd/interface/pages",
                  "label": "pages",
                  "key": "cli-reference/lcd/interface/pages"
                }
              ],
              "key": "cli-reference/lcd/interface"
            },
            {
              "type": "doc",
              "id": "cli-reference/lcd/pin",
              "label": "pin",
              "key": "cli-reference/lcd/pin"
            },
            {
              "type": "doc",
              "id": "cli-reference/lcd/recalibrate",
              "label": "recalibrate",
              "key": "cli-reference/lcd/recalibrate"
            },
            {
              "type": "doc",
              "id": "cli-reference/lcd/screen",
              "label": "screen",
              "key": "cli-reference/lcd/screen"
            },
            {
              "type": "doc",
              "id": "cli-reference/lcd/show",
              "label": "show",
              "key": "cli-reference/lcd/show"
            },
            {
              "type": "doc",
              "id": "cli-reference/lcd/take-screenshot",
              "label": "take-screenshot",
              "key": "cli-reference/lcd/take-screenshot"
            }
          ],
          "key": "cli-reference/lcd"
        },
        {
          "type": "doc",
          "id": "cli-reference/log",
          "label": "log",
          "key": "cli-reference/log"
        },
        {
          "type": "category",
          "label": "mpls",
          "items": [
            {
              "type": "doc",
              "id": "cli-reference/mpls/forwarding-table",
              "label": "forwarding-table",
              "key": "cli-reference/mpls/forwarding-table"
            },
            {
              "type": "doc",
              "id": "cli-reference/mpls/interface",
              "label": "interface",
              "key": "cli-reference/mpls/interface"
            },
            {
              "type": "category",
              "label": "ldp",
              "link": {
                "type": "doc",
                "id": "cli-reference/mpls/ldp"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/mpls/ldp/accept-filter",
                  "label": "accept-filter",
                  "key": "cli-reference/mpls/ldp/accept-filter"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/mpls/ldp/advertise-filter",
                  "label": "advertise-filter",
                  "key": "cli-reference/mpls/ldp/advertise-filter"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/mpls/ldp/interface",
                  "label": "interface",
                  "key": "cli-reference/mpls/ldp/interface"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/mpls/ldp/local-mapping",
                  "label": "local-mapping",
                  "key": "cli-reference/mpls/ldp/local-mapping"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/mpls/ldp/neighbor",
                  "label": "neighbor",
                  "key": "cli-reference/mpls/ldp/neighbor"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/mpls/ldp/remote-mapping",
                  "label": "remote-mapping",
                  "key": "cli-reference/mpls/ldp/remote-mapping"
                }
              ],
              "key": "cli-reference/mpls/ldp"
            },
            {
              "type": "category",
              "label": "mangle",
              "link": {
                "type": "doc",
                "id": "cli-reference/mpls/mangle"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/mpls/mangle/reset-counters-all",
                  "label": "reset-counters-all",
                  "key": "cli-reference/mpls/mangle/reset-counters-all"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/mpls/mangle/reset-counters",
                  "label": "reset-counters",
                  "key": "cli-reference/mpls/mangle/reset-counters"
                }
              ],
              "key": "cli-reference/mpls/mangle"
            },
            {
              "type": "doc",
              "id": "cli-reference/mpls/settings",
              "label": "settings",
              "key": "cli-reference/mpls/settings"
            },
            {
              "type": "category",
              "label": "traffic-eng",
              "link": {
                "type": "doc",
                "id": "cli-reference/mpls/traffic-eng"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/mpls/traffic-eng/flow",
                  "label": "flow",
                  "key": "cli-reference/mpls/traffic-eng/flow"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/mpls/traffic-eng/interface",
                  "label": "interface",
                  "key": "cli-reference/mpls/traffic-eng/interface"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/mpls/traffic-eng/path",
                  "label": "path",
                  "key": "cli-reference/mpls/traffic-eng/path"
                },
                {
                  "type": "category",
                  "label": "tunnel",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/mpls/traffic-eng/tunnel"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/mpls/traffic-eng/tunnel/reoptimize",
                      "label": "reoptimize",
                      "key": "cli-reference/mpls/traffic-eng/tunnel/reoptimize"
                    }
                  ],
                  "key": "cli-reference/mpls/traffic-eng/tunnel"
                }
              ],
              "key": "cli-reference/mpls/traffic-eng"
            }
          ],
          "key": "cli-reference/mpls"
        },
        {
          "type": "category",
          "label": "openflow",
          "link": {
            "type": "doc",
            "id": "cli-reference/openflow"
          },
          "items": [
            {
              "type": "doc",
              "id": "cli-reference/openflow/flow",
              "label": "flow",
              "key": "cli-reference/openflow/flow"
            },
            {
              "type": "doc",
              "id": "cli-reference/openflow/group",
              "label": "group",
              "key": "cli-reference/openflow/group"
            },
            {
              "type": "doc",
              "id": "cli-reference/openflow/meter",
              "label": "meter",
              "key": "cli-reference/openflow/meter"
            },
            {
              "type": "doc",
              "id": "cli-reference/openflow/port",
              "label": "port",
              "key": "cli-reference/openflow/port"
            }
          ],
          "key": "cli-reference/openflow"
        },
        {
          "type": "category",
          "label": "partitions",
          "link": {
            "type": "doc",
            "id": "cli-reference/partitions"
          },
          "items": [
            {
              "type": "doc",
              "id": "cli-reference/partitions/activate",
              "label": "activate",
              "key": "cli-reference/partitions/activate"
            },
            {
              "type": "doc",
              "id": "cli-reference/partitions/copy-to",
              "label": "copy-to",
              "key": "cli-reference/partitions/copy-to"
            },
            {
              "type": "doc",
              "id": "cli-reference/partitions/repartition",
              "label": "repartition",
              "key": "cli-reference/partitions/repartition"
            },
            {
              "type": "doc",
              "id": "cli-reference/partitions/restore-config-from",
              "label": "restore-config-from",
              "key": "cli-reference/partitions/restore-config-from"
            },
            {
              "type": "doc",
              "id": "cli-reference/partitions/save-config-to",
              "label": "save-config-to",
              "key": "cli-reference/partitions/save-config-to"
            }
          ],
          "key": "cli-reference/partitions"
        },
        {
          "type": "doc",
          "id": "cli-reference/password",
          "label": "password",
          "key": "cli-reference/password"
        },
        {
          "type": "category",
          "label": "port",
          "link": {
            "type": "doc",
            "id": "cli-reference/port"
          },
          "items": [
            {
              "type": "doc",
              "id": "cli-reference/port/remote-access",
              "label": "remote-access",
              "key": "cli-reference/port/remote-access"
            }
          ],
          "key": "cli-reference/port"
        },
        {
          "type": "category",
          "label": "ppp",
          "items": [
            {
              "type": "doc",
              "id": "cli-reference/ppp/aaa",
              "label": "aaa",
              "key": "cli-reference/ppp/aaa"
            },
            {
              "type": "doc",
              "id": "cli-reference/ppp/active",
              "label": "active",
              "key": "cli-reference/ppp/active"
            },
            {
              "type": "doc",
              "id": "cli-reference/ppp/l2tp-secret",
              "label": "l2tp-secret",
              "key": "cli-reference/ppp/l2tp-secret"
            },
            {
              "type": "doc",
              "id": "cli-reference/ppp/profile",
              "label": "profile",
              "key": "cli-reference/ppp/profile"
            },
            {
              "type": "doc",
              "id": "cli-reference/ppp/secret",
              "label": "secret",
              "key": "cli-reference/ppp/secret"
            }
          ],
          "key": "cli-reference/ppp"
        },
        {
          "type": "category",
          "label": "queue",
          "items": [
            {
              "type": "doc",
              "id": "cli-reference/queue/interface",
              "label": "interface",
              "key": "cli-reference/queue/interface"
            },
            {
              "type": "doc",
              "id": "cli-reference/queue/monitor",
              "label": "monitor",
              "key": "cli-reference/queue/monitor"
            },
            {
              "type": "category",
              "label": "simple",
              "link": {
                "type": "doc",
                "id": "cli-reference/queue/simple"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/queue/simple/reset-counters-all",
                  "label": "reset-counters-all",
                  "key": "cli-reference/queue/simple/reset-counters-all"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/queue/simple/reset-counters",
                  "label": "reset-counters",
                  "key": "cli-reference/queue/simple/reset-counters"
                }
              ],
              "key": "cli-reference/queue/simple"
            },
            {
              "type": "category",
              "label": "tree",
              "link": {
                "type": "doc",
                "id": "cli-reference/queue/tree"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/queue/tree/reset-counters-all",
                  "label": "reset-counters-all",
                  "key": "cli-reference/queue/tree/reset-counters-all"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/queue/tree/reset-counters",
                  "label": "reset-counters",
                  "key": "cli-reference/queue/tree/reset-counters"
                }
              ],
              "key": "cli-reference/queue/tree"
            },
            {
              "type": "doc",
              "id": "cli-reference/queue/type",
              "label": "type",
              "key": "cli-reference/queue/type"
            }
          ],
          "key": "cli-reference/queue"
        },
        {
          "type": "doc",
          "id": "cli-reference/quit",
          "label": "quit",
          "key": "cli-reference/quit"
        },
        {
          "type": "category",
          "label": "radius",
          "link": {
            "type": "doc",
            "id": "cli-reference/radius"
          },
          "items": [
            {
              "type": "category",
              "label": "incoming",
              "link": {
                "type": "doc",
                "id": "cli-reference/radius/incoming"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/radius/incoming/monitor",
                  "label": "monitor",
                  "key": "cli-reference/radius/incoming/monitor"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/radius/incoming/reset-counters",
                  "label": "reset-counters",
                  "key": "cli-reference/radius/incoming/reset-counters"
                }
              ],
              "key": "cli-reference/radius/incoming"
            },
            {
              "type": "doc",
              "id": "cli-reference/radius/monitor",
              "label": "monitor",
              "key": "cli-reference/radius/monitor"
            },
            {
              "type": "doc",
              "id": "cli-reference/radius/reset-counters",
              "label": "reset-counters",
              "key": "cli-reference/radius/reset-counters"
            }
          ],
          "key": "cli-reference/radius"
        },
        {
          "type": "doc",
          "id": "cli-reference/redo",
          "label": "redo",
          "key": "cli-reference/redo"
        },
        {
          "type": "category",
          "label": "root",
          "items": [
            {
              "type": "doc",
              "id": "cli-reference/root/terminal",
              "label": "terminal",
              "key": "cli-reference/root/terminal"
            }
          ],
          "key": "cli-reference/root"
        },
        {
          "type": "category",
          "label": "routing",
          "items": [
            {
              "type": "category",
              "label": "bfd",
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/routing/bfd/authentication",
                  "label": "authentication",
                  "key": "cli-reference/routing/bfd/authentication"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/routing/bfd/configuration",
                  "label": "configuration",
                  "key": "cli-reference/routing/bfd/configuration"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/routing/bfd/session",
                  "label": "session",
                  "key": "cli-reference/routing/bfd/session"
                }
              ],
              "key": "cli-reference/routing/bfd"
            },
            {
              "type": "category",
              "label": "bgp",
              "link": {
                "type": "doc",
                "id": "cli-reference/routing/bgp"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/routing/bgp/advertisements",
                  "label": "advertisements",
                  "key": "cli-reference/routing/bgp/advertisements"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/routing/bgp/connection",
                  "label": "connection",
                  "key": "cli-reference/routing/bgp/connection"
                },
                {
                  "type": "category",
                  "label": "evpn",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/routing/bgp/evpn"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/routing/bgp/evpn/esi",
                      "label": "esi",
                      "key": "cli-reference/routing/bgp/evpn/esi"
                    }
                  ],
                  "key": "cli-reference/routing/bgp/evpn"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/routing/bgp/instance",
                  "label": "instance",
                  "key": "cli-reference/routing/bgp/instance"
                },
                {
                  "type": "category",
                  "label": "session",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/routing/bgp/session"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/routing/bgp/session/clear",
                      "label": "clear",
                      "key": "cli-reference/routing/bgp/session/clear"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/routing/bgp/session/dump-saved-advertisements",
                      "label": "dump-saved-advertisements",
                      "key": "cli-reference/routing/bgp/session/dump-saved-advertisements"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/routing/bgp/session/refresh",
                      "label": "refresh",
                      "key": "cli-reference/routing/bgp/session/refresh"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/routing/bgp/session/resend",
                      "label": "resend",
                      "key": "cli-reference/routing/bgp/session/resend"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/routing/bgp/session/stop",
                      "label": "stop",
                      "key": "cli-reference/routing/bgp/session/stop"
                    }
                  ],
                  "key": "cli-reference/routing/bgp/session"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/routing/bgp/template",
                  "label": "template",
                  "key": "cli-reference/routing/bgp/template"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/routing/bgp/vpls",
                  "label": "vpls",
                  "key": "cli-reference/routing/bgp/vpls"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/routing/bgp/vpn",
                  "label": "vpn",
                  "key": "cli-reference/routing/bgp/vpn"
                }
              ],
              "key": "cli-reference/routing/bgp"
            },
            {
              "type": "doc",
              "id": "cli-reference/routing/discourse",
              "label": "discourse",
              "key": "cli-reference/routing/discourse"
            },
            {
              "type": "doc",
              "id": "cli-reference/routing/fantasy",
              "label": "fantasy",
              "key": "cli-reference/routing/fantasy"
            },
            {
              "type": "category",
              "label": "filter",
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/routing/filter/chain",
                  "label": "chain",
                  "key": "cli-reference/routing/filter/chain"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/routing/filter/community-ext-list",
                  "label": "community-ext-list",
                  "key": "cli-reference/routing/filter/community-ext-list"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/routing/filter/community-large-list",
                  "label": "community-large-list",
                  "key": "cli-reference/routing/filter/community-large-list"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/routing/filter/community-list",
                  "label": "community-list",
                  "key": "cli-reference/routing/filter/community-list"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/routing/filter/filter-wizard",
                  "label": "filter-wizard",
                  "key": "cli-reference/routing/filter/filter-wizard"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/routing/filter/num-list",
                  "label": "num-list",
                  "key": "cli-reference/routing/filter/num-list"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/routing/filter/rule",
                  "label": "rule",
                  "key": "cli-reference/routing/filter/rule"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/routing/filter/select-rule",
                  "label": "select-rule",
                  "key": "cli-reference/routing/filter/select-rule"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/routing/filter/sync",
                  "label": "sync",
                  "key": "cli-reference/routing/filter/sync"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/routing/filter/test-as-path-regexp",
                  "label": "test-as-path-regexp",
                  "key": "cli-reference/routing/filter/test-as-path-regexp"
                }
              ],
              "key": "cli-reference/routing/filter"
            },
            {
              "type": "doc",
              "id": "cli-reference/routing/gmp",
              "label": "gmp",
              "key": "cli-reference/routing/gmp"
            },
            {
              "type": "doc",
              "id": "cli-reference/routing/id",
              "label": "id",
              "key": "cli-reference/routing/id"
            },
            {
              "type": "category",
              "label": "igmp-proxy",
              "link": {
                "type": "doc",
                "id": "cli-reference/routing/igmp-proxy"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/routing/igmp-proxy/interface",
                  "label": "interface",
                  "key": "cli-reference/routing/igmp-proxy/interface"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/routing/igmp-proxy/mfc",
                  "label": "mfc",
                  "key": "cli-reference/routing/igmp-proxy/mfc"
                }
              ],
              "key": "cli-reference/routing/igmp-proxy"
            },
            {
              "type": "category",
              "label": "isis",
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/routing/isis/instance",
                  "label": "instance",
                  "key": "cli-reference/routing/isis/instance"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/routing/isis/interface-template",
                  "label": "interface-template",
                  "key": "cli-reference/routing/isis/interface-template"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/routing/isis/interface",
                  "label": "interface",
                  "key": "cli-reference/routing/isis/interface"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/routing/isis/lsp",
                  "label": "lsp",
                  "key": "cli-reference/routing/isis/lsp"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/routing/isis/neighbor",
                  "label": "neighbor",
                  "key": "cli-reference/routing/isis/neighbor"
                }
              ],
              "key": "cli-reference/routing/isis"
            },
            {
              "type": "category",
              "label": "nexthop",
              "link": {
                "type": "doc",
                "id": "cli-reference/routing/nexthop"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/routing/nexthop/dump-dot",
                  "label": "dump-dot",
                  "key": "cli-reference/routing/nexthop/dump-dot"
                }
              ],
              "key": "cli-reference/routing/nexthop"
            },
            {
              "type": "category",
              "label": "ospf",
              "items": [
                {
                  "type": "category",
                  "label": "area",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/routing/ospf/area"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/routing/ospf/area/range",
                      "label": "range",
                      "key": "cli-reference/routing/ospf/area/range"
                    }
                  ],
                  "key": "cli-reference/routing/ospf/area"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/routing/ospf/instance",
                  "label": "instance",
                  "key": "cli-reference/routing/ospf/instance"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/routing/ospf/interface-template",
                  "label": "interface-template",
                  "key": "cli-reference/routing/ospf/interface-template"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/routing/ospf/interface",
                  "label": "interface",
                  "key": "cli-reference/routing/ospf/interface"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/routing/ospf/lsa",
                  "label": "lsa",
                  "key": "cli-reference/routing/ospf/lsa"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/routing/ospf/neighbor",
                  "label": "neighbor",
                  "key": "cli-reference/routing/ospf/neighbor"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/routing/ospf/static-neighbor",
                  "label": "static-neighbor",
                  "key": "cli-reference/routing/ospf/static-neighbor"
                }
              ],
              "key": "cli-reference/routing/ospf"
            },
            {
              "type": "category",
              "label": "pimsm",
              "link": {
                "type": "doc",
                "id": "cli-reference/routing/pimsm"
              },
              "items": [
                {
                  "type": "category",
                  "label": "bsr",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/routing/pimsm/bsr"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/routing/pimsm/bsr/candidate",
                      "label": "candidate",
                      "key": "cli-reference/routing/pimsm/bsr/candidate"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/routing/pimsm/bsr/rp-candidate",
                      "label": "rp-candidate",
                      "key": "cli-reference/routing/pimsm/bsr/rp-candidate"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/routing/pimsm/bsr/rp-set",
                      "label": "rp-set",
                      "key": "cli-reference/routing/pimsm/bsr/rp-set"
                    }
                  ],
                  "key": "cli-reference/routing/pimsm/bsr"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/routing/pimsm/igmp-interface-template",
                  "label": "igmp-interface-template",
                  "key": "cli-reference/routing/pimsm/igmp-interface-template"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/routing/pimsm/instance",
                  "label": "instance",
                  "key": "cli-reference/routing/pimsm/instance"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/routing/pimsm/interface-template",
                  "label": "interface-template",
                  "key": "cli-reference/routing/pimsm/interface-template"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/routing/pimsm/interface",
                  "label": "interface",
                  "key": "cli-reference/routing/pimsm/interface"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/routing/pimsm/neighbor",
                  "label": "neighbor",
                  "key": "cli-reference/routing/pimsm/neighbor"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/routing/pimsm/static-rp",
                  "label": "static-rp",
                  "key": "cli-reference/routing/pimsm/static-rp"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/routing/pimsm/uib-g",
                  "label": "uib-g",
                  "key": "cli-reference/routing/pimsm/uib-g"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/routing/pimsm/uib-sg",
                  "label": "uib-sg",
                  "key": "cli-reference/routing/pimsm/uib-sg"
                }
              ],
              "key": "cli-reference/routing/pimsm"
            },
            {
              "type": "category",
              "label": "rip",
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/routing/rip/instance",
                  "label": "instance",
                  "key": "cli-reference/routing/rip/instance"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/routing/rip/interface-template",
                  "label": "interface-template",
                  "key": "cli-reference/routing/rip/interface-template"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/routing/rip/interface",
                  "label": "interface",
                  "key": "cli-reference/routing/rip/interface"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/routing/rip/keys",
                  "label": "keys",
                  "key": "cli-reference/routing/rip/keys"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/routing/rip/neighbor",
                  "label": "neighbor",
                  "key": "cli-reference/routing/rip/neighbor"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/routing/rip/static-neighbor",
                  "label": "static-neighbor",
                  "key": "cli-reference/routing/rip/static-neighbor"
                }
              ],
              "key": "cli-reference/routing/rip"
            },
            {
              "type": "doc",
              "id": "cli-reference/routing/route",
              "label": "route",
              "key": "cli-reference/routing/route"
            },
            {
              "type": "category",
              "label": "rpki",
              "link": {
                "type": "doc",
                "id": "cli-reference/routing/rpki"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/routing/rpki/rpki-check",
                  "label": "rpki-check",
                  "key": "cli-reference/routing/rpki/rpki-check"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/routing/rpki/rpki-query",
                  "label": "rpki-query",
                  "key": "cli-reference/routing/rpki/rpki-query"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/routing/rpki/session",
                  "label": "session",
                  "key": "cli-reference/routing/rpki/session"
                }
              ],
              "key": "cli-reference/routing/rpki"
            },
            {
              "type": "doc",
              "id": "cli-reference/routing/rule",
              "label": "rule",
              "key": "cli-reference/routing/rule"
            },
            {
              "type": "doc",
              "id": "cli-reference/routing/settings",
              "label": "settings",
              "key": "cli-reference/routing/settings"
            },
            {
              "type": "category",
              "label": "stats",
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/routing/stats/memory",
                  "label": "memory",
                  "key": "cli-reference/routing/stats/memory"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/routing/stats/origin",
                  "label": "origin",
                  "key": "cli-reference/routing/stats/origin"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/routing/stats/pcap",
                  "label": "pcap",
                  "key": "cli-reference/routing/stats/pcap"
                },
                {
                  "type": "category",
                  "label": "process",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/routing/stats/process"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/routing/stats/process/kill",
                      "label": "kill",
                      "key": "cli-reference/routing/stats/process/kill"
                    }
                  ],
                  "key": "cli-reference/routing/stats/process"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/routing/stats/step",
                  "label": "step",
                  "key": "cli-reference/routing/stats/step"
                }
              ],
              "key": "cli-reference/routing/stats"
            },
            {
              "type": "doc",
              "id": "cli-reference/routing/table",
              "label": "table",
              "key": "cli-reference/routing/table"
            }
          ],
          "key": "cli-reference/routing"
        },
        {
          "type": "doc",
          "id": "cli-reference/safe-mode",
          "label": "safe-mode",
          "key": "cli-reference/safe-mode"
        },
        {
          "type": "category",
          "label": "snmp",
          "link": {
            "type": "doc",
            "id": "cli-reference/snmp"
          },
          "items": [
            {
              "type": "doc",
              "id": "cli-reference/snmp/community",
              "label": "community",
              "key": "cli-reference/snmp/community"
            },
            {
              "type": "doc",
              "id": "cli-reference/snmp/send-trap",
              "label": "send-trap",
              "key": "cli-reference/snmp/send-trap"
            }
          ],
          "key": "cli-reference/snmp"
        },
        {
          "type": "doc",
          "id": "cli-reference/special-login",
          "label": "special-login",
          "key": "cli-reference/special-login"
        },
        {
          "type": "category",
          "label": "system",
          "items": [
            {
              "type": "category",
              "label": "backup",
              "items": [
                {
                  "type": "category",
                  "label": "cloud",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/system/backup/cloud"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/system/backup/cloud/download-file",
                      "label": "download-file",
                      "key": "cli-reference/system/backup/cloud/download-file"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/system/backup/cloud/remove-file",
                      "label": "remove-file",
                      "key": "cli-reference/system/backup/cloud/remove-file"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/system/backup/cloud/upload-file",
                      "label": "upload-file",
                      "key": "cli-reference/system/backup/cloud/upload-file"
                    }
                  ],
                  "key": "cli-reference/system/backup/cloud"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/system/backup/load",
                  "label": "load",
                  "key": "cli-reference/system/backup/load"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/system/backup/save",
                  "label": "save",
                  "key": "cli-reference/system/backup/save"
                }
              ],
              "key": "cli-reference/system/backup"
            },
            {
              "type": "doc",
              "id": "cli-reference/system/check-disk",
              "label": "check-disk",
              "key": "cli-reference/system/check-disk"
            },
            {
              "type": "doc",
              "id": "cli-reference/system/check-installation",
              "label": "check-installation",
              "key": "cli-reference/system/check-installation"
            },
            {
              "type": "category",
              "label": "clock",
              "link": {
                "type": "doc",
                "id": "cli-reference/system/clock"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/system/clock/manual",
                  "label": "manual",
                  "key": "cli-reference/system/clock/manual"
                }
              ],
              "key": "cli-reference/system/clock"
            },
            {
              "type": "category",
              "label": "console",
              "link": {
                "type": "doc",
                "id": "cli-reference/system/console"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/system/console/screen",
                  "label": "screen",
                  "key": "cli-reference/system/console/screen"
                }
              ],
              "key": "cli-reference/system/console"
            },
            {
              "type": "category",
              "label": "dashboard",
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/system/dashboard/settings",
                  "label": "settings",
                  "key": "cli-reference/system/dashboard/settings"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/system/dashboard/show",
                  "label": "show",
                  "key": "cli-reference/system/dashboard/show"
                }
              ],
              "key": "cli-reference/system/dashboard"
            },
            {
              "type": "category",
              "label": "default-configuration",
              "link": {
                "type": "doc",
                "id": "cli-reference/system/default-configuration"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/system/default-configuration/caps-mode-script",
                  "label": "caps-mode-script",
                  "key": "cli-reference/system/default-configuration/caps-mode-script"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/system/default-configuration/custom-script",
                  "label": "custom-script",
                  "key": "cli-reference/system/default-configuration/custom-script"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/system/default-configuration/script",
                  "label": "script",
                  "key": "cli-reference/system/default-configuration/script"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/system/default-configuration/wps-sync-mode-script",
                  "label": "wps-sync-mode-script",
                  "key": "cli-reference/system/default-configuration/wps-sync-mode-script"
                }
              ],
              "key": "cli-reference/system/default-configuration"
            },
            {
              "type": "category",
              "label": "device-mode",
              "link": {
                "type": "doc",
                "id": "cli-reference/system/device-mode"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/system/device-mode/update",
                  "label": "update",
                  "key": "cli-reference/system/device-mode/update"
                }
              ],
              "key": "cli-reference/system/device-mode"
            },
            {
              "type": "category",
              "label": "gps",
              "link": {
                "type": "doc",
                "id": "cli-reference/system/gps"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/system/gps/monitor",
                  "label": "monitor",
                  "key": "cli-reference/system/gps/monitor"
                }
              ],
              "key": "cli-reference/system/gps"
            },
            {
              "type": "category",
              "label": "health",
              "link": {
                "type": "doc",
                "id": "cli-reference/system/health"
              },
              "items": [
                {
                  "type": "category",
                  "label": "settings",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/system/health/settings"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/system/health/settings/detect-fans",
                      "label": "detect-fans",
                      "key": "cli-reference/system/health/settings/detect-fans"
                    }
                  ],
                  "key": "cli-reference/system/health/settings"
                }
              ],
              "key": "cli-reference/system/health"
            },
            {
              "type": "doc",
              "id": "cli-reference/system/history",
              "label": "history",
              "key": "cli-reference/system/history"
            },
            {
              "type": "doc",
              "id": "cli-reference/system/identity",
              "label": "identity",
              "key": "cli-reference/system/identity"
            },
            {
              "type": "category",
              "label": "keymat-provider",
              "link": {
                "type": "doc",
                "id": "cli-reference/system/keymat-provider"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/system/keymat-provider/qkd-get-key-with-ids",
                  "label": "qkd-get-key-with-ids",
                  "key": "cli-reference/system/keymat-provider/qkd-get-key-with-ids"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/system/keymat-provider/qkd-get-key",
                  "label": "qkd-get-key",
                  "key": "cli-reference/system/keymat-provider/qkd-get-key"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/system/keymat-provider/qkd-get-status",
                  "label": "qkd-get-status",
                  "key": "cli-reference/system/keymat-provider/qkd-get-status"
                }
              ],
              "key": "cli-reference/system/keymat-provider"
            },
            {
              "type": "category",
              "label": "leds",
              "link": {
                "type": "doc",
                "id": "cli-reference/system/leds"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/system/leds/settings",
                  "label": "settings",
                  "key": "cli-reference/system/leds/settings"
                }
              ],
              "key": "cli-reference/system/leds"
            },
            {
              "type": "category",
              "label": "license",
              "link": {
                "type": "doc",
                "id": "cli-reference/system/license"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/system/license/generate-new-id",
                  "label": "generate-new-id",
                  "key": "cli-reference/system/license/generate-new-id"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/system/license/output",
                  "label": "output",
                  "key": "cli-reference/system/license/output"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/system/license/renew",
                  "label": "renew",
                  "key": "cli-reference/system/license/renew"
                }
              ],
              "key": "cli-reference/system/license"
            },
            {
              "type": "category",
              "label": "logging",
              "link": {
                "type": "doc",
                "id": "cli-reference/system/logging"
              },
              "items": [
                {
                  "type": "category",
                  "label": "action",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/system/logging/action"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/system/logging/action/clear",
                      "label": "clear",
                      "key": "cli-reference/system/logging/action/clear"
                    }
                  ],
                  "key": "cli-reference/system/logging/action"
                }
              ],
              "key": "cli-reference/system/logging"
            },
            {
              "type": "doc",
              "id": "cli-reference/system/note",
              "label": "note",
              "key": "cli-reference/system/note"
            },
            {
              "type": "category",
              "label": "ntp",
              "items": [
                {
                  "type": "category",
                  "label": "client",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/system/ntp/client"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/system/ntp/client/reset-freq-drift",
                      "label": "reset-freq-drift",
                      "key": "cli-reference/system/ntp/client/reset-freq-drift"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/system/ntp/client/servers",
                      "label": "servers",
                      "key": "cli-reference/system/ntp/client/servers"
                    }
                  ],
                  "key": "cli-reference/system/ntp/client"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/system/ntp/key",
                  "label": "key",
                  "key": "cli-reference/system/ntp/key"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/system/ntp/monitor-peers",
                  "label": "monitor-peers",
                  "key": "cli-reference/system/ntp/monitor-peers"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/system/ntp/server",
                  "label": "server",
                  "key": "cli-reference/system/ntp/server"
                }
              ],
              "key": "cli-reference/system/ntp"
            },
            {
              "type": "category",
              "label": "package",
              "link": {
                "type": "doc",
                "id": "cli-reference/system/package"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/system/package/apply-changes",
                  "label": "apply-changes",
                  "key": "cli-reference/system/package/apply-changes"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/system/package/disable",
                  "label": "disable",
                  "key": "cli-reference/system/package/disable"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/system/package/downgrade",
                  "label": "downgrade",
                  "key": "cli-reference/system/package/downgrade"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/system/package/enable",
                  "label": "enable",
                  "key": "cli-reference/system/package/enable"
                },
                {
                  "type": "category",
                  "label": "local-update",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/system/package/local-update"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/system/package/local-update/download-all",
                      "label": "download-all",
                      "key": "cli-reference/system/package/local-update/download-all"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/system/package/local-update/download",
                      "label": "download",
                      "key": "cli-reference/system/package/local-update/download"
                    },
                    {
                      "type": "category",
                      "label": "mirror",
                      "link": {
                        "type": "doc",
                        "id": "cli-reference/system/package/local-update/mirror"
                      },
                      "items": [
                        {
                          "type": "doc",
                          "id": "cli-reference/system/package/local-update/mirror/force-check",
                          "label": "force-check",
                          "key": "cli-reference/system/package/local-update/mirror/force-check"
                        }
                      ],
                      "key": "cli-reference/system/package/local-update/mirror"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/system/package/local-update/refresh",
                      "label": "refresh",
                      "key": "cli-reference/system/package/local-update/refresh"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/system/package/local-update/update-package-source",
                      "label": "update-package-source",
                      "key": "cli-reference/system/package/local-update/update-package-source"
                    }
                  ],
                  "key": "cli-reference/system/package/local-update"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/system/package/uninstall",
                  "label": "uninstall",
                  "key": "cli-reference/system/package/uninstall"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/system/package/unschedule",
                  "label": "unschedule",
                  "key": "cli-reference/system/package/unschedule"
                },
                {
                  "type": "category",
                  "label": "update",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/system/package/update"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/system/package/update/cancel",
                      "label": "cancel",
                      "key": "cli-reference/system/package/update/cancel"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/system/package/update/check-for-updates",
                      "label": "check-for-updates",
                      "key": "cli-reference/system/package/update/check-for-updates"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/system/package/update/download",
                      "label": "download",
                      "key": "cli-reference/system/package/update/download"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/system/package/update/install",
                      "label": "install",
                      "key": "cli-reference/system/package/update/install"
                    }
                  ],
                  "key": "cli-reference/system/package/update"
                }
              ],
              "key": "cli-reference/system/package"
            },
            {
              "type": "category",
              "label": "ptp",
              "link": {
                "type": "doc",
                "id": "cli-reference/system/ptp"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/system/ptp/monitor",
                  "label": "monitor",
                  "key": "cli-reference/system/ptp/monitor"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/system/ptp/port",
                  "label": "port",
                  "key": "cli-reference/system/ptp/port"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/system/ptp/status",
                  "label": "status",
                  "key": "cli-reference/system/ptp/status"
                }
              ],
              "key": "cli-reference/system/ptp"
            },
            {
              "type": "doc",
              "id": "cli-reference/system/reboot",
              "label": "reboot",
              "key": "cli-reference/system/reboot"
            },
            {
              "type": "doc",
              "id": "cli-reference/system/regulatory",
              "label": "regulatory",
              "key": "cli-reference/system/regulatory"
            },
            {
              "type": "doc",
              "id": "cli-reference/system/reset-configuration",
              "label": "reset-configuration",
              "key": "cli-reference/system/reset-configuration"
            },
            {
              "type": "category",
              "label": "resource",
              "link": {
                "type": "doc",
                "id": "cli-reference/system/resource"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/system/resource/cpu",
                  "label": "cpu",
                  "key": "cli-reference/system/resource/cpu"
                },
                {
                  "type": "category",
                  "label": "hardware",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/system/resource/hardware"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/system/resource/hardware/authorize",
                      "label": "authorize",
                      "key": "cli-reference/system/resource/hardware/authorize"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/system/resource/hardware/power-cycle",
                      "label": "power-cycle",
                      "key": "cli-reference/system/resource/hardware/power-cycle"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/system/resource/hardware/power-reset",
                      "label": "power-reset",
                      "key": "cli-reference/system/resource/hardware/power-reset"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/system/resource/hardware/reset-overcurrent",
                      "label": "reset-overcurrent",
                      "key": "cli-reference/system/resource/hardware/reset-overcurrent"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/system/resource/hardware/usb-power-reset",
                      "label": "usb-power-reset",
                      "key": "cli-reference/system/resource/hardware/usb-power-reset"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/system/resource/hardware/usb-settings",
                      "label": "usb-settings",
                      "key": "cli-reference/system/resource/hardware/usb-settings"
                    }
                  ],
                  "key": "cli-reference/system/resource/hardware"
                },
                {
                  "type": "category",
                  "label": "irq",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/system/resource/irq"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/system/resource/irq/rps",
                      "label": "rps",
                      "key": "cli-reference/system/resource/irq/rps"
                    }
                  ],
                  "key": "cli-reference/system/resource/irq"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/system/resource/monitor",
                  "label": "monitor",
                  "key": "cli-reference/system/resource/monitor"
                }
              ],
              "key": "cli-reference/system/resource"
            },
            {
              "type": "category",
              "label": "routerboard",
              "link": {
                "type": "doc",
                "id": "cli-reference/system/routerboard"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/system/routerboard/mode-button",
                  "label": "mode-button",
                  "key": "cli-reference/system/routerboard/mode-button"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/system/routerboard/reset-button",
                  "label": "reset-button",
                  "key": "cli-reference/system/routerboard/reset-button"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/system/routerboard/settings",
                  "label": "settings",
                  "key": "cli-reference/system/routerboard/settings"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/system/routerboard/upgrade",
                  "label": "upgrade",
                  "key": "cli-reference/system/routerboard/upgrade"
                },
                {
                  "type": "category",
                  "label": "usb",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/system/routerboard/usb"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/system/routerboard/usb/power-reset",
                      "label": "power-reset",
                      "key": "cli-reference/system/routerboard/usb/power-reset"
                    }
                  ],
                  "key": "cli-reference/system/routerboard/usb"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/system/routerboard/wps-button",
                  "label": "wps-button",
                  "key": "cli-reference/system/routerboard/wps-button"
                }
              ],
              "key": "cli-reference/system/routerboard"
            },
            {
              "type": "category",
              "label": "rtrace",
              "link": {
                "type": "doc",
                "id": "cli-reference/system/rtrace"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/system/rtrace/start",
                  "label": "start",
                  "key": "cli-reference/system/rtrace/start"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/system/rtrace/stop",
                  "label": "stop",
                  "key": "cli-reference/system/rtrace/stop"
                }
              ],
              "key": "cli-reference/system/rtrace"
            },
            {
              "type": "doc",
              "id": "cli-reference/system/scheduler",
              "label": "scheduler",
              "key": "cli-reference/system/scheduler"
            },
            {
              "type": "category",
              "label": "script",
              "link": {
                "type": "doc",
                "id": "cli-reference/system/script"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/system/script/environment",
                  "label": "environment",
                  "key": "cli-reference/system/script/environment"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/system/script/job",
                  "label": "job",
                  "key": "cli-reference/system/script/job"
                }
              ],
              "key": "cli-reference/system/script"
            },
            {
              "type": "doc",
              "id": "cli-reference/system/serial-terminal",
              "label": "serial-terminal",
              "key": "cli-reference/system/serial-terminal"
            },
            {
              "type": "doc",
              "id": "cli-reference/system/shutdown",
              "label": "shutdown",
              "key": "cli-reference/system/shutdown"
            },
            {
              "type": "doc",
              "id": "cli-reference/system/ssh-exec",
              "label": "ssh-exec",
              "key": "cli-reference/system/ssh-exec"
            },
            {
              "type": "doc",
              "id": "cli-reference/system/ssh",
              "label": "ssh",
              "key": "cli-reference/system/ssh"
            },
            {
              "type": "doc",
              "id": "cli-reference/system/sup-output",
              "label": "sup-output",
              "key": "cli-reference/system/sup-output"
            },
            {
              "type": "category",
              "label": "swos",
              "link": {
                "type": "doc",
                "id": "cli-reference/system/swos"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/system/swos/load-config",
                  "label": "load-config",
                  "key": "cli-reference/system/swos/load-config"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/system/swos/password",
                  "label": "password",
                  "key": "cli-reference/system/swos/password"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/system/swos/reset-config",
                  "label": "reset-config",
                  "key": "cli-reference/system/swos/reset-config"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/system/swos/save-config",
                  "label": "save-config",
                  "key": "cli-reference/system/swos/save-config"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/system/swos/upgrade",
                  "label": "upgrade",
                  "key": "cli-reference/system/swos/upgrade"
                }
              ],
              "key": "cli-reference/system/swos"
            },
            {
              "type": "doc",
              "id": "cli-reference/system/telnet",
              "label": "telnet",
              "key": "cli-reference/system/telnet"
            },
            {
              "type": "category",
              "label": "ups",
              "link": {
                "type": "doc",
                "id": "cli-reference/system/ups"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/system/ups/beep",
                  "label": "beep",
                  "key": "cli-reference/system/ups/beep"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/system/ups/monitor",
                  "label": "monitor",
                  "key": "cli-reference/system/ups/monitor"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/system/ups/rtc",
                  "label": "rtc",
                  "key": "cli-reference/system/ups/rtc"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/system/ups/self-test",
                  "label": "self-test",
                  "key": "cli-reference/system/ups/self-test"
                }
              ],
              "key": "cli-reference/system/ups"
            },
            {
              "type": "doc",
              "id": "cli-reference/system/watchdog",
              "label": "watchdog",
              "key": "cli-reference/system/watchdog"
            }
          ],
          "key": "cli-reference/system"
        },
        {
          "type": "category",
          "label": "task",
          "link": {
            "type": "doc",
            "id": "cli-reference/task"
          },
          "items": [
            {
              "type": "doc",
              "id": "cli-reference/task/add",
              "label": "add",
              "key": "cli-reference/task/add"
            },
            {
              "type": "doc",
              "id": "cli-reference/task/next",
              "label": "next",
              "key": "cli-reference/task/next"
            },
            {
              "type": "doc",
              "id": "cli-reference/task/terminate",
              "label": "terminate",
              "key": "cli-reference/task/terminate"
            }
          ],
          "key": "cli-reference/task"
        },
        {
          "type": "category",
          "label": "tool",
          "items": [
            {
              "type": "category",
              "label": "apptraffic",
              "link": {
                "type": "doc",
                "id": "cli-reference/tool/apptraffic"
              },
              "items": [
                {
                  "type": "category",
                  "label": "stats",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/tool/apptraffic/stats"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/tool/apptraffic/stats/categories",
                      "label": "categories",
                      "key": "cli-reference/tool/apptraffic/stats/categories"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/tool/apptraffic/stats/clear",
                      "label": "clear",
                      "key": "cli-reference/tool/apptraffic/stats/clear"
                    }
                  ],
                  "key": "cli-reference/tool/apptraffic/stats"
                }
              ],
              "key": "cli-reference/tool/apptraffic"
            },
            {
              "type": "category",
              "label": "bandwidth-server",
              "link": {
                "type": "doc",
                "id": "cli-reference/tool/bandwidth-server"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/tool/bandwidth-server/session",
                  "label": "session",
                  "key": "cli-reference/tool/bandwidth-server/session"
                }
              ],
              "key": "cli-reference/tool/bandwidth-server"
            },
            {
              "type": "doc",
              "id": "cli-reference/tool/bandwidth-test",
              "label": "bandwidth-test",
              "key": "cli-reference/tool/bandwidth-test"
            },
            {
              "type": "doc",
              "id": "cli-reference/tool/calea",
              "label": "calea",
              "key": "cli-reference/tool/calea"
            },
            {
              "type": "doc",
              "id": "cli-reference/tool/dns-update",
              "label": "dns-update",
              "key": "cli-reference/tool/dns-update"
            },
            {
              "type": "category",
              "label": "e-mail",
              "link": {
                "type": "doc",
                "id": "cli-reference/tool/e-mail"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/tool/e-mail/send",
                  "label": "send",
                  "key": "cli-reference/tool/e-mail/send"
                }
              ],
              "key": "cli-reference/tool/e-mail"
            },
            {
              "type": "doc",
              "id": "cli-reference/tool/fetch",
              "label": "fetch",
              "key": "cli-reference/tool/fetch"
            },
            {
              "type": "doc",
              "id": "cli-reference/tool/flood-ping",
              "label": "flood-ping",
              "key": "cli-reference/tool/flood-ping"
            },
            {
              "type": "category",
              "label": "graphing",
              "link": {
                "type": "doc",
                "id": "cli-reference/tool/graphing"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/tool/graphing/interface",
                  "label": "interface",
                  "key": "cli-reference/tool/graphing/interface"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/tool/graphing/queue",
                  "label": "queue",
                  "key": "cli-reference/tool/graphing/queue"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/tool/graphing/resource",
                  "label": "resource",
                  "key": "cli-reference/tool/graphing/resource"
                }
              ],
              "key": "cli-reference/tool/graphing"
            },
            {
              "type": "doc",
              "id": "cli-reference/tool/ip-scan",
              "label": "ip-scan",
              "key": "cli-reference/tool/ip-scan"
            },
            {
              "type": "doc",
              "id": "cli-reference/tool/mac-scan",
              "label": "mac-scan",
              "key": "cli-reference/tool/mac-scan"
            },
            {
              "type": "category",
              "label": "mac-server",
              "link": {
                "type": "doc",
                "id": "cli-reference/tool/mac-server"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/tool/mac-server/mac-winbox",
                  "label": "mac-winbox",
                  "key": "cli-reference/tool/mac-server/mac-winbox"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/tool/mac-server/ping",
                  "label": "ping",
                  "key": "cli-reference/tool/mac-server/ping"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/tool/mac-server/sessions",
                  "label": "sessions",
                  "key": "cli-reference/tool/mac-server/sessions"
                }
              ],
              "key": "cli-reference/tool/mac-server"
            },
            {
              "type": "doc",
              "id": "cli-reference/tool/mac-telnet",
              "label": "mac-telnet",
              "key": "cli-reference/tool/mac-telnet"
            },
            {
              "type": "doc",
              "id": "cli-reference/tool/netwatch",
              "label": "netwatch",
              "key": "cli-reference/tool/netwatch"
            },
            {
              "type": "doc",
              "id": "cli-reference/tool/ping-speed",
              "label": "ping-speed",
              "key": "cli-reference/tool/ping-speed"
            },
            {
              "type": "doc",
              "id": "cli-reference/tool/ping",
              "label": "ping",
              "key": "cli-reference/tool/ping"
            },
            {
              "type": "doc",
              "id": "cli-reference/tool/profile",
              "label": "profile",
              "key": "cli-reference/tool/profile"
            },
            {
              "type": "category",
              "label": "romon",
              "link": {
                "type": "doc",
                "id": "cli-reference/tool/romon"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/tool/romon/discover",
                  "label": "discover",
                  "key": "cli-reference/tool/romon/discover"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/tool/romon/ping",
                  "label": "ping",
                  "key": "cli-reference/tool/romon/ping"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/tool/romon/port",
                  "label": "port",
                  "key": "cli-reference/tool/romon/port"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/tool/romon/ssh",
                  "label": "ssh",
                  "key": "cli-reference/tool/romon/ssh"
                }
              ],
              "key": "cli-reference/tool/romon"
            },
            {
              "type": "category",
              "label": "sms",
              "link": {
                "type": "doc",
                "id": "cli-reference/tool/sms"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/tool/sms/inbox",
                  "label": "inbox",
                  "key": "cli-reference/tool/sms/inbox"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/tool/sms/send",
                  "label": "send",
                  "key": "cli-reference/tool/sms/send"
                }
              ],
              "key": "cli-reference/tool/sms"
            },
            {
              "type": "category",
              "label": "sniffer",
              "link": {
                "type": "doc",
                "id": "cli-reference/tool/sniffer"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/tool/sniffer/connection",
                  "label": "connection",
                  "key": "cli-reference/tool/sniffer/connection"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/tool/sniffer/host",
                  "label": "host",
                  "key": "cli-reference/tool/sniffer/host"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/tool/sniffer/packet",
                  "label": "packet",
                  "key": "cli-reference/tool/sniffer/packet"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/tool/sniffer/protocol",
                  "label": "protocol",
                  "key": "cli-reference/tool/sniffer/protocol"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/tool/sniffer/quick",
                  "label": "quick",
                  "key": "cli-reference/tool/sniffer/quick"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/tool/sniffer/save",
                  "label": "save",
                  "key": "cli-reference/tool/sniffer/save"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/tool/sniffer/start",
                  "label": "start",
                  "key": "cli-reference/tool/sniffer/start"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/tool/sniffer/stop",
                  "label": "stop",
                  "key": "cli-reference/tool/sniffer/stop"
                }
              ],
              "key": "cli-reference/tool/sniffer"
            },
            {
              "type": "doc",
              "id": "cli-reference/tool/snmp-get",
              "label": "snmp-get",
              "key": "cli-reference/tool/snmp-get"
            },
            {
              "type": "doc",
              "id": "cli-reference/tool/snmp-walk",
              "label": "snmp-walk",
              "key": "cli-reference/tool/snmp-walk"
            },
            {
              "type": "doc",
              "id": "cli-reference/tool/speed-test",
              "label": "speed-test",
              "key": "cli-reference/tool/speed-test"
            },
            {
              "type": "doc",
              "id": "cli-reference/tool/torch",
              "label": "torch",
              "key": "cli-reference/tool/torch"
            },
            {
              "type": "doc",
              "id": "cli-reference/tool/traceroute",
              "label": "traceroute",
              "key": "cli-reference/tool/traceroute"
            },
            {
              "type": "category",
              "label": "traffic-generator",
              "link": {
                "type": "doc",
                "id": "cli-reference/tool/traffic-generator"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/tool/traffic-generator/inject-pcap",
                  "label": "inject-pcap",
                  "key": "cli-reference/tool/traffic-generator/inject-pcap"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/tool/traffic-generator/inject",
                  "label": "inject",
                  "key": "cli-reference/tool/traffic-generator/inject"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/tool/traffic-generator/packet-template",
                  "label": "packet-template",
                  "key": "cli-reference/tool/traffic-generator/packet-template"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/tool/traffic-generator/port",
                  "label": "port",
                  "key": "cli-reference/tool/traffic-generator/port"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/tool/traffic-generator/quick",
                  "label": "quick",
                  "key": "cli-reference/tool/traffic-generator/quick"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/tool/traffic-generator/raw-packet-template",
                  "label": "raw-packet-template",
                  "key": "cli-reference/tool/traffic-generator/raw-packet-template"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/tool/traffic-generator/start",
                  "label": "start",
                  "key": "cli-reference/tool/traffic-generator/start"
                },
                {
                  "type": "category",
                  "label": "stats",
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/tool/traffic-generator/stats/latency-distribution",
                      "label": "latency-distribution",
                      "key": "cli-reference/tool/traffic-generator/stats/latency-distribution"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/tool/traffic-generator/stats/port",
                      "label": "port",
                      "key": "cli-reference/tool/traffic-generator/stats/port"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/tool/traffic-generator/stats/raw",
                      "label": "raw",
                      "key": "cli-reference/tool/traffic-generator/stats/raw"
                    },
                    {
                      "type": "doc",
                      "id": "cli-reference/tool/traffic-generator/stats/stream",
                      "label": "stream",
                      "key": "cli-reference/tool/traffic-generator/stats/stream"
                    }
                  ],
                  "key": "cli-reference/tool/traffic-generator/stats"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/tool/traffic-generator/stop",
                  "label": "stop",
                  "key": "cli-reference/tool/traffic-generator/stop"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/tool/traffic-generator/stream",
                  "label": "stream",
                  "key": "cli-reference/tool/traffic-generator/stream"
                }
              ],
              "key": "cli-reference/tool/traffic-generator"
            },
            {
              "type": "doc",
              "id": "cli-reference/tool/traffic-monitor",
              "label": "traffic-monitor",
              "key": "cli-reference/tool/traffic-monitor"
            },
            {
              "type": "doc",
              "id": "cli-reference/tool/wol",
              "label": "wol",
              "key": "cli-reference/tool/wol"
            }
          ],
          "key": "cli-reference/tool"
        },
        {
          "type": "doc",
          "id": "cli-reference/tr069-client",
          "label": "tr069-client",
          "key": "cli-reference/tr069-client"
        },
        {
          "type": "doc",
          "id": "cli-reference/undo",
          "label": "undo",
          "key": "cli-reference/undo"
        },
        {
          "type": "category",
          "label": "user",
          "link": {
            "type": "doc",
            "id": "cli-reference/user"
          },
          "items": [
            {
              "type": "doc",
              "id": "cli-reference/user/aaa",
              "label": "aaa",
              "key": "cli-reference/user/aaa"
            },
            {
              "type": "doc",
              "id": "cli-reference/user/active",
              "label": "active",
              "key": "cli-reference/user/active"
            },
            {
              "type": "doc",
              "id": "cli-reference/user/expire-password",
              "label": "expire-password",
              "key": "cli-reference/user/expire-password"
            },
            {
              "type": "doc",
              "id": "cli-reference/user/group",
              "label": "group",
              "key": "cli-reference/user/group"
            },
            {
              "type": "doc",
              "id": "cli-reference/user/settings",
              "label": "settings",
              "key": "cli-reference/user/settings"
            },
            {
              "type": "category",
              "label": "ssh-keys",
              "link": {
                "type": "doc",
                "id": "cli-reference/user/ssh-keys"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/user/ssh-keys/import",
                  "label": "import",
                  "key": "cli-reference/user/ssh-keys/import"
                },
                {
                  "type": "category",
                  "label": "private",
                  "link": {
                    "type": "doc",
                    "id": "cli-reference/user/ssh-keys/private"
                  },
                  "items": [
                    {
                      "type": "doc",
                      "id": "cli-reference/user/ssh-keys/private/import",
                      "label": "import",
                      "key": "cli-reference/user/ssh-keys/private/import"
                    }
                  ],
                  "key": "cli-reference/user/ssh-keys/private"
                }
              ],
              "key": "cli-reference/user/ssh-keys"
            }
          ],
          "key": "cli-reference/user"
        },
        {
          "type": "category",
          "label": "user-manager",
          "link": {
            "type": "doc",
            "id": "cli-reference/user-manager"
          },
          "items": [
            {
              "type": "doc",
              "id": "cli-reference/user-manager/advanced",
              "label": "advanced",
              "key": "cli-reference/user-manager/advanced"
            },
            {
              "type": "doc",
              "id": "cli-reference/user-manager/attribute",
              "label": "attribute",
              "key": "cli-reference/user-manager/attribute"
            },
            {
              "type": "category",
              "label": "database",
              "link": {
                "type": "doc",
                "id": "cli-reference/user-manager/database"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/user-manager/database/load",
                  "label": "load",
                  "key": "cli-reference/user-manager/database/load"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/user-manager/database/migrate-legacy-db",
                  "label": "migrate-legacy-db",
                  "key": "cli-reference/user-manager/database/migrate-legacy-db"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/user-manager/database/optimize-db",
                  "label": "optimize-db",
                  "key": "cli-reference/user-manager/database/optimize-db"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/user-manager/database/save",
                  "label": "save",
                  "key": "cli-reference/user-manager/database/save"
                }
              ],
              "key": "cli-reference/user-manager/database"
            },
            {
              "type": "doc",
              "id": "cli-reference/user-manager/generate-report",
              "label": "generate-report",
              "key": "cli-reference/user-manager/generate-report"
            },
            {
              "type": "doc",
              "id": "cli-reference/user-manager/limitation",
              "label": "limitation",
              "key": "cli-reference/user-manager/limitation"
            },
            {
              "type": "doc",
              "id": "cli-reference/user-manager/monitor",
              "label": "monitor",
              "key": "cli-reference/user-manager/monitor"
            },
            {
              "type": "doc",
              "id": "cli-reference/user-manager/payment",
              "label": "payment",
              "key": "cli-reference/user-manager/payment"
            },
            {
              "type": "doc",
              "id": "cli-reference/user-manager/profile-limitation",
              "label": "profile-limitation",
              "key": "cli-reference/user-manager/profile-limitation"
            },
            {
              "type": "doc",
              "id": "cli-reference/user-manager/profile",
              "label": "profile",
              "key": "cli-reference/user-manager/profile"
            },
            {
              "type": "category",
              "label": "router",
              "link": {
                "type": "doc",
                "id": "cli-reference/user-manager/router"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/user-manager/router/monitor",
                  "label": "monitor",
                  "key": "cli-reference/user-manager/router/monitor"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/user-manager/router/reset-counters",
                  "label": "reset-counters",
                  "key": "cli-reference/user-manager/router/reset-counters"
                }
              ],
              "key": "cli-reference/user-manager/router"
            },
            {
              "type": "category",
              "label": "session",
              "link": {
                "type": "doc",
                "id": "cli-reference/user-manager/session"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/user-manager/session/close-session",
                  "label": "close-session",
                  "key": "cli-reference/user-manager/session/close-session"
                }
              ],
              "key": "cli-reference/user-manager/session"
            },
            {
              "type": "category",
              "label": "user",
              "link": {
                "type": "doc",
                "id": "cli-reference/user-manager/user"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/user-manager/user/add-batch-users",
                  "label": "add-batch-users",
                  "key": "cli-reference/user-manager/user/add-batch-users"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/user-manager/user/generate-voucher",
                  "label": "generate-voucher",
                  "key": "cli-reference/user-manager/user/generate-voucher"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/user-manager/user/group",
                  "label": "group",
                  "key": "cli-reference/user-manager/user/group"
                },
                {
                  "type": "doc",
                  "id": "cli-reference/user-manager/user/monitor",
                  "label": "monitor",
                  "key": "cli-reference/user-manager/user/monitor"
                }
              ],
              "key": "cli-reference/user-manager/user"
            },
            {
              "type": "category",
              "label": "user-profile",
              "link": {
                "type": "doc",
                "id": "cli-reference/user-manager/user-profile"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/user-manager/user-profile/activate-user-profile",
                  "label": "activate-user-profile",
                  "key": "cli-reference/user-manager/user-profile/activate-user-profile"
                }
              ],
              "key": "cli-reference/user-manager/user-profile"
            }
          ],
          "key": "cli-reference/user-manager"
        },
        {
          "type": "category",
          "label": "zerotier",
          "link": {
            "type": "doc",
            "id": "cli-reference/zerotier"
          },
          "items": [
            {
              "type": "category",
              "label": "controller",
              "link": {
                "type": "doc",
                "id": "cli-reference/zerotier/controller"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/zerotier/controller/member",
                  "label": "member",
                  "key": "cli-reference/zerotier/controller/member"
                }
              ],
              "key": "cli-reference/zerotier/controller"
            },
            {
              "type": "doc",
              "id": "cli-reference/zerotier/interface",
              "label": "interface",
              "key": "cli-reference/zerotier/interface"
            },
            {
              "type": "category",
              "label": "peer",
              "link": {
                "type": "doc",
                "id": "cli-reference/zerotier/peer"
              },
              "items": [
                {
                  "type": "doc",
                  "id": "cli-reference/zerotier/peer/hint",
                  "label": "hint",
                  "key": "cli-reference/zerotier/peer/hint"
                }
              ],
              "key": "cli-reference/zerotier/peer"
            }
          ],
          "key": "cli-reference/zerotier"
        }
      ],
      "key": "cli-reference"
    }
  ]
};

export default sidebars;
