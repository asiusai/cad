import type { Definition } from '../../src/document.ts'
import p1 from "../../components/501646-1800/part.ts"
import p2 from "../../components/501648-1000/part.ts"
import p3 from "../../components/ul1007-26awg/part.ts"
import p4 from "../../components/51026/part.ts"
import p5 from "../../components/ram-uscar-housing/part.ts"
import p6 from "../../components/hx25402-2-5ys/part.ts"
import p7 from "../../components/hx25402-rt/part.ts"
import p8 from "../../components/3-2098269-1/part.ts"
import p9 from "../../components/2035170-1/part.ts"
import p10 from "../../components/harness-box/part.ts"
import p11 from "../../components/comma-power/part.ts"

export default { id: "harness-ram", name: "harness-ram", project: "harnesses/ram", kind: 'harness', wiringStatus: 'reference', drawing: { source: 'https://github.com/commaai/hardware/blob/fd24089b22c1539277e11d4891be604fec96e683/harness/v3/RAM_Harness.pdf', sha256: '9b96ff73ace860b5d07bdb4ee896d958bd54b5037861cd80d5c68b2a8e53acf5' }, components: [
    { part: { id: "connector-ram", name: "connector-ram", components: [
    { part: p1, quantity: 1 },
    { part: p2, quantity: 10, note: "Populated Molex terminals" },
    { part: p3, quantity: 3, note: "Colors: black, brown, green, orange" },
    { part: p4, quantity: 0.05 },
    { part: p5, quantity: 1 },
    { part: p6, quantity: 1 },
    { part: p7, quantity: 5 },
    { part: p8, quantity: 1 },
    { part: p9, quantity: 5 }
  ] }, quantity: 1 },
    { part: p10, quantity: 1 },
    { part: p11, quantity: 1 }
  ] } satisfies Definition
