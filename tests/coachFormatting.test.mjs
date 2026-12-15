import assert from "node:assert/strict";
import { formatCoachAnalysis } from "../src/services/coachFormatting.js";

const input =
  "Løberen har et tempo på 359 sekunder per km. Løberens tempo er 416 sekunder pr. km. " +
  "Tempointervallet er 359–416 sekunder per km. Andre intervalformer er 359 til 416 sekunder pr. km og mellem 359 og 416 sekunder pr. km.";
const output = formatCoachAnalysis(input);

assert.equal(
  output,
  "Du har et tempo på 5:59 min/km. Dit tempo er 6:56 min/km. " +
  "Tempointervallet er 5:59–6:56 min/km. Andre intervalformer er 5:59–6:56 min/km og 5:59–6:56 min/km.",
);
console.log("Coach formatting OK");
