import assert from "node:assert/strict";
import { TRANSLATIONS } from "../src/lib/i18n";
import { computePriceSuggestion } from "../src/lib/pricing-engine";
import { getIntegrationStatuses } from "../src/lib/integrations";

async function runUnitChecks() {
  console.log("1. Checking EN / TA translation dictionary parity...");
  const enKeys = Object.keys(TRANSLATIONS.en) as Array<keyof typeof TRANSLATIONS.en>;
  const taKeys = Object.keys(TRANSLATIONS.ta);
  assert.equal(enKeys.length, taKeys.length, "EN and TA key counts must match");
  for (const key of enKeys) {
    assert.ok(TRANSLATIONS.ta[key] && TRANSLATIONS.ta[key].length > 0, `Missing TA translation for ${key}`);
  }
  console.log(`   ✓ ${enKeys.length} translation keys verified in English & Tamil`);

  console.log("2. Checking AI Price Assistant & unavailable-data guard...");
  const emptyResult = computePriceSuggestion(42, []);
  assert.equal(emptyResult.available, false);
  assert.equal(emptyResult.positioning, "UNAVAILABLE");

  const validResult = computePriceSuggestion(42, [
    { avgPrice: 40, minPrice: 34, maxPrice: 48, recordedAt: "2026-11-20" },
    { avgPrice: 44, minPrice: 38, maxPrice: 52, recordedAt: "2026-11-26" },
  ]);
  assert.equal(validResult.available, true);
  assert.ok(validResult.suggestedMin && validResult.suggestedMax);
  console.log(`   ✓ Price suggestion verified: ₹${validResult.suggestedMin}-₹${validResult.suggestedMax}`);

  console.log("3. Checking external integration fallback reporting...");
  const integrations = getIntegrationStatuses();
  assert.ok(integrations.length >= 5);
  console.log(`   ✓ ${integrations.length} integration interfaces verified`);
}

runUnitChecks().catch((err) => {
  console.error(err);
  process.exit(1);
});
