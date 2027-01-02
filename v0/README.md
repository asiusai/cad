# v0

Asius v0 with Panda rev B (`hat/rev-b`), USB-C rev B (`usb-c/pcb/rev-b`), the GNSS shield board (`antenna/rev-a`), and the rev B enclosure (`v0-case`).

## USB-C board

- Rev B has no EDL circuit. The board is 38.9 x 14.03 mm, 7.5 mm shorter than rev A at the J1 end. J1, J2, and J3 keep their rev A positions, so the board uses the same placement and case USB openings.
- 13 signal pins and 4 Mill-Max 9022 ground posts sit at the J3 pads.
- The USB-C spacer is 46.4 x 14.03 mm. It extends 7.5 mm past the rev B board end, between the Dragon and the free space where the rev A EDL end was.

## Shield board

- 84.0 x 55.95 mm, two copper layers, 0.6 mm, R4 corners. Solid copper over the whole board.
- Notches give access to the Dragon camera connectors with the board fitted: the front notch for J7 and J16, the left notch for J14.
- The board sits at Z 47.98 on five printed spacers (`antenna/spacer`, 4.5 mm OD, 2.22 mm ID, 3.16 mm body height) standing on the Dragon. Four press-fit spacers (`3.68 mm` OD x `1.4 mm` pilot stub with `0.2 mm` tip chamfer) sit in the four `3.5 mm` Dragon holes (`H1`, `H2`, `H4` case holes and `H5` front-right heatsink hole). One flat spacer (`pilotHeight: 0`) sits on the `H6` NVMe heatsink hole. The `H3` (`3.2 mm` Ethernet tab) hole stays empty. Print the press-fit spacers upside down (flat 4.5 mm face on bed, pilot up), no supports, with `wall_generator: arachne` so the pilot slices as two concentric `0.38-0.39 mm` ASA walls.
- Two M2 x 10 mm domed screws pass through `H5` and `H6` into the heatsink to fix the shield board directly to the compute module (`3.51 mm` thread engagement in aluminum, `3.03 mm` clear of the Panda-side heatsink screws). A blind conical internal relief (`4.0 mm` tapering to `2.0 mm`) in the underside of the right mount-rail rib clears the `H5` screw head while leaving `0.45 mm` of solid unbroken track floor above it. The four M2 x 10 mm case screws clamp the lid and stack through the outer holes.
- A 25 x 25 x 4 mm pin-fed patch (Bat Wireless BWGNSCNX25-25W4, fitted by hand; other pin-fed patches fit the same hole) sits between the rail ribs, its centre at X 1.8, Y 15.0, the pin 2.5 mm to +X, clear of the UFS module and the flex.
- The roof and the mount rails sit 1.32 mm above the rev A envelope. The roof has a pocket over the patch (0.2 mm air, 0.5 mm plastic below the centre guide). The pocket also cuts the rounded rear shoulder of the roof; 1.0 mm of wall remains there.
- The plastic below the side tracks fills the rise, so the rail ribs rest on the board.
- The U.FL receptacle is on the Dragon side at X 10.5, Y 21.5, above an area of the Dragon without parts. A U.FL cable goes to Panda J1 around the rear edge of the Dragon.
- **Cabin camera flex (`cam1-flex/rev-b`)**: Straight tapered 111.0 mm cable (`9.6 mm` J1 tail, `7.0 mm` flexible body, `11.5 mm` J2 head). Loops 180 degrees out of J14, then routes cleanly past the `H6` NVMe spacer (`1.07 mm` clearance) and under the shield board via three 45-degree folds (`(-37.0, 14.12)`, `(-37.0, -14.5)`, `(0.0, -14.5)`) before dropping over the front edge of the Dragon into the driver camera CN1. Both ends have bottom contacts (`B.Cu`) and top PI stiffeners (`F.Cu`).

## Case shells

- **Front locks**: Solid rigid detent lugs on both open inner lid side walls (`|X| = 39.80..43.30` gusseted base, `6.0 mm` wide, clear of the Road and Wide cameras at `|X| <= 37.2`) that click into `0.65 mm` recessed detent pockets in the `2.0 mm` bottom side walls (`1.35 mm` unbroken exterior wall remains). Sliding the lid straight over the Road and Wide lenses along the lens axis flexes the bottom `2.0 mm` side walls outward `0.45 mm` (`22`-degree lead-in), then drops each `40`-degree detent into its pocket with `0.20 mm` relaxed wall clearance (zero creep) and `0.18 mm` axial clearance. Because engagement is lateral in X, tilting the rear of the lid to clear the GNSS patch does not bind the lock. Both lugs print solid with zero bridges or supports on `Case top` (`X118`), and both side-wall pockets print with zero supports on `Case bottom` (`Y-90`).
- **Speaker pocket (LS1)**: CMS-160903-18S-X8 (16 x 9 x 3.0 mm) sits in a 16.4 x 9.4 mm pocket with a 0.9 mm floor, 1.2 mm walls ending 0.2 mm below the Panda, and 0.2 mm lead-ins. Sound opening is 12 x 5 mm R1 inside the 13.6 x 6.6 mm speaker window.
- **Microphone port (MIC1)**: ZTS6872SE bottom port uses a 1.2 mm floor hole under the 0.6 mm PCB hole at X -31.645, Y 26.824, with a 2.6 mm collar ending 0.2 mm below the Panda.

## Clearances (model)

- LS1 and the bottom shell: 0 mm³ overlap. The speaker rests on the pocket floor.
- Shield board and lid: 0 mm³ overlap. Patch: 0.2 mm to the roof pocket at nominal size.
- Panda rev B top-side parts keep at least 0.3 mm to the floor.
- USB-C rev B parts (eFuses U3 and U4, C5, and 0402 parts): 0 mm³ overlap. Smallest gaps: Dragon 1.15 mm, heatsink 1.45 mm, wide camera flex 1.63 mm, case bottom 1.85 mm, lid 4.95 mm.
- USB-C ground posts and the shield board: 1.75 mm.
- Case screws (M2 x 10 mm): the tips go 2.78 mm into the 3 mm inserts.

## Known open points

- The KiCad export draws the 0.6 mm board as 0.63 mm (copper and mask). The model is 0.03 mm higher than nominal.
- Panda rev B CN1 is 0.1 mm from the rev A position. The fan plug stays at the rev A position.
