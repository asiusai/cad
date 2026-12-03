import type { Definition } from '../../src/document.ts'
import p1 from "../../components/501646-1800/part.ts"
import p2 from "../../components/501648-1000/part.ts"
import p3 from "../../components/ul1007-26awg/part.ts"
import p4 from "../../components/51026/part.ts"
import p5 from "../../components/501646-1600/part.ts"
import p6 from "../../components/2141576-1/part.ts"
import p7 from "../../components/2-1703930-1/part.ts"
import p8 from "../../components/harness-box/part.ts"
import p9 from "../../components/comma-power/part.ts"
import p10 from "../../components/obd-c-long/part.ts"

export default { id: "harness-rivian-a", name: "harness-rivian-a", project: "harnesses/rivian-a", kind: 'harness', wiringStatus: 'reference', drawing: { source: 'https://github.com/commaai/hardware/blob/fd24089b22c1539277e11d4891be604fec96e683/harness/v3/Rivian_A.pdf', sha256: 'c1cc90dff32ae9d5b28a35c2931b5b9719ec5b2ba863c14ef9974ec2b39df3da' }, components: [
    { part: { id: "connector-rivian-a", name: "connector-rivian-a", components: [
    { part: p1, quantity: 1 },
    { part: p2, quantity: 18, note: "Populated Molex terminals" },
    { part: p3, quantity: 3, note: "Colors: black, blue, blue/white, brown/black, green, green/white, grey, orange, pink, purple, purple/black, purple/brown, red, red/black, white, white/black, yellow" },
    { part: p4, quantity: 0.05 },
    { part: p5, quantity: 1 },
    { part: p6, quantity: 1 },
    { part: p7, quantity: 16 }
  ] }, quantity: 1 },
    { part: p8, quantity: 1 },
    { part: p9, quantity: 1 },
    { part: p10, quantity: 1 }
  ] } satisfies Definition
