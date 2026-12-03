import type { Definition } from '../../src/document.ts'
import p1 from "../../components/501646-1800/part.ts"
import p2 from "../../components/501648-1000/part.ts"
import p3 from "../../components/ul1007-26awg/part.ts"
import p4 from "../../components/51026/part.ts"
import p5 from "../../components/1534840-1/part.ts"
import p6 from "../../components/1534841-1/part.ts"
import p7 from "../../components/1-928918-1/part.ts"
import p8 from "../../components/8z0-972-112/part.ts"
import p9 from "../../components/5-928999-1/part.ts"
import p10 from "../../components/harness-box/part.ts"
import p11 from "../../components/comma-power/part.ts"

export default { id: "harness-vw", name: "harness-vw", project: "harnesses/vw", kind: 'harness', wiringStatus: 'reference', drawing: { source: 'https://github.com/commaai/hardware/blob/fd24089b22c1539277e11d4891be604fec96e683/harness/v3/VW_Harness.pdf', sha256: '304032e5c1f92528c9726954d881d058a41a68f05de678c052668b49ed28bc9a' }, components: [
    { part: { id: "connector-vw", name: "connector-vw", components: [
    { part: p1, quantity: 1 },
    { part: p2, quantity: 10, note: "Populated Molex terminals" },
    { part: p3, quantity: 3, note: "Colors: black, blue, brown, green, grey, orange, pink, white" },
    { part: p4, quantity: 0.05 },
    { part: p5, quantity: 1 },
    { part: p6, quantity: 1 },
    { part: p7, quantity: 12 },
    { part: p8, quantity: 1 },
    { part: p9, quantity: 12 }
  ] }, quantity: 1 },
    { part: p10, quantity: 1 },
    { part: p11, quantity: 1 }
  ] } satisfies Definition
