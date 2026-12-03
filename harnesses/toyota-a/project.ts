import type { Definition } from '../../src/document.ts'
import p1 from "../../components/501646-1800/part.ts"
import p2 from "../../components/501648-1000/part.ts"
import p3 from "../../components/ul1007-26awg/part.ts"
import p4 from "../../components/51026/part.ts"
import p5 from "../../components/1565894-1/part.ts"
import p6 from "../../components/1376109-1/part.ts"
import p7 from "../../components/1318774-1/part.ts"
import p8 from "../../components/1123343-1/part.ts"
import p9 from "../../components/harness-box/part.ts"
import p10 from "../../components/comma-power/part.ts"

export default { id: "harness-toyota-a", name: "harness-toyota-a", project: "harnesses/toyota-a", kind: 'harness', wiringStatus: 'reference', drawing: { source: 'https://github.com/commaai/hardware/blob/fd24089b22c1539277e11d4891be604fec96e683/harness/v3/Toyota_A_Harness.pdf', sha256: 'cb6259e9fc8f5de295a42da3431ef55e24dcd728b8ac78fe8c90dd0a7e5249f7' }, components: [
    { part: { id: "connector-toyota-a", name: "connector-toyota-a", components: [
    { part: p1, quantity: 1 },
    { part: p2, quantity: 14, note: "Populated Molex terminals" },
    { part: p3, quantity: 3, note: "Colors: black, blue, brown, green, grey, orange, pink, purple, white, yellow" },
    { part: p4, quantity: 0.05 },
    { part: p5, quantity: 1 },
    { part: p6, quantity: 10 },
    { part: p7, quantity: 1 },
    { part: p8, quantity: 10 }
  ] }, quantity: 1 },
    { part: p9, quantity: 1 },
    { part: p10, quantity: 1 }
  ] } satisfies Definition
