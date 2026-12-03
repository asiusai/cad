import type { Definition } from '../../src/document.ts'
import p1 from "../../components/connector-obd-ii/part.ts"
import p2 from "../../components/obd-c-long/part.ts"

export default { id: "harness-obd-ii", name: "harness-obd-ii", project: "harnesses/obd-ii", kind: 'harness', wiringStatus: 'incomplete', components: [
    { part: p1, quantity: 1 },
    { part: p2, quantity: 1 }
  ] } satisfies Definition
