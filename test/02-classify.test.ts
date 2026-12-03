import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { catalogStatus, classifyCustomerEntry } from '../src/classify.ts';
import type { CatalogEntry, Decision, Verdict } from '../src/classify.ts';

// Separates this file's results from the other test files in the console.
// The end line is logged on exit: the test runner prints the results only after the file has run.
console.log('\n--- 02-classify.test.ts: start ---');
process.on('exit', () => console.log('--- 02-classify.test.ts: end ---'));

// Hand-picked inputs against the real catalog. The real customer file is tested in 03-real-data.test.ts.
const catalog: CatalogEntry[] = JSON.parse(readFileSync(new URL('../data/mid_catalogus.json', import.meta.url), 'utf8'));

/** The decision for what a customer typed. */
const check = (brandInput: string, typeInput: string): Decision =>
  classifyCustomerEntry({ customerId: 'TEST', brandInput, typeInput }, catalog);

/** Checks the verdict and the matched catalog model ('' when no model is matched). */
function expectVerdict(brandInput: string, typeInput: string, verdict: Verdict, matchedModel: string): void {
  const decision = check(brandInput, typeInput);
  assert.equal(decision.verdict, verdict, `"${brandInput}" | "${typeInput}": ${decision.reason}`);
  assert.equal(decision.matchedModel, matchedModel);
}

/** The catalog's verdict for a made-up entry, to test flags and notes that no customer input reaches. */
const catalogVerdict = (midCertified: boolean, midCertifiedPotential: string, notes: string | null = null): Verdict =>
  catalogStatus({ brand: 'Test', model: 'One', midCertified, midCertifiedPotential, notes }).verdict;

// --- Matching the name ---------------------------------------------------------------------------

test('clear certified and not_certified', () => {
  expectVerdict('Alfen', 'Eve Single Pro Line', 'certified', 'Alfen Eve Single Pro Line');
  expectVerdict('Easee', 'Charge Max', 'certified', 'Easee Charge Max');
  expectVerdict('Charge Amps', 'Halo', 'not_certified', 'Charge Amps Halo');
  expectVerdict('Ohme', 'ePod', 'not_certified', 'Ohme ePod');
  assert.equal(check('Ohme', 'ePod').reason, 'Exact match; no MID according to the catalog');
});

test('case, spaces, punctuation and "+" do not matter', () => {
  expectVerdict('ALFEN', 'eve single PRO-LINE', 'certified', 'Alfen Eve Single Pro Line');
  expectVerdict('ChargeAmps', 'Dawn', 'certified', 'Charge Amps Dawn');
  expectVerdict('Zaptec', 'Go2', 'certified', 'Zaptec Go 2');
  expectVerdict('Peblar', 'Home+', 'certified', 'Peblar Home Plus');
  expectVerdict('Wall box', 'Pulsar Max', 'not_certified', 'Wallbox Pulsar Max');
  // Brand and model typed in one field.
  expectVerdict('Wallbox Pulsar Plus', '', 'not_certified', 'Wallbox Pulsar Plus');
});

test('aliases find the model, the catalog still decides', () => {
  expectVerdict('Alfen N.V.', 'Eve Single S-line 11kW', 'certified', 'Alfen Eve Single S Line');
  expectVerdict('go-e', 'CH-PRO', 'certified', 'Go-e Pro CH-PRO');
  expectVerdict('Shell Recharge', 'Home Advanced 3.0', 'certified', 'Newmotion / Shell NM Home Advanced 3.0');
  expectVerdict('Peblar', 'Home+ 22kW', 'certified', 'Peblar Home Plus');
  expectVerdict('Nexblue', 'Edge Max, 22kW', 'certified', 'Nexblue Edge Max');
  expectVerdict('KEBA', 'P30 b-series', 'not_certified', 'KEBA KeContact P30 b-series');
  // The alias finds the model, but the catalog says that MID is optional for it.
  expectVerdict('Tesla', 'Wall Connector gen 3', 'needs_review', 'Tesla Wall Connector 3');
  expectVerdict('NewMotion', 'Home Advanced 2.0', 'needs_review', 'Newmotion / Shell NM Home Advanced 2.0 (optioneel)');
});

test('missing input and unknown models need review', () => {
  expectVerdict('', '', 'needs_review', '');
  assert.equal(check('', '').reason, 'Brand and model are missing');
  expectVerdict('Easee', '', 'needs_review', '');
  expectVerdict('', 'Eve Single Pro Line', 'needs_review', ''); // a unique model name, but no brand
  expectVerdict('Eigen merk', 'zelfbouw', 'needs_review', '');
  // The catalog knows this model under the brand DIC only.
  expectVerdict('Easee', 'Charge Easee 50122', 'needs_review', '');
  expectVerdict('DIC', 'Charge Easee 50122', 'certified', 'DIC Charge Easee 50122');
});

test('no fuzzy matching: typos, extra text and partial names need review', () => {
  expectVerdict('EVBox', 'Liviq', 'needs_review', ''); // Liviqo has MID, Livo has not
  expectVerdict('Zaptec', 'Go 2 22kW', 'needs_review', '');
  expectVerdict('Keba', 'P30 c-series Cable', 'needs_review', '');
  expectVerdict('Tesla', 'Wallconnector', 'needs_review', '');
  expectVerdict('ABB', 'Terra AC', 'needs_review', ''); // Terra AC Wallbox or Terra AC MID Wallbox?
  expectVerdict('EV Box', 'Elvi', 'needs_review', ''); // the catalog only knows Elvi MID
});

