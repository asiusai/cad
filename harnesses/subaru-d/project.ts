import type { Definition } from '../../src/document.ts'
import p1 from "../../components/501646-1800/part.ts"
import p2 from "../../components/501648-1000/part.ts"
import p3 from "../../components/ul1007-26awg/part.ts"
import p4 from "../../components/51026/part.ts"
import p5 from "../../components/1376103-1/part.ts"
import p6 from "../../components/1376109-1/part.ts"
import p7 from "../../components/1318917-1/part.ts"
import p8 from "../../components/1123343-1/part.ts"
import p9 from "../../components/harness-box/part.ts"
import p10 from "../../components/comma-power/part.ts"

export default { id: "harness-subaru-d", name: "harness-subaru-d", project: "harnesses/subaru-d", kind: 'harness', wiringStatus: 'reference', drawing: { source: 'https://github.com/commaai/hardware/blob/fd24089b22c1539277e11d4891be604fec96e683/harness/v3/Subaru_D_Harness.pdf', sha256: '5ab87672c2115ba00f54087d2744bba9851ea54a4051820a9af422c199950ee6' }, components: [
    { part: { id: "connector-subaru-d", name: "connector-subaru-d", components: [
    { part: p1, quantity: 1 },
    { part: p2, quantity: 10, note: "Populated Molex terminals" },
    { part: p3, quantity: 3, note: "Colors: black, blue, blue/white, brown, brown/black, green, green/white, grey, grey/white, orange, pink, purple, purple/brown, purple/white, red, red/black, white, white/black, yellow" },
    { part: p4, quantity: 0.05 },
    { part: p5, quantity: 1 },
    { part: p6, quantity: 24 },
    { part: p7, quantity: 1 },
    { part: p8, quantity: 24 }
  ] }, quantity: 1 },
    { part: p9, quantity: 1 },
    { part: p10, quantity: 1 }
  ] } satisfies Definition
