import type { Definition } from '../../src/document.ts'
import p1 from "../../components/501646-1800/part.ts"
import p2 from "../../components/501648-1000/part.ts"
import p3 from "../../components/ul1007-26awg/part.ts"
import p4 from "../../components/51026/part.ts"
import p5 from "../../components/501646-1200/part.ts"
import p6 from "../../components/175048-1/part.ts"
import p7 from "../../components/6098-5903/part.ts"
import p8 from "../../components/8240-4932/part.ts"
import p9 from "../../components/8240-4912/part.ts"
import p10 from "../../components/8100-2730/part.ts"
import p11 from "../../components/ul1007-14awg/part.ts"
import p12 from "../../components/harness-box/part.ts"
import p13 from "../../components/obd-c-long/part.ts"

export default { id: "harness-tesla-b", name: "harness-tesla-b", project: "harnesses/tesla-b", kind: 'harness', wiringStatus: 'reference', drawing: { source: 'https://github.com/commaai/hardware/blob/fd24089b22c1539277e11d4891be604fec96e683/harness/v3/Tesla_B.pdf', sha256: '04e788fe0448e281e4476faa47afa91b48f31338dd2967b7af2289a420c6fbdb' }, components: [
    { part: { id: "connector-tesla-b", name: "connector-tesla-b", components: [
    { part: p1, quantity: 1 },
    { part: p2, quantity: 16, note: "Populated Molex terminals; Car-side Molex terminals" },
    { part: p3, quantity: 3, note: "Colors: black, green, grey, orange, red, white" },
    { part: p4, quantity: 0.05 },
    { part: p5, quantity: 1 },
    { part: p6, quantity: 1 },
    { part: p7, quantity: 1 },
    { part: p8, quantity: 1 },
    { part: p9, quantity: 1 },
    { part: p10, quantity: 4 },
    { part: p11, quantity: 1, note: "12 V and ground" }
  ] }, quantity: 1 },
    { part: p12, quantity: 1 },
    { part: p13, quantity: 1 }
  ] } satisfies Definition
