import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseCustomers, toCsv } from '../src/csv.ts';

// Separates this file's results from the other test files in the console.
// The end line is logged on exit: the test runner prints the results only after the file has run.
console.log('\n--- 01-csv.test.ts: start ---');
process.on('exit', () => console.log('--- 01-csv.test.ts: end ---'));

test('reads quoted commas, empty fields, blank lines and CRLF', () => {
  const csv = [
    'customerId,brandInput,typeInput',
    '',
    'K-1,Nexblue,"Edge Max, 22kW"',
    'K-2,,Business',
    'K-3,Easee,',
    'K-4, Alfen ,Eve',
    '',
  ].join('\r\n');

  assert.deepEqual(parseCustomers(csv), [
    { customerId: 'K-1', brandInput: 'Nexblue', typeInput: 'Edge Max, 22kW' },
    { customerId: 'K-2', brandInput: '', typeInput: 'Business' },
    { customerId: 'K-3', brandInput: 'Easee', typeInput: '' },
    { customerId: 'K-4', brandInput: 'Alfen', typeInput: 'Eve' },
  ]);
});

test('a customer file without the required columns is an error', () => {
  // Otherwise every row would silently become needs_review.
  assert.throws(() => parseCustomers('id,brand,type\nK-1,Alfen,Eve Single Pro Line\n'), /customerId, brandInput and typeInput/);
});

test('writes exactly the four output columns', () => {
  const csv = toCsv([{ customerId: 'K-1', verdict: 'needs_review', matchedModel: '', reason: 'a, b' }]);
  assert.equal(csv, 'customerId,verdict,matchedModel,reason\nK-1,needs_review,,"a, b"\n');
});
