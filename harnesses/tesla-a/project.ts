import type { Definition } from '../../src/document.ts'
import p1 from "../../components/501646-1800/part.ts"
import p2 from "../../components/501648-1000/part.ts"
import p3 from "../../components/ul1007-26awg/part.ts"
import p4 from "../../components/51026/part.ts"
import p5 from "../../components/6098-5602/part.ts"
import p6 from "../../components/8230-4923/part.ts"
import p7 from "../../components/8230-4925/part.ts"
import p8 from "../../components/8230-4878/part.ts"
import p9 from "../../components/6098-5611/part.ts"
import p10 from "../../components/8240-0214/part.ts"
import p11 from "../../components/8240-0215/part.ts"
import p12 from "../../components/8240-0182/part.ts"
import p13 from "../../components/ul1007-16awg/part.ts"
import p14 from "../../components/harness-box/part.ts"
import p15 from "../../components/obd-c-long/part.ts"

export default { id: "harness-tesla-a", name: "harness-tesla-a", project: "harnesses/tesla-a", kind: 'harness', wiringStatus: 'reference', drawing: { source: 'https://github.com/commaai/hardware/blob/fd24089b22c1539277e11d4891be604fec96e683/harness/v3/Tesla_A.pdf', sha256: '0770782b168fd86c71f118ef0838e5a03f3f5c2888b4f4c6c371caa6b8c93e93' }, components: [
    { part: { id: "connector-tesla-a", name: "connector-tesla-a", components: [
    { part: p1, quantity: 1 },
    { part: p2, quantity: 8, note: "Populated Molex terminals" },
    { part: p3, quantity: 3, note: "Colors: black, green, grey, orange, red, white" },
    { part: p4, quantity: 0.05 },
    { part: p5, quantity: 1 },
    { part: p6, quantity: 3 },
    { part: p7, quantity: 2 },
    { part: p8, quantity: 2 },
    { part: p9, quantity: 1 },
    { part: p10, quantity: 3 },
    { part: p11, quantity: 2 },
    { part: p12, quantity: 2 },
    { part: p13, quantity: 1, note: "12 V and ground" }
  ] }, quantity: 1 },
    { part: p14, quantity: 1 },
    { part: p15, quantity: 1 }
  ] } satisfies Definition
