import type { Definition } from '../../src/document.ts'
import p1 from "../../components/501646-1800/part.ts"
import p2 from "../../components/501648-1000/part.ts"
import p3 from "../../components/ul1007-26awg/part.ts"
import p4 from "../../components/51026/part.ts"
import p5 from "../../components/harness-box/part.ts"
import p6 from "../../components/comma-power/part.ts"

export default { id: "harness-developer", name: "harness-developer", project: "harnesses/developer", kind: 'harness', wiringStatus: 'reference', drawing: { source: 'https://github.com/commaai/hardware/blob/fd24089b22c1539277e11d4891be604fec96e683/harness/v3/Developer_Harness.pdf', sha256: '62c4b186a319f201b99abf91c4357ddd35bfe8b00b349f402854df28674df074' }, components: [
    { part: { id: "connector-developer", name: "connector-developer", components: [
    { part: p1, quantity: 1 },
    { part: p2, quantity: 10, note: "Populated Molex terminals" },
    { part: p3, quantity: 3, note: "Colors: black, blue, brown, green, orange, pink, red" },
    { part: p4, quantity: 0.05 }
  ] }, quantity: 1 },
    { part: p5, quantity: 1 },
    { part: p6, quantity: 1 }
  ] } satisfies Definition
