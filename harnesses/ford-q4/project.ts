import type { Definition } from '../../src/document.ts'
import p1 from "../../components/501646-1800/part.ts"
import p2 from "../../components/501648-1000/part.ts"
import p3 from "../../components/ul1007-26awg/part.ts"
import p4 from "../../components/51026/part.ts"
import p5 from "../../components/dj7201t-0.7-11/part.ts"
import p6 from "../../components/dj614-0.64-0.6a/part.ts"
import p7 from "../../components/2288276-1/part.ts"
import p8 from "../../components/1924955-5/part.ts"
import p9 from "../../components/harness-box/part.ts"
import p10 from "../../components/comma-power/part.ts"
import p11 from "../../components/obd-c-long/part.ts"

export default { id: "harness-ford-q4", name: "harness-ford-q4", project: "harnesses/ford-q4", kind: 'harness', wiringStatus: 'reference', drawing: { source: 'https://github.com/commaai/hardware/blob/fd24089b22c1539277e11d4891be604fec96e683/harness/v3/Ford_Q4_Harness.pdf', sha256: '3fe3b41d6ce49e2758843f9629e4180d266419793a1013360142eaa6415f9e8d' }, components: [
    { part: { id: "connector-ford-q4", name: "connector-ford-q4", components: [
    { part: p1, quantity: 1 },
    { part: p2, quantity: 10, note: "Populated Molex terminals" },
    { part: p3, quantity: 3, note: "Colors: black, blue, blue/white, brown, brown/black, green, green/white, grey, grey/white, orange, pink, purple, purple/brown, purple/white, red/black, white, white/black, yellow" },
    { part: p4, quantity: 0.05 },
    { part: p5, quantity: 1 },
    { part: p6, quantity: 16 },
    { part: p7, quantity: 1 },
    { part: p8, quantity: 16 }
  ] }, quantity: 1 },
    { part: p9, quantity: 1 },
    { part: p10, quantity: 1 },
    { part: p11, quantity: 1 }
  ] } satisfies Definition
