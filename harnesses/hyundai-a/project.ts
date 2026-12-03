import type { Definition } from '../../src/document.ts'
import p1 from "../../components/501646-1800/part.ts"
import p2 from "../../components/501648-1000/part.ts"
import p3 from "../../components/ul1007-26awg/part.ts"
import p4 from "../../components/51026/part.ts"
import p5 from "../../components/501646-1200/part.ts"
import p6 from "../../components/mg656971-5/part.ts"
import p7 from "../../components/st731462-3/part.ts"
import p8 from "../../components/harness-box/part.ts"
import p9 from "../../components/comma-power/part.ts"

export default { id: "harness-hyundai-a", name: "harness-hyundai-a", project: "harnesses/hyundai-a", kind: 'harness', wiringStatus: 'reference', drawing: { source: 'https://github.com/commaai/hardware/blob/fd24089b22c1539277e11d4891be604fec96e683/harness/v3/Hyundai_A_Harness.pdf', sha256: '46a97ae7ac1488242c25f0cd0f2b22efe0610754c87df75c4f98d27076fd6f93' }, components: [
    { part: { id: "connector-hyundai-a", name: "connector-hyundai-a", components: [
    { part: p1, quantity: 1 },
    { part: p2, quantity: 18, note: "Populated Molex terminals" },
    { part: p3, quantity: 3, note: "Colors: black, blue, brown, green, orange, pink, purple" },
    { part: p4, quantity: 0.05 },
    { part: p5, quantity: 1 },
    { part: p6, quantity: 1 },
    { part: p7, quantity: 12 }
  ] }, quantity: 1 },
    { part: p8, quantity: 1 },
    { part: p9, quantity: 1 }
  ] } satisfies Definition
