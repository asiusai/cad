import type { Definition } from '../../src/document.ts'
import p1 from "../../components/501646-1800/part.ts"
import p2 from "../../components/501648-1000/part.ts"
import p3 from "../../components/ul1007-26awg/part.ts"
import p4 from "../../components/51026/part.ts"
import p5 from "../../components/501646-1200/part.ts"
import p6 from "../../components/gt25-16ds-hu-r/part.ts"
import p7 from "../../components/gt25hb-2428scf/part.ts"
import p8 from "../../components/harness-box/part.ts"
import p9 from "../../components/comma-power/part.ts"

export default { id: "harness-honda-bosch-c", name: "harness-honda-bosch-c", project: "harnesses/honda-bosch-c", kind: 'harness', wiringStatus: 'reference', drawing: { source: 'https://github.com/commaai/hardware/blob/fd24089b22c1539277e11d4891be604fec96e683/harness/v3/Honda_Bosch_C_Harness.pdf', sha256: '0308caa4ab3b0b5db2e2e311ad10141b3c0d65b53b3649fb8ccd19e0cfc0cfbc' }, components: [
    { part: { id: "connector-honda-bosch-c", name: "connector-honda-bosch-c", components: [
    { part: p1, quantity: 1 },
    { part: p2, quantity: 18, note: "Populated Molex terminals" },
    { part: p3, quantity: 3, note: "Colors: black, blue, brown, green, grey, orange, pink, white" },
    { part: p4, quantity: 0.05 },
    { part: p5, quantity: 1 },
    { part: p6, quantity: 1 },
    { part: p7, quantity: 16 }
  ] }, quantity: 1 },
    { part: p8, quantity: 1 },
    { part: p9, quantity: 1 }
  ] } satisfies Definition
