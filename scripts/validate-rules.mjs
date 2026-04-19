import { readRuleSources } from "./rules-lib.mjs";

const rules = await readRuleSources();
console.log(`Validated ${rules.length} rule source files.`);
