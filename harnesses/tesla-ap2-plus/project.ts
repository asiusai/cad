import type { Definition } from '../../src/document.ts'
import p1 from "../../components/501646-1800/part.ts"
import p2 from "../../components/501648-1000/part.ts"
import p3 from "../../components/ul1007-26awg/part.ts"
import p4 from "../../components/51026/part.ts"
import p5 from "../../components/6098-4008/part.ts"
import p6 from "../../components/6098-7336/part.ts"
import p7 from "../../components/8240-0182/part.ts"
import p8 from "../../components/8230-4878/part.ts"
import p9 from "../../components/ul1007-22awg/part.ts"
import p10 from "../../components/harness-box/part.ts"
import p11 from "../../components/comma-power/part.ts"

export default { id: "harness-tesla-ap2-plus", name: "harness-tesla-ap2-plus", project: "harnesses/tesla-ap2-plus", kind: 'harness', wiringStatus: 'reference', drawing: { source: 'https://github.com/commaai/hardware/blob/fd24089b22c1539277e11d4891be604fec96e683/harness/v3/Tesla_AP2+.pdf', sha256: 'd8c1e9b456b1e865dc96a0bfb16dd7600f0cb639794463e873cc3136771a07d8' }, components: [
    { part: { id: "connector-tesla-ap2-plus", name: "connector-tesla-ap2-plus", components: [
    { part: p1, quantity: 1 },
    { part: p2, quantity: 10, note: "Populated Molex terminals" },
    { part: p3, quantity: 3, note: "Colors: black, blue, brown, brown/black, green, grey, orange, pink, purple, purple/brown, red, red/black, white, white/black, yellow" },
    { part: p4, quantity: 0.05 },
    { part: p5, quantity: 2 },
    { part: p6, quantity: 2 },
    { part: p7, quantity: 28 },
    { part: p8, quantity: 28 },
    { part: p9, quantity: 1, note: "12 V, ground, PT7 and PT8" }
  ] }, quantity: 1 },
    { part: p10, quantity: 1 },
    { part: p11, quantity: 1 }
  ] } satisfies Definition
