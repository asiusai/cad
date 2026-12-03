import type { Definition } from '../../src/document.ts'
import p1 from "../../components/501646-1800/part.ts"
import p2 from "../../components/501648-1000/part.ts"
import p3 from "../../components/ul1007-26awg/part.ts"
import p4 from "../../components/51026/part.ts"
import p5 from "../../components/501646-2000/part.ts"
import p6 from "../../components/1534102-1/part.ts"
import p7 from "../../components/1-1534095-1/part.ts"
import p8 from "../../components/5-928999-1/part.ts"
import p9 from "../../components/harness-box/part.ts"
import p10 from "../../components/comma-power/part.ts"
import p11 from "../../components/obd-c-long/part.ts"

export default { id: "harness-vw-j533", name: "harness-vw-j533", project: "harnesses/vw-j533", kind: 'harness', wiringStatus: 'reference', drawing: { source: 'https://github.com/commaai/hardware/blob/fd24089b22c1539277e11d4891be604fec96e683/harness/v3/VW_J533_Harness.pdf', sha256: 'f486d465b126e4c8718293bc0865302295fc251eb8d85117f9d24a1f4dcc2377' }, components: [
    { part: { id: "connector-vw-j533", name: "connector-vw-j533", components: [
    { part: p1, quantity: 1 },
    { part: p2, quantity: 22, note: "Populated Molex terminals" },
    { part: p3, quantity: 3, note: "Colors: black, blue, blue/white, brown, brown/black, green, green/white, grey, orange, pink, purple, purple/brown, purple/white, red, red/black, white, white/black, yellow" },
    { part: p4, quantity: 0.05 },
    { part: p5, quantity: 1 },
    { part: p6, quantity: 1 },
    { part: p7, quantity: 1 },
    { part: p8, quantity: 20 }
  ] }, quantity: 1 },
    { part: p9, quantity: 1 },
    { part: p10, quantity: 1 },
    { part: p11, quantity: 1 }
  ] } satisfies Definition
