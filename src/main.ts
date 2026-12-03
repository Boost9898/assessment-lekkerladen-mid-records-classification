import { readFileSync, writeFileSync } from 'node:fs';
import { classifyCustomerEntry } from './classify.ts';
import type { CatalogEntry } from './classify.ts';
import { parseCustomers, toCsv } from './csv.ts';

// Usage: node src/main.ts [customers.csv] [catalog.json] [output.csv]
const [
  customersPath = 'data/klant_laadpalen.csv',
  catalogPath = 'data/mid_catalogus.json',
  outputPath = 'results/results.csv',
] = process.argv.slice(2);

console.log(`
╔════════════════════════════════════════════════╗
║  Assessment Lekkerladen | Bram van Oosterhout  ║
╚════════════════════════════════════════════════╝
`);

// Read and parse catalog data and customer data
const catalog: CatalogEntry[] = JSON.parse(readFileSync(catalogPath, 'utf8'));
console.log(`${catalog.length} catalog entries`);

const customers = parseCustomers(readFileSync(customersPath, 'utf8'));
console.log(`${customers.length} customer entries \n`);

// Classify each customer entry against the catalog
const decisions = customers.map((customer) => classifyCustomerEntry(customer, catalog));
writeFileSync(outputPath, toCsv(decisions));
console.log(`Classified ${decisions.length} customer entries:`);

// Output summary of classification results
for (const verdict of ['certified', 'not_certified', 'needs_review']) {
  console.log(`- ${verdict}: ${decisions.filter(d => d.verdict === verdict).length}`);
}
