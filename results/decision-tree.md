# Rule-based decision tree

Dit geeft visueel het schema weer dat `classifyCustomerEntry()` en `catalogStatus()` in `src/classify.ts` volgen, in de volgorde waarin de code de controles uitvoert.

Elke klantregel doorloopt het schema van boven naar beneden. De eerste controle die niet slaagt, eindigt in `needs_review`; alleen een regel die alle controles doorstaat, krijgt `certified` of `not_certified`.

```mermaid
flowchart TD
    start(["Customer row: brand and type"]) --> join["Join brand and type into one name"]
    join --> norm["Normalise: lowercase, '+' becomes 'plus',<br/>only letters and digits remain"]
    norm --> empty{"Is anything<br/>left?"}
    empty -->|no| r1(["needs_review<br/>brand and model are missing"])
    empty -->|yes| found{"Catalog model with exactly this<br/>name (or a known alias)?"}
    found -->|no| r2(["needs_review<br/>no exact match"])
    found -->|yes| multi{"More than one?"}
    multi -->|yes| r3(["needs_review<br/>unclear which model"])
    multi -->|no| flagsYes{"midCertified: true and<br/>midCertifiedPotential: 'Yes'?"}
    flagsYes -->|yes| notesYes{"Do the notes about<br/>MID agree?"}
    flagsYes -->|no| flagsNo{"midCertified: false and<br/>midCertifiedPotential: 'No'?"}
    flagsNo -->|no| r4(["needs_review<br/>optional, contradictory<br/>or unknown"])
    flagsNo -->|yes| notesNo{"Do the notes about<br/>MID agree?"}
    notesYes -->|no| r5(["needs_review<br/>notes contradict<br/>or are unclear"])
    notesNo -->|no| r6(["needs_review<br/>notes contradict<br/>or are unclear"])
    notesYes -->|yes| longerYes{"Longer model name with<br/>a different MID outcome?"}
    notesNo -->|yes| longerNo{"Longer model name with<br/>a different MID outcome?"}
    longerYes -->|yes| r7(["needs_review<br/>name may be shortened"])
    longerYes -->|no| cert(["certified"])
    longerNo -->|yes| r8(["needs_review<br/>name may be shortened"])
    longerNo -->|no| notcert(["not_certified"])

    classDef certified fill:#d4edda,stroke:#1e7e34,color:#155724
    classDef notCertified fill:#f8d7da,stroke:#bd2130,color:#721c24
    classDef review fill:#fff3cd,stroke:#d39e00,color:#856404
    class cert certified
    class notcert notCertified
    class r1,r2,r3,r4,r5,r6,r7,r8 review
```

## Toelichting

1. **Naam.** Merk en type worden als één tekst gelezen. Na het normaliseren maken hoofdletters, spaties en leestekens geen verschil. Een catalogusmodel "heet zo" als de naam volledig gelijk is aan zijn eigen merk en model, of aan een schrijfwijze uit de twee aliaslijsten.
2. **Catalogus.** Alleen `true` met "Yes" en `false` met "No" worden vertrouwd. Elke andere combinatie is `needs_review`, ook een ontbrekende waarde of "Yes (optional)".
3. **Notes.** Alleen de door `;` gescheiden notes waarin "MID" staat, worden gelezen. Zonder zulke notes is er niets dat kan tegenspreken. Notes kunnen een oordeel alleen tegenhouden, nooit geven.
   - Bij `true` + "Yes": een note met een ontkenning of twijfel is het nooit eens. Noemt de note MID optioneel, een variant of een versie, dan is die het alleen eens als de modelnaam zelf "MID" bevat. Anders moet de note MID bevestigen (certified, compliant, included, per).
   - Bij `false` + "No": een note is het alleen eens als die MID ontkent, zonder twijfel en zonder "optioneel", "variant" of "versie".
   - Een note over MID in andere bewoordingen is het met geen van beide eens.
4. **Langere modelnaam.** Het algoritme zoekt andere modellen van hetzelfde merk waarvan de naam met de gevonden modelnaam begint. Heeft zo'n model een andere MID-uitkomst (stap 2 en 3), dan kan de klant de naam hebben ingekort.

## Redenen in results.csv

| Uitkomst | `reason` | `matchedModel` |
|---|---|---|
| `needs_review` | Brand and model are missing | leeg |
| `needs_review` | No catalog entry has exactly this brand and model | leeg |
| `needs_review` | Catalog has … entries for …; unclear which one applies | leeg |
| `needs_review` | Catalog is not clear about MID (…) | gevuld |
| `needs_review` | "…" is also the start of … (different MID status); the customer may have shortened the name | gevuld |
| `certified` | Exact match; MID-certified according to the catalog | gevuld |
| `not_certified` | Exact match; no MID according to the catalog | gevuld |