test('a shortened model name needs review', () => {
  expectVerdict('Smappee', 'EV Wall', 'needs_review', 'Smappee EV Wall'); // EV Wall Lite has no MID
  expectVerdict('Peblar', 'Home', 'needs_review', 'Peblar Home'); // Home Plus has MID
  expectVerdict('Zaptec', 'Go', 'needs_review', 'Zaptec Go'); // Go 2 has MID
  assert.match(check('Zaptec', 'Go').reason, /may have shortened the name/);
  // Livo and Livo 2 are both without MID, so a shortened name cannot change the outcome.
  expectVerdict('EVBOX', 'Livo', 'not_certified', 'EVBox Livo');
});

test('two catalog entries with the same name need review', () => {
  expectVerdict('Besen', 'BS-20', 'needs_review', ''); // listed twice, with different notes
  // Every other catalog entry is found under its own name, and under no other entry's name.
  const notFoundAsItself = catalog
    .filter((entry) => check(entry.brand, entry.model).matchedModel !== `${entry.brand} ${entry.model}`)
    .map((entry) => `${entry.brand} ${entry.model}`);
  assert.deepEqual(notFoundAsItself, ['Besen BS-20', 'Besen BS-20']);
});

// --- The catalog's own MID information -----------------------------------------------------------

test('only true + "Yes" and false + "No" are trusted', () => {
  assert.equal(catalogVerdict(true, 'Yes'), 'certified');
  assert.equal(catalogVerdict(false, 'No'), 'not_certified');
  assert.equal(catalogVerdict(true, 'No'), 'needs_review');
  assert.equal(catalogVerdict(false, 'Yes'), 'needs_review');
  assert.equal(catalogVerdict(true, 'Yes (optional)'), 'needs_review');
  // A catalog row without the flag is not read as "no MID".
  const withoutFlag: CatalogEntry = JSON.parse('{ "brand": "Test", "model": "One", "midCertifiedPotential": "No", "notes": null }');
  assert.equal(catalogStatus(withoutFlag).verdict, 'needs_review');
  // Real entries with another combination.
  expectVerdict('Charge Amps', 'Luna', 'needs_review', 'Charge Amps Luna'); // false + "Yes"
  expectVerdict('Blue Current', 'HMove', 'needs_review', 'Blue Current HMove'); // true + "Yes (optional)"
});

test('catalog notes can block a verdict, never grant one', () => {
  // Notes that agree with the flags, or are not about MID, change nothing.
  expectVerdict('Mennekes', 'Amtron 4Business 710 11', 'certified', 'Mennekes Amtron 4Business 710 11'); // "MID per mennekes.org"
  expectVerdict('KEBA', 'KeContact P30 c-series', 'certified', 'KEBA KeContact P30 c-series'); // "RFID optional"
  assert.equal(catalogVerdict(false, 'No', '11 kW; no MID upgrade possible'), 'not_certified'); // Peblar Home

  // Notes that contradict or doubt the flags block the verdict.
  expectVerdict('Cube Charging', 'Cube Smart', 'needs_review', 'Cube Charging Cube Smart'); // "MID status not confirmed"
  expectVerdict('Smappee', 'EV Wall Home', 'needs_review', 'Smappee EV Wall Home'); // no MID, but "MID-certified meter included"
  assert.match(check('Smappee', 'EV Wall Home').reason, /^Catalog is not clear about MID/);
  assert.equal(catalogVerdict(false, 'No', 'MID meter optional via retailer'), 'needs_review'); // Besen BS-20

  // So does wording we do not recognise. And a note never repairs flags that are not trusted.
  assert.equal(catalogVerdict(true, 'Yes', 'MID pending'), 'needs_review');
  assert.equal(catalogVerdict(false, 'Yes', 'MID certified by NMI'), 'needs_review');
});

test('optional MID: only the model named MID is certified', () => {
  // Both Tesla entries have the note "MID optional variant".
  expectVerdict('Tesla', 'Wall Connector 3 MID', 'certified', 'Tesla Wall Connector 3 MID');
  expectVerdict('Tesla', 'Wall Connector 3', 'needs_review', 'Tesla Wall Connector 3');
  expectVerdict('ABL', 'emH3 MID', 'certified', 'ABL emH3 MID');
  expectVerdict('ABL', 'emH3', 'needs_review', 'ABL emH3'); // "MID optional"
  // The name is not enough when the note asks for proof: "MID is optioneel, bewijs benodigd".
  expectVerdict('Loxone', 'Wallbox Air MID', 'needs_review', 'Loxone Wallbox Air MID');
});

test('an external MID meter does not certify the charger', () => {
  expectVerdict('Wallbox', 'Pulsar Plus', 'not_certified', 'Wallbox Pulsar Plus');
  expectVerdict('Wallbox', 'Pulsar Plus + Em4', 'needs_review', '');
  expectVerdict('Wallbox', 'Em4 (optioneel bij Pulsars)', 'needs_review', 'Wallbox Em4 (optioneel bij Pulsars)');
});
