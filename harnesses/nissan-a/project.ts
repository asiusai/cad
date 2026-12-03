import type { Definition } from '../../src/document.ts'
import p1 from "../../components/501646-1800/part.ts"
import p2 from "../../components/501648-1000/part.ts"
import p3 from "../../components/ul1007-26awg/part.ts"
import p4 from "../../components/51026/part.ts"
import p5 from "../../components/1376103-2/part.ts"
import p6 from "../../components/1376109-1/part.ts"
import p7 from "../../components/1717112-2/part.ts"
import p8 from "../../components/1674311-1/part.ts"
import p9 from "../../components/harness-box/part.ts"
import p10 from "../../components/comma-power/part.ts"
import p11 from "../../components/obd-c-long/part.ts"

export default { id: "harness-nissan-a", name: "harness-nissan-a", project: "harnesses/nissan-a", kind: 'harness', wiringStatus: 'reference', drawing: { source: 'https://github.com/commaai/hardware/blob/fd24089b22c1539277e11d4891be604fec96e683/harness/v3/Nissan_A_Harness.pdf', sha256: '2958cbd2b0451f00477a0987e865f155786ce5253d69d89c509dac37e8d6153e' }, components: [
    { part: { id: "connector-nissan-a", name: "connector-nissan-a", components: [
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
