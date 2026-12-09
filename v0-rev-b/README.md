# v0 rev B

V0 with Panda rev B and the GNSS shield board (`antenna/rev-a`, native source `kicad/antenna`). All other parts are the v0 parts. The outer case has the v0 size.

## Shield board

- 84.0 x 55.95 mm, two copper layers, 0.6 mm, R4 corners. Solid copper over the whole board.
- Notches give access to the Dragon camera connectors with the board fitted: the front notch for J7 and J16, the left notch for J14.
- The board rests on the cabin camera flex, which lies on the UFS module (flex top Z 47.98). Four M2 spacers (about 3.16 mm) stand on the Dragon at the case screw holes. The lid posts and the rail ribs press the board, and the M2 x 10 mm case screws clamp the stack.
- A 25 x 25 x 4 mm pin-fed patch (Bat Wireless BWGNSCNX25-25W4, fitted by hand; other pin-fed patches fit the same hole) sits between the rail ribs, its centre at X 1.8, Y 15.0, the pin 2.5 mm to +X, clear of the UFS module and the flex.
- The roof and the mount rails are 1.32 mm higher than v0. The roof has a pocket over the patch (0.2 mm air, 0.5 mm plastic below the centre guide). The pocket also cuts the rounded rear shoulder of the roof; 1.0 mm of wall remains there.
- The plastic below the side tracks fills the rise, so the rail ribs rest on the board.
- The U.FL receptacle is on the Dragon side at X 10.5, Y 21.5, above an area of the Dragon without parts. A U.FL cable goes to Panda J1 around the rear edge of the Dragon.
- Two spare holes sit above the heatsink screws.

## Bottom shell for Panda rev B

- LS1 (CMS-160903-18S-X8, 16 x 9 x 3.0 mm): 16.4 x 9.4 mm pocket with a 0.9 mm floor, 1.2 mm walls 0.2 mm below the Panda, 0.2 mm lead-ins. Sound opening 12 x 5 mm R1 inside the 13.6 x 6.6 mm speaker window.
- MIC1 (ZTS6872SE, bottom port): 1.2 mm floor hole under the 0.6 mm PCB hole at X -31.645, Y 26.824, with a 2.6 mm collar 0.2 mm below the Panda. The rev A hole is closed.
- The rev A speaker pocket, frame and sound opening are closed.

## Clearances (model)

- LS1 and the bottom shell: 0 mm³ overlap. The speaker rests on the pocket floor.
- Shield board and lid: 0 mm³ overlap. Patch: 0.2 mm to the roof pocket at nominal size.
- Panda rev B top-side parts keep at least 0.3 mm to the floor.

## Known open points

- The KiCad export draws the 0.6 mm board as 0.63 mm (copper and mask). The model is 0.03 mm higher than nominal.
- Panda rev B CN1 is 0.1 mm from the rev A position. The fan plug stays at the rev A position.
