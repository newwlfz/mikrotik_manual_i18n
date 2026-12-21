---
title: "RB6011UiG+S+RM"
slug: /rb6011uig-plus-s-plus-rm
source: https://manual.mikrotik.com/hardware/rb6011uig-plus-s-plus-rm
captured_at: '2026-12-21T10:04:38.427Z'
---

This guide can be downloaded as a <a href="/assets/files/rb6011uig-plus-s-plus-rm-e84aea82b52b3a34bf0c9d52dcc46a72.pdf" target="_blank" rel="noopener">PDF file</a>.

![RB6011UiG+S+RM](/img/494c89ea838a6f90.webp)

## [RB6011UiG+S+RM](https://mikrotik.com/product/rb6011)

The legendary RB4011 taken above and beyond. More processing power, 2.5/10 Gigabit connectivity, and exciting new container and NVMe storage possibilities. From demanding business networks to ambitious homelabs, all packed into a compact, silent rackmount enclosure. See the [RB6011UiG+S+RM product page](https://mikrotik.com/product/rb6011) for full specifications and brochures.

## Safety Warnings

- Before you work on any MikroTik equipment, be aware of the hazards involved with electrical circuitry, and be familiar with standard practices for preventing accidents. The installer should be familiar with network structures, terms, and concepts.
- Use only the power supply and accessories approved by the manufacturer, and which can be found in the original packaging of this product.
- This device is designed and intended for industrial use only. It is not intended for residential use, and shall not be installed in a residential environment. Installation must be performed by professional and qualified personnel in industrial or commercial facilities only. The installer is responsible for making sure, that the Installation of the equipment is compliant with local and national electrical codes.
- Do not attempt to disassemble, repair, or modify the device. If service is needed, please contact MikroTik support.
- This product is intended to be installed indoors. Keep this product away from water, fire, humidity, or hot environments.
- We cannot guarantee that no accidents or damage will occur due to the improper use of the device. Please use this product with care and operate at your own risk!
- The socket-outlet shall be installed near the equipment and shall be easily accessible.
- In the case of device failure, please disconnect it from power. The fastest way to do so is by unplugging the power adapter from the power outlet.
- To avoid contamination of the environment, separate the device from household waste and dispose of it in a safe manner, for example, in designated areas. Become familiar with procedures for properly transporting the equipment to designated collection points in your area.
- Electric shock hazard if AC input is to be used. This equipment is to be serviced by trained personnel only!

## Quickstart

- Make sure your Internet Service Provider (ISP) allows hardware changes and will automatically assign an IP address;
- Connect the ISP cable to the first 2.5G Ethernet port (Ether1);
- Connect your PC to any other Ethernet port;
- Choose your powering solution, see [Powering](./hardware/rb6011uig-plus-s-plus-rm/#powering);
- Connect the device to a power source;
- Configure your network card settings to obtain the IP address automatically using DHCP;
- Configuration should be made using **WebFig** in a web browser or the **WinBox** configuration tool https://mt.lv/winbox. **Multiple configuration methods are available to ensure accessibility;**
- Open `http://192.168.88.1` in a web browser to start setup. If the IP address is unavailable, use **WinBox** and choose the "**Neighbors**" tab to find the device. Proceed to connect using the MAC address. The username is "**admin**", and there is no password (or, for some models, check user and wireless passwords on the sticker);
- For a manual update of the device, visit mikrotik.com, select your model, and locate the required packages in the "Downloads" section;
- Upload downloaded packages to the **WebFig** or **WinBox** "**Files**" menu and reboot the device;
- Updating your RouterOS software to the latest version will ensure the best performance, stability, and security updates;
- Set up your router password.

## Powering

The device has three power inputs and accepts power from the built-in AC power supply, from the DC jack, or from the first Ethernet port:

- Built-in open-frame AC power supply with an IEC C14 inlet on the rear panel, 100-240 V AC, 47-63 Hz.
- DC jack on the front panel accepts 24-57 V DC, center-positive.
- Ether1 (the first 2.5G Ethernet port) accepts 802.3bt Power over Ethernet, 43.5-57 V DC.

The maximum power consumption without attachments is 15 W, without PoE-out it is 32 W, and with attachments it can reach 64 W.

### PoE Output

Ether10 provides passive PoE-out for powering another compatible device.

- Output voltage: passive PoE up to 57 V.
- Low voltage PoE-out current limit: 1 A.
- High voltage PoE-out current limit: 0.6 A.

### Connecting to a PoE Adapter

- Connect the Ethernet cable from the device to the PoE port of the PoE adapter;
- Connect an Ethernet cable from your LAN to the LAN port of the PoE adapter, mind the arrows for data and power flow;
- Connect the power cord to the adapter, and then plug the power cord into a power outlet.

## Mounting

The device is designed for indoor use in a compact, passively cooled enclosure. It can be mounted in a 19" or 10" rack using the included rackmount brackets, or placed on a desktop.

![RB6011UiG+S+RM rack mounting in 19 inch and 10 inch rack with breakaway brackets](/img/e02c0e9a43d8bf8e.webp)

The included rackmount brackets have a breakaway design:

- For a 19" rack, attach the full brackets to both sides of the device with four screws each.
- For a 10" rack, snap off the outer section of each bracket at the marked break point, then attach the remaining brackets to both sides of the device with four screws each.

![Two RB6011UiG+S+RM units mounted side by side in a 19 inch rack with the RMK-2x10/19 accessory](/img/5d73c7ff0509ce58.webp)

With the additional [RMK-2x10/19](https://mikrotik.com/product/rmk_css318) mounting accessory, two RB6011 units fit side by side in a 19" rack.

The device has no protection from water contamination. Install it in a dry and ventilated environment. Use Cat6 cables. *The mounting and configuration of this device should be done by a qualified person.*

[Download the mounting instructions (PDF)](./img/rb6011_mounting.pdf).

## M.2 SSD installation

The device has two M.2 slots for NVMe SSDs. The M.2 SSD is not included.

:::danger[Power down before opening the chassis]
Before opening the chassis or installing or replacing any internal components, such as an M.2 SSD, power down the system completely and disconnect the power cord from the AC power supply. After unplugging, wait at least 10 seconds to allow any residual power in the motherboard to fully dissipate.
:::

![RB6011UiG+S+RM M.2 SSD installation in three steps: removing the top cover, inserting the spacers, and securing the SSD with the mounting clip](/img/19145682de1fde26.webp)

1. Unscrew the four screws on the top cover and lift off the cover.
2. Insert the M.2 card spacers from the included K-105 set into the spacer holes of the slot.
3. Insert the M.2 SSD into the slot and secure it with the mounting clip.

Slots are labeled **Slot #1** and **Slot #2** on the board. The K-105 set contains two M.2 card spacers.

## Configuration

RouterOS includes many configuration options in addition to what is described in this document. See the [RouterOS documentation](https://mt.lv/help) for an overview. If an IP connection is not available, the **WinBox** tool (https://mt.lv/winbox) can be used to connect to the MAC address of the device from the LAN side (all access from the Internet port is blocked by default). For recovery purposes, it is possible to boot the device from the network, see the [Reset button](./hardware/rb6011uig-plus-s-plus-rm/#reset-button).

The device is equipped with an RJ45 serial console port on the rear panel, set by default to 115200 bit/s, 8 data bits, 1 stop bit, no parity.

## Extension slots and ports

- Four 2.5 Gigabit Ethernet ports (Ether1 - Ether4), supporting automatic cross/straight cable correction (Auto MDI/X). Ether1 accepts 802.3bt PoE-in.
- Six 10/100/1000 Gigabit Ethernet ports (Ether5 - Ether10), connected through the Marvell 88E6191X switch chip. Ether10 supports passive PoE-out.
- One 10G SFP+ port. See the [MikroTik wired interface compatibility](./docs/wired-connections/mikrotik-wired-interface-compatibility/) table for supported SFP modules.
- One USB 3.0 type A port, maximum current 1.5 A. USB power reset is supported.
- Two M.2 slots for NVMe SSDs.
- RJ45 serial console port on the rear panel.

![RB6011UiG+S+RM rear panel with the IEC AC inlet, ventilation grille and RJ45 console port](/img/daee3190113bd43a.webp)

## Reset button

The RouterBOOT reset button has the following functions. Press the button and apply the power, then:

- Release the button when the user LED starts flashing, to reset the RouterOS configuration to defaults.
- Release the button after the LED is no longer lit (~20 seconds) to cause the device to look for Netinstall servers (required for reinstalling RouterOS over the network).

For the full Netinstall procedure, see [Netinstall](./docs/getting-started/installation-and-upgrade/netinstall/).

Regardless of the option used, the system will load the backup RouterBOOT loader if the button is pressed before power is applied to the device. Useful for RouterBOOT debugging and recovery.

## LEDs

- The power LED (power symbol) lights up when the device is powered on.
- The user LED (person symbol) indicates the device state during boot, such as resetting the configuration or booting for the Netinstall utility.
- The `ACT` LED beside the SFP+ port indicates SFP+ port activity.
- The `10G` LED beside the SFP+ port indicates a 10G link on the SFP+ port.
- Ethernet port LEDs indicate link and activity for each Ethernet port.
- The `PoE out` LED next to Ether10 lights up when PoE-out is active on that port.

## Accessories

The package includes the following accessories that come with the device:

![Included parts: power cord, rackmount bracket, fastening set and K-105 set](/img/d1c4bdb4e9d53578.webp)

- Power cord.
- Rackmount bracket (2 pcs).
- K-57 fastening set.
- K-105 set: M.2 card spacers.

## Specifications

| Parameter | Value |
| --- | --- |
| **Product code** | RB6011UiG+S+RM |
| **Architecture** | ARM 64bit |
| **CPU** | IPQ-9570 |
| **CPU core count** | 4 |
| **CPU threads count** | 8 |
| **CPU nominal frequency** | Up to 2.2 GHz (auto) |
| **Switch chip model** | 88E6191X |
| **Operating system** | RouterOS v7, license 5 |
| **Size of RAM** | 2 GB DDR4 |
| **Storage** | 128 MB NAND |
| **MTBF** | Approximately 200,000 hours at 25 °C |
| **Tested ambient temperature** | -40 °C to +70 °C |
| **Powering** | |
| **Number of AC inputs** | 1 |
| **AC input range** | 100-240 V |
| **Frequency** | 47-63 Hz |
| **Number of DC inputs** | 2 (DC jack, PoE-in) |
| **DC jack input voltage** | 24-57 V |
| **PoE in** | 802.3bt |
| **PoE in input voltage** | 43.5-57 V |
| **PoE-out ports** | Ether10 |
| **PoE out** | Passive PoE up to 57 V |
| **Low voltage PoE-Out current limit** | 1 A |
| **High voltage PoE-Out current limit** | 0.6 A |
| **Max power consumption** | 64 W |
| **Max power consumption without attachments** | 15 W |
| **Max power consumption without PoE-Out** | 32 W |
| **Ethernet** | |
| **10/100/1000 Ethernet ports** | 6 |
| **Number of 1G Ethernet ports with PoE-out** | 1 |
| **Number of 2.5G Ethernet ports** | 4 |
| **Fiber** | |
| **SFP+ ports** | 1 |
| **Peripherals** | |
| **Serial console port** | RJ45 |
| **Number of USB ports** | 1 |
| **USB slot type** | USB 3.0 type A |
| **Max USB current** | 1.5 A |
| **USB Power Reset** | Yes |
| **Number of M.2 slots** | 2 |
| **Other** | |
| **CPU temperature monitor** | Yes |
| **Dimensions** | 218 x 206 x 44 mm |
| **Certification & Approvals** | |
| **Certification** | CE, EAC, ROHS |
| **IP rating** | IP20 |

For more information about this product, specifications and pictures please visit our web page: https://mikrotik.com/product/rb6011

## Operating system support

The device supports RouterOS v7 and above. The specific factory-installed version is listed in `/system resource`. Other operating systems have not been tested.

## Safety notice

To avoid pollution of the environment, please separate the device from household waste and dispose of it in a safe manner, such as in designated waste disposal sites. Familiarize yourself with the procedures for the proper transportation of the equipment to the designated disposal sites in your area.
