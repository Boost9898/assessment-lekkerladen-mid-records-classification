# MID-check voor laadpalen

Uitwerking assessment Lekkerladen, door Bram van Oosterhout.

- De opdracht zelf staat in [opdracht.md](opdracht.md).
- Mijn geschreven antwoorden staan in [NOTES.md](results/NOTES.md)
- De resultaten van de classificatie staan in [results/results.csv](results/results.csv).

## Projectstructuur

| Map | Inhoud |
|---|---|
| `data/` | De aangeleverde invoer: het klantbestand en de catalogus/database |
| `src/` | Het algoritme (`classify.ts`), CSV lezen en schrijven (`csv.ts`) en het startpunt (`main.ts`) |
| `test/` | Tests voor de CSV-functies, de beslisregels en het echte klantbestand |
| `results/` | De uitvoer-CSV, de toelichting en de decision tree |

## Installatie en gebruik

Vereist: Node.js 24 of hoger.
Er is geen buildstap; Node.js voert de TypeScript-bestanden direct uit.

```bash
npm install          # dependencies installeren
npm start            # klantbestand classificeren (results/results.csv)
npm test             # tests uitvoeren
npm run typecheck    # typecontrole
```

## Resultaten

Van de 57 klanten zijn er 18 `certified`, 9 `not_certified` en 30 `needs_review`.

- [results/results.csv](results/results.csv): de uitkomst per klant, met het gevonden model en de reden
- [results/NOTES.md](results/NOTES.md): wanneer iets `needs_review` is en waarom, de lastigste gevallen, het onderzoek en de vragen voor productie
- [results/decision-tree.md](results/decision-tree.md): de beslisregels als stroomschema
