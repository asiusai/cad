import type { Definition } from '../../src/document.ts'
import p1 from "../../components/501646-1800/part.ts"
import p2 from "../../components/501648-1000/part.ts"
import p3 from "../../components/ul1007-26awg/part.ts"
import p4 from "../../components/51026/part.ts"
import p5 from "../../components/501646-1200/part.ts"
import p6 from "../../components/034824-0124/part.ts"
import p7 from "../../components/560023-0421/part.ts"
import p8 from "../../components/harness-box/part.ts"
import p9 from "../../components/comma-power/part.ts"

export default { id: "harness-fca", name: "harness-fca", project: "harnesses/fca", kind: 'harness', wiringStatus: 'reference', drawing: { source: 'https://github.com/commaai/hardware/blob/fd24089b22c1539277e11d4891be604fec96e683/harness/v3/FCA_Harness.pdf', sha256: '616022d884acba5d6765113f7f30bcdd9d7f73eee5eb0e21e8de3ada0cf2f657' }, components: [
    { part: { id: "connector-fca", name: "connector-fca", components: [
    { part: p1, quantity: 1 },
    { part: p2, quantity: 18, note: "Populated Molex terminals; Car-side Molex terminals" },
    { part: p3, quantity: 3, note: "Colors: black, blue, brown, green, orange, pink" },
    { part: p4, quantity: 0.05 },
    { part: p5, quantity: 1 },
    { part: p6, quantity: 1 },
    { part: p7, quantity: 8 }
  ] }, quantity: 1 },
    { part: p8, quantity: 1 },
    { part: p9, quantity: 1 }
  ] } satisfies Definition
