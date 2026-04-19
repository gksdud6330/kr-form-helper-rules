import { GENERATED_BUNDLE_PATH, buildCompiledRules, buildPreset, nextReleaseMeta, readExistingBundle, readRuleSources, writeJson } from "./rules-lib.mjs";

const sources = await readRuleSources();
const existingBundle = await readExistingBundle();
const candidateRules = sources.map((source) => ({
  id: source.id,
  origin: source.origin,
  selector: source.selector,
  fieldType: source.fieldType,
  valueOverride: source.valueOverride,
  disable: source.disable,
  priority: source.priority,
}));
const meta = nextReleaseMeta(candidateRules, existingBundle);
const compiledRules = buildCompiledRules(sources, meta);
const preset = buildPreset(compiledRules, meta);

await writeJson(GENERATED_BUNDLE_PATH, preset);

console.log(`Built ${compiledRules.length} compiled rules (version ${preset.version}).`);
