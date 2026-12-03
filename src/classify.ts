// All decision rules of the MID check. Everything the customer typed is read as one name, and that name
// must be exactly a name we accept for one catalog entry; anything less is needs_review.

// --- Data shapes --------------------------------------------------------------------------------

export type Verdict = 'certified' | 'not_certified' | 'needs_review';

/** One row of klant_laadpalen.csv, as the customer typed it. */
export interface Customer {
  customerId: string;
  brandInput: string;
  typeInput:  string;
}

/** One entry of mid_catalogus.json; only the fields the program reads. */
export interface CatalogEntry {
  brand:                  string;
  model:                  string;
  midCertified:           boolean;
  midCertifiedPotential:  string;
  notes:                  string | null;
}

/** One row of results.csv. */
export interface Decision {
  customerId:   string;
  verdict:      Verdict;
  matchedModel: string;
  reason:       string;
}

// --- Known other spellings ----------------------------------------------------------------------

/** Customer spellings of a brand that differ from the catalog (by more than case, spaces or punctuation.) */
const BRAND_ALIASES = [
  { typed: 'Alfen N.V.',      brand: 'Alfen' },
  { typed: 'go-e',            brand: 'Go-e Pro' },
  { typed: 'NewMotion',       brand: 'Newmotion / Shell NM' },
  { typed: 'Shell Recharge',  brand: 'Newmotion / Shell NM' },
];

/**
 * Customer spellings of a model that differ from the catalog (by more than case, spaces or punctuation.)
 * "brand" and "model" are the exact catalog names.
 */
const MODEL_ALIASES = [
  { brand: 'Alfen',                 typed: 'Eve Single S-line 11kW',  model: 'Eve Single S Line' },
  { brand: 'KEBA',                  typed: 'P30 b-series',            model: 'KeContact P30 b-series' },
  { brand: 'Newmotion / Shell NM',  typed: 'Home Advanced 2.0',       model: 'Home Advanced 2.0 (optioneel)' },
  { brand: 'Nexblue',               typed: 'Edge Max, 22kW',          model: 'Edge Max' },
  { brand: 'Peblar',                typed: 'Home+ 22kW',              model: 'Home Plus' },
  { brand: 'Tesla',                 typed: 'Wall Connector gen 3',    model: 'Wall Connector 3' },
];

// --- The catalog's own MID information ----------------------------------------------------------

// Words in a note about MID. The catalog mixes English and Dutch.
// "\b" is a word boundary, so that a word is not found inside another one: "no" in "note", "certified" in
// "uncertified", "available" in "unavailable". OPTIONAL_WORDS is open at the end, so that "variants" counts.
const NEGATION_WORDS     = /\b(no|not|non|geen|niet|without|zonder)\b/i;         // "no MID upgrade possible"
const DOUBT_WORDS        = /not confirmed|bewijs|proof/i;                        // "MID status not confirmed", "bewijs benodigd"
const OPTIONAL_WORDS     = /\b(optional|optioneel|variant|version|available)/i;  // "MID optional variant", "MID version"
const CONFIRMATION_WORDS = /\b(certified|compliant|included|per)\b/i;            // "MID certified by NMI", "MID per SMA datasheet"

/**
 * Does this note agree with flags that say MID? Wording we do not recognise does not.
 * A note that MID is optional or a variant means the charger exists with and without MID. Only the
 * model name can then tell which one this is: "Wall Connector 3 MID" is the one with MID.
 */
function confirmsMid(note: string, modelNameSaysMid: boolean): boolean {
  if (NEGATION_WORDS.test(note) || DOUBT_WORDS.test(note)) return false;
  if (OPTIONAL_WORDS.test(note)) return modelNameSaysMid;
  return CONFIRMATION_WORDS.test(note);
}

/**
 * Does this note agree with flags that say no MID? Only a plain denial does: a negation without doubt
 * ("MID status not confirmed") and without optional wording ("no MID on the 11 kW version" may be about
 * one version only).
 */
function deniesMid(note: string): boolean {
  return NEGATION_WORDS.test(note) && !DOUBT_WORDS.test(note) && !OPTIONAL_WORDS.test(note);
}

/**
 * What the catalog says about one entry. The two flags decide, and only two combinations are trusted;
 * optional, contradictory, unknown or missing information is needs_review.
 * The notes can block a verdict, but never grant one.
 */
