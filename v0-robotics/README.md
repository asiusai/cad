# v0 robotics enclosure and dock

The 91 x 84.6 x 30 mm enclosure slides down into the cradle with the Panda connector at the bottom. The driver camera, light bars, IR windows and fan grille face the robot mounting plane. Use an open frame or a low mounting plate to give the camera a view and the fan an air path.

The road and wide sensors share one mounting plane and sit 50.4 mm apart. Their lens axes are parallel and at the same installed height. The lid has a flared opening for the recessed road lens and a larger opening for the wide lens shoulder.

## Dragon connectors

Fit the Dragon with both factory stacked USB-A connectors and the RJ45 Ethernet jack. Omit the Asius side USB-C board and its spacer. The separate downward Panda USB-C plug connects to the robot dock. The right edge of the cradle leaves the three connector housings accessible. The enclosure moves the case screw beside Ethernet into a dedicated side-wall boss.

The openings clear the factory connector models. The Ethernet housing intersects the Panda PCB assembly and heatsink at their current positions. Resolve that internal interference before building the complete stack.

## Status lights

Eight windows beside the driver camera show the existing v0 indications. Four windows between the front lenses repeat those indications. Each front segment combines two adjacent rear segments. Each window lines up with one RGB LED. Orange segments show calibration progress. Steady blue means normal operation. Green means openpilot is engaged. Solid red indicates a system fault and can include a missing Panda. The CAD model opens at 62.5% calibration, with five orange rear segments and two full orange front segments plus one half-bright segment. Use **Status lights** in the CAD viewer to see the other examples.

Before fitting the cameras, slide one neutral frosted 21 x 9 x 1 mm diffuser sheet into each four-window bar from the center of the tray. The 20 x 8 x 1 mm v0 diffuser also covers all four windows. Seat each sheet against its stop and fix its exposed edge with a small dot of adhesive. Keep adhesive out of the light channels. Slide the front diffuser into the lid from the compute bay before closing the case. The separate IR windows use the original filters.

For the front display, install the robotics-aware v0 LED service on the Dragon. With the robotics enclosure fitted, run `sudo mkdir -p /persist/asius && sudo touch /persist/asius/robotics-enclosure`. The service reads this hardware marker on its next start.

## Fit the dock

1. Print the tray, lid, cradle and cable clamp. Fit two M3 x 4 mm heat-set inserts in the front of the cradle. The insert pilots are 4.0 mm in diameter.
2. Bolt the cradle to the robot. The four 4.5 mm holes accept M4 fasteners on a 105 x 21 mm pattern.
3. Put the enclosure in the cradle. Push down until both case seats touch and the front latch clicks.
4. Insert the robot harness plug into the Panda port by hand from below. The reference plug has a straight 12 x 6.5 x 14 mm molded body. Use the harness and plug orientation wired for the robot interface.
5. Slide the slotted clamp over the cable from the front. Raise its ledge to the bottom of the plug body. Fit two M3 x 10 mm socket head screws with M3 flat washers. Tighten with the case resting on both seats. The slots give 5 mm of vertical adjustment.
6. Pull the front latch outward and lift the enclosure. Insert it again and check that the latch closes with both seats touching. Verify the robot link with the fitted harness.

The rear key guides the case before the plug enters the port. The case stops take the seating load. For a different plug body, set the plug dimensions in `layout.ts` before making the clamp.
