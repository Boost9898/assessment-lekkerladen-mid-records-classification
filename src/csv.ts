import { parse } from 'csv-parse/sync';
import { stringify } from 'csv-stringify/sync';
import type { Customer, Decision } from './classify.ts';

export function parseCustomers(csv: string): Customer[] {

  // Parse the CSV string into an array of customer objects.
  const customers: Customer[] = parse(csv, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
    bom: true,
  });

  // Ensure the required columns are present in the first row of the CSV to avoid processing invalid data.
  const first = customers[0];
  if (first && (first.customerId === undefined || first.brandInput === undefined || first.typeInput === undefined)) {
    throw new Error('The customer entries csv must have the columns customerId, brandInput and typeInput');
  }

  return customers;
}

// Convert an array of decision objects into a CSV string.
export function toCsv(decisions: Decision[]): string {
  return stringify(decisions, {
    header: true,
    columns: ["customerId", "verdict", "matchedModel", "reason"],
  });
}
