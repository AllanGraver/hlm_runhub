import assert from "node:assert/strict";
import { formatCoachAnalysis } from "../src/services/coachFormatting.js";

const input =
  "Løberen har et tempo på 359 sekunder per km. Løberens tempo er 416 sekunder pr. km.";
const output = formatCoachAnalysis(input);

assert.equal(output, "Du har et tempo på 5:59 min/km. Dit tempo er 6:56 min/km.");
console.log("Coach formatting OK");
