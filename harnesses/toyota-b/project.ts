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

export default { id: "harness-toyota-b", name: "harness-toyota-b", project: "harnesses/toyota-b", kind: 'harness', wiringStatus: 'reference', drawing: { source: 'https://github.com/commaai/hardware/blob/fd24089b22c1539277e11d4891be604fec96e683/harness/v3/Toyota_B_Harness.pdf', sha256: '39126557ad6ae4400dd0ac44080437e860cb3a6923a42b0ab523a78f456a8fb6' }, components: [
    { part: { id: "connector-toyota-b", name: "connector-toyota-b", components: [
    { part: p1, quantity: 1 },
    { part: p2, quantity: 10, note: "Populated Molex terminals" },
    { part: p3, quantity: 3, note: "Colors: black, blue, brown, green, green/white, grey, orange, pink, purple, purple/brown, red/black, white, yellow" },
    { part: p4, quantity: 0.05 },
    { part: p5, quantity: 1 },
    { part: p6, quantity: 16 },
    { part: p7, quantity: 1 },
    { part: p8, quantity: 16 }
  ] }, quantity: 1 },
    { part: p9, quantity: 1 },
    { part: p10, quantity: 1 }
  ] } satisfies Definition