export function catalogStatus(entry: CatalogEntry): { verdict: Verdict; reason: string } {
  const { midCertified, midCertifiedPotential: potential } = entry;

  // "=== true" and "=== false" on purpose: a missing flag in the JSON must not count as "no MID".
  const flagsSayMid = midCertified === true && potential === 'Yes';
  const flagsSayNoMid = midCertified === false && potential === 'No';

  // Only the ';'-separated notes that mention MID are read, so "RFID optional" or "cable included" are
  // not mistaken for MID information. Each of them must agree with the flags; without such notes
  // there is nothing that can disagree.
  const midNotes = (entry.notes ?? '').split(';').filter((note) => /\bmid\b/i.test(note));
  const modelNameSaysMid = /\bmid\b/i.test(entry.model);

  if (flagsSayMid && midNotes.every((note) => confirmsMid(note, modelNameSaysMid))) {
    return { verdict: 'certified', reason: 'MID-certified according to the catalog' };
  }
  if (flagsSayNoMid && midNotes.every((note) => deniesMid(note))) {
    return { verdict: 'not_certified', reason: 'no MID according to the catalog' };
  }
  return {
    verdict: 'needs_review',
    reason: `Catalog is not clear about MID (midCertified: ${midCertified}, potential: "${potential}", notes: "${entry.notes ?? ''}")`,
  };
}

// --- Name matching ------------------------------------------------------------------------------

/** Lowercase letters and digits only; "+" is read as "plus": "Wall box Pulsar+" -> "wallboxpulsarplus". */
const nameKey = (text: string): string =>
  text
    .toLowerCase()
    .replace(/\+/g, 'plus')
    .replace(/[^a-z0-9]/g, '');

/** Every name we accept for a catalog entry: its own "brand model", plus the known other spellings of either. */
function acceptedNames(entry: CatalogEntry): string[] {
  const brands = [entry.brand];
  for (const alias of BRAND_ALIASES) {
    if (alias.brand === entry.brand) brands.push(alias.typed);
  }
  const models = [entry.model];
  for (const alias of MODEL_ALIASES) {
    if (alias.brand === entry.brand && alias.model === entry.model) models.push(alias.typed);
  }
  return brands.flatMap((brand) => models.map((model) => nameKey(`${brand} ${model}`)));
}

// --- Customer entry classification --------------------------------------------------------------

/** Classifies one customer row. Anything short of one exactly named, trustworthy catalog entry is needs_review. */
export function classifyCustomerEntry(customer: Customer, catalog: CatalogEntry[]): Decision {
  const result = (verdict: Verdict, reason: string, matchedModel = ''): Decision => ({
    customerId: customer.customerId,
    verdict,
    matchedModel,
    reason,
  });

  // 1a. Name: brand and type are read as one text. Check if anything is left after normalization.
  const typed = nameKey(`${customer.brandInput} ${customer.typeInput}`);
  if (typed === '') {
    return result('needs_review', 'Brand and model are missing');
  }

  // 1b. Find the catalog entries that go by exactly this name. Without one, there is no match.
  const named = catalog.filter((entry) => acceptedNames(entry).includes(typed));
  if (named.length === 0) {
    return result('needs_review', 'No catalog entry has exactly this brand and model');
  }

  // 1c. Ensure there is exactly one catalog entry with this name. Multiple entries indicate multiple variants or ambiguity.
  if (named.length > 1) {
    return result(
      'needs_review',
      `Catalog has ${named.length} entries for ${named[0].brand} ${named[0].model}; unclear which one applies`,
    );
  }
  const entry = named[0];
  const matchedModel = `${entry.brand} ${entry.model}`;

  // 2. Catalog: the MID information of that entry must be unambiguous.
  const status = catalogStatus(entry);
  if (status.verdict === 'needs_review') {
    return result('needs_review', status.reason, matchedModel);
  }

  // 3a. Variants: "EV Wall" is a model, but also the start of "EV Wall Home". When such a longer-named
  //    model has a different MID status, the customer may have typed a shortened name.
  const conflicting = catalog.filter(
    (other) =>
      other.brand === entry.brand &&
      nameKey(other.model).startsWith(nameKey(entry.model)) &&
      catalogStatus(other).verdict !== status.verdict,
  );

  // 3b. If there are conflicting longer-named models with a different MID status, flag for review.
  if (conflicting.length > 0) {
    const names = conflicting.map((other) => other.model).join(', ');
    return result(
      'needs_review',
      `"${entry.model}" is also the start of ${names} (different MID status); the customer may have shortened the name`,
      matchedModel,
    );
  }

  // 4. Decision.
  return result(status.verdict, `Exact match; ${status.reason}`, matchedModel);
}
