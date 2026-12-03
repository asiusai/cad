import type { Definition } from '../../src/document.ts'
import p1 from "../../components/501646-1800/part.ts"
import p2 from "../../components/501648-1000/part.ts"
import p3 from "../../components/ul1007-26awg/part.ts"
import p4 from "../../components/51026/part.ts"
import p5 from "../../components/mx34020pf1/part.ts"
import p6 from "../../components/m34p75c4f5/part.ts"
import p7 from "../../components/mx34020sf1/part.ts"
import p8 from "../../components/m34s75c4f5/part.ts"
import p9 from "../../components/harness-box/part.ts"
import p10 from "../../components/comma-power/part.ts"

export default { id: "harness-honda-nidec", name: "harness-honda-nidec", project: "harnesses/honda-nidec", kind: 'harness', wiringStatus: 'reference', drawing: { source: 'https://github.com/commaai/hardware/blob/fd24089b22c1539277e11d4891be604fec96e683/harness/v3/Honda_Nidec_Harness.pdf', sha256: 'ca67613af90e7229db85dc067be1846f1b66c689fb48f7e60c1bc3d8269e52a2' }, components: [
    { part: { id: "connector-honda-nidec", name: "connector-honda-nidec", components: [
    { part: p1, quantity: 1 },
    { part: p2, quantity: 10, note: "Populated Molex terminals" },
    { part: p3, quantity: 3, note: "Colors: black, blue, brown, green, grey, orange, pink, purple, red, white, yellow" },
    { part: p4, quantity: 0.05 },
    { part: p5, quantity: 1 },
    { part: p6, quantity: 12 },
    { part: p7, quantity: 1 },
    { part: p8, quantity: 12 }
  ] }, quantity: 1 },
    { part: p9, quantity: 1 },
    { part: p10, quantity: 1 }
  ] } satisfies Definition
