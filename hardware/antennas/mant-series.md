---
title: "mANT series"
slug: /mant-series
source: https://manual.mikrotik.com/hardware/mant-series
captured_at: '2026-12-17T07:13:51.260Z'
---

This guide can be downloaded as a <a href="/assets/files/mant-series-df9ad6870463f468b62db035d32bdc35.pdf" target="_blank" rel="noopener">PDF file</a>.

:::info[This article covers]

- **[mANT 15s](https://mikrotik.com/product/MTAS-5G-15D120)** (MTAS-5G-15D120)
- **[mANT 19S](https://mikrotik.com/product/MTAS-5G-19D120)** (MTAS-5G-19D120)

:::

![mANT series](/img/45d623b2886f4717.webp)

The mANT is a dual-polarization sector antenna with two RP-SMA connectors and a 120° beamwidth. It comes in two sizes, the 15 dBi model and the 19 dBi model, and is a companion for the BaseBox, NetBox, NetMetal, and other outdoor wireless devices. See the [mANT 15s](https://mikrotik.com/product/MTAS-5G-15D120) and [mANT 19S](https://mikrotik.com/product/MTAS-5G-19D120) product pages for full specifications and brochures.

## Safety Warnings

- Before you work on any equipment, be aware of the hazards involved with electrical circuitry, and be familiar with standard practices for preventing accidents.
- Read the installation instructions before connecting the system to the power source.
- This equipment is to be installed by trained and qualified personnel, as per these installation instructions. The installer is responsible for obtaining any required local or national safety inspections of the structural integrity of the installation by the local authority or inspection department.
- All installation methods for mounting an access point on any wall surface are subject to the acceptance of local jurisdiction.
- The Installation of the equipment must comply with local and national electrical codes.
- This unit is intended to be mounted outdoors on a pole. Please read the mounting instructions carefully before beginning installation. Failure to use the correct hardware and configuration or to follow the correct procedures could result in a hazardous situation for people and damage to the system.
- We cannot guarantee that no accidents or damage will occur due to the improper use of the antenna. Please use this product with care and operate at your own risk.
- When you connect the antenna to a MikroTik device, update the device to the latest RouterOS version to ensure compliance with local authority regulations.
- It is the customer's responsibility to follow local country regulations, including operation within legal frequency channels, output power, cabling requirements, and Dynamic Frequency Selection (DFS) requirements. All MikroTik radio antennas must be professionally installed.

## Quickstart

- Unscrew the lid screw by hand and open the cover;
- Connect the cables to the RP-SMA connectors of the antenna;
- Make sure the device is powered off, then connect the cables to the device;
- Mount and secure the assembly, see [Mounting](./hardware/mant-series/#mounting);
- Ground the antenna, see [Grounding](./hardware/mant-series/#grounding);
- Secure the cables to the mast so their weight does not pull on the connectors.

## Mounting

### mANT 15s

The mANT 15s comes with a quickMOUNT PRO adapter, which attaches to a wall with the included screws or to a pole with the included metal mounting ring. The QuickMount allows the antenna to be adjusted horizontally and vertically.

![mANT 15s antenna on a pole with the quickMOUNT PRO bracket](/img/5e9c3b20fa6ecb3a.webp)

1. Attach the QuickMount to the back of the antenna;
2. Attach the antenna to the pole;
3. Secure it with the provided steel clamp. Clamping diameter 35-70 mm.

![mANT antenna on a pole with the bracket, numbered arrows at the bolts and clamp](/img/f1b9c851a1837362.webp)

![Close-up of the quickMOUNT PRO bracket on a pole](/img/006d6b97c4c91436.webp)

Avoid connecting a loose Ethernet cable to the Ethernet port. Secure the cable to a wall or the pole, less than 2 m from the antenna, so the cable weight does not pull on the port or make the connector fall out. Use Cat6 shielded cables.

### mANT 19S

The mANT 19S comes with metal pole brackets that clamp around metal poles.

1. Attach the mount base to the back of the antenna;
2. Attach the antenna with the mounting brackets to the pole;
3. Secure the antenna with the brackets and screws;
4. Adjust the alignment.

![mANT 19S antenna on a pole with brackets, numbered arrows at the bolts](/img/605f9373d3b55718.webp)

Avoid connecting loose cables to the connectors. Secure the cable to a wall or the pole, less than 2 m from the antenna, so the cable weight does not pull on the connectors or make them fall out.

## Grounding

The installation infrastructure (towers and masts), as well as the router itself, must be properly grounded. The antenna has a grounding wire attachment screw behind the case door. Attach your grounding wire to the grounding screw, then attach the other end to the grounded mast. This substantially reduces the risk of ESD and lightning damage.

![Open case door with the cable connectors and a red arrow at the grounding screw](/img/f5b76b224e6106fb.webp)

The antenna includes a grounding connection (marked ⏚).

## Opening the cover

To open the cover, turn the captive screw by hand anti-clockwise and lift it.

![Drawing of the antenna cover with the captive screw](/img/c9aa40a174a2b89d.webp)

## Included parts

![Included parts: quickMOUNT PRO, K-41 screw kit and metal ring](/img/2da781ba7a16e5d7.webp)

- The mANT 15s comes with quickMOUNT PRO.
- The mANT 19S comes with metallic U-bolt type mounts.

## Accessories

The flex-guide cable can be purchased separately:

![Blue flex-guide cable with connectors at both ends](/img/beb93a76913dfa9e.webp)

## Specifications

| Parameter | mANT 15s | mANT 19S |
| --- | --- | --- |
| **Product code** | MTAS-5G-15D120 | MTAS-5G-19D120 |
| **Frequency range** | 5.17-5.825 GHz | 5.17-5.825 GHz |
| **Gain** | 15 dBi | 19 dBi |
| **Beamwidth** | 120° azimuth, 10° elevation | 120° azimuth, 5° elevation |
| **Polarization** | Vertical and horizontal | Vertical and horizontal |
| **Connector** | Two RP-SMA | Two RP-SMA |
| **Cross polarization** | > 30 dB | > 30 dB |
| **Front-to-back ratio** | > 30 dB | > 30 dB |
| **Port to port isolation** | > 40 dB min | > 40 dB min |
| **VSWR** | 1.43 typ, 1.8 max | 1.43 typ, 1.8 max |
| **Dimensions** | 140 × 348 × 82 mm | 152 × 598 × 78 mm |
| **Weight** | 734 g | 1270 g |
| **Mount** | quickMOUNT PRO, SXT type | Metal U-bolt pole brackets |

For more information about this product, specification and pictures please visit our web pages: https://mikrotik.com/product/MTAS-5G-15D120 and https://mikrotik.com/product/MTAS-5G-19D120

## Safety notice

To avoid pollution of the environment, please separate the device from household waste and dispose of it in a safe manner, such as in designated waste disposal sites. Familiarize yourself with the procedures for the proper transportation of the equipment to the designated disposal sites in your area.

## UKCA marking

![UKCA mark](/img/5d0fc80f851cbbdf.webp)

## Eurasian Conformity Mark

Информация о дате изготовления устройства указана в конце серийного номера на его наклейке через дробь. Первая цифра означает номер года (последняя цифра года), две последующие означают номер недели.

Изготовитель: MikroTikls SIA, Aizkraukles iela 23, Riga, LV-1006, Латвия, support@mikrotik.com. Сделано в Китае, Латвии или Литве. Cм. на упаковке.

Для получения подробных сведений о гарантийном обслуживании обратитесь к продавцу. Информация об импортерах продукции MikroTik в Российскую Федерацию: https://mikrotik.com/buy/europe/russia

Продукты MikroTik, которые поставляются в Евразийский таможенный союз, оцениваются с учетом соответствующих требований и помечены знаком EAC, как показано ниже:

![EAC conformity mark](/img/984ad54320693690.webp)

## Norma Oficial Mexicana

EFICIENCIA ENERGETICA CUMPLE CON LA NOM-029-ENER-2017.

La operacion de este equipo esta sujeta a las siguientes dos condiciones:

- Es posible que este equipo o dispositivo no cause interferencia perjudicial y.
- Este equipo debe aceptar cualquier interferencia, incluyendo la que pueda causar su operacion no deseada.

Fabricante: MikroTikls SIA, Brivibas gatve 214i, Riga, LV-1039, Latvia.

País De Origen: Letonia; Lituania; China (Republica Popular); Estados Unidos De America; Mexico.

Por favor contacte a su distribuidor local para preguntas regionales específicas. La lista de importadores se puede encontrar en nuestra página de inicio – https://mikrotik.com/buy/latinamerica/mexico.

## CE Declaration of Conformity

Manufacturer: Mikrotīkls SIA, Brivibas gatve 214i Riga, Latvia, LV1039.

The full text of the EU declaration of conformity is available at the following internet address: https://mikrotik.com/products
