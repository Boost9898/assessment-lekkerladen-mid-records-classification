import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parse } from 'csv-parse/sync';
import { classifyCustomerEntry } from '../src/classify.ts';
import type { CatalogEntry, Verdict } from '../src/classify.ts';
import { parseCustomers } from '../src/csv.ts';

// Separates this file's results from the other test files in the console.
// The end line is logged on exit: the test runner prints the results only after the file has run.
console.log('\n--- 03-real-data.test.ts: start ---');
process.on('exit', () => console.log('--- 03-real-data.test.ts: end ---'));

// The real customer file against the real catalog.
const read = (path: string): string => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const catalog: CatalogEntry[] = JSON.parse(read('data/mid_catalogus.json'));
const customers = parseCustomers(read('data/klant_laadpalen.csv'));
const decisions = customers.map((customer) => classifyCustomerEntry(customer, catalog));

test('all 57 customers get exactly one explained result', () => {
  const certified = [
    'KLANT-006', 'KLANT-008', 'KLANT-009', 'KLANT-013', 'KLANT-014', 'KLANT-015',
    'KLANT-016', 'KLANT-020', 'KLANT-025', 'KLANT-028', 'KLANT-030', 'KLANT-040',
    'KLANT-041', 'KLANT-042', 'KLANT-044', 'KLANT-046', 'KLANT-052', 'KLANT-055',
  ];
  const notCertified = [
    'KLANT-022', 'KLANT-029', 'KLANT-035', 'KLANT-037', 'KLANT-038',
    'KLANT-039', 'KLANT-043', 'KLANT-045', 'KLANT-054',
  ];
  const idsWith = (verdict: Verdict): string[] =>
    decisions.filter((decision) => decision.verdict === verdict).map((decision) => decision.customerId);

  // One result per customer, in the order of the input file.
  assert.equal(customers.length, 57);
  assert.equal(new Set(customers.map((customer) => customer.customerId)).size, 57);
  assert.deepEqual(decisions.map((decision) => decision.customerId), customers.map((customer) => customer.customerId));

  // 18 certified and 9 not_certified; the other 30 need review.
  assert.deepEqual(idsWith('certified'), certified);
  assert.deepEqual(idsWith('not_certified'), notCertified);
  assert.equal(idsWith('needs_review').length, 30);

  // Every result is explained.
  for (const decision of decisions) {
    assert.notEqual(decision.reason, '', decision.customerId);
    if (decision.verdict !== 'needs_review') assert.notEqual(decision.matchedModel, '', decision.customerId);
  }
});

test('results.csv is what the program writes', () => {
  const onDisk = parse(read('results/results.csv'), { columns: true });
  assert.deepEqual(onDisk, decisions, 'results/results.csv is out of date: run "npm start"');
});
