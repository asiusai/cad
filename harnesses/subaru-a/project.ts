import type { Definition } from '../../src/document.ts'
import p1 from "../../components/501646-1800/part.ts"
import p2 from "../../components/501648-1000/part.ts"
import p3 from "../../components/ul1007-26awg/part.ts"
import p4 from "../../components/51026/part.ts"
import p5 from "../../components/1376106-1/part.ts"
import p6 from "../../components/1376109-1/part.ts"
import p7 from "../../components/1318386-1/part.ts"
import p8 from "../../components/1123343-1/part.ts"
import p9 from "../../components/harness-box/part.ts"
import p10 from "../../components/comma-power/part.ts"

export default { id: "harness-subaru-a", name: "harness-subaru-a", project: "harnesses/subaru-a", kind: 'harness', wiringStatus: 'reference', drawing: { source: 'https://github.com/commaai/hardware/blob/fd24089b22c1539277e11d4891be604fec96e683/harness/v3/Subaru_A_Harness.pdf', sha256: 'd999a94a5b9b30563ed2455ccba84f4d0ed78b3bea6146b97f3e8974ff53df80' }, components: [
    { part: { id: "connector-subaru-a", name: "connector-subaru-a", components: [
    { part: p1, quantity: 1 },
    { part: p2, quantity: 10, note: "Populated Molex terminals" },
    { part: p3, quantity: 3, note: "Colors: black, blue, brown, green, green/white, grey, orange, pink, purple, red, white, yellow" },
    { part: p4, quantity: 0.05 },
    { part: p5, quantity: 1 },
    { part: p6, quantity: 16 },
    { part: p7, quantity: 1 },
    { part: p8, quantity: 16 }
  ] }, quantity: 1 },
    { part: p9, quantity: 1 },
    { part: p10, quantity: 1 }
  ] } satisfies Definition
