# Programmeeropdracht: "Heeft deze laadpaal een MID-certificaat?"

**Tijd:** 90 minuten. **Taal en tools:** vrij. AI-tools mogen, maar je moet in het nagesprek elke keuze in je code kunnen uitleggen en aanpassen.

## Context

Lekkerladen boekt de kWh's van klanten in bij de NEa onder de REV-regeling. Dat mag alleen als de laadpaal een MID-gecertificeerde kWh-meter heeft. Klanten geven bij aanmelding zelf het merk en type van hun laadpaal in als vrije tekst. Dat levert rommelige invoer op: spelfouten, merk en type door elkaar, ontbrekende velden.

Jij bouwt de eerste versie van de check die per klant bepaalt of wij de sessies mogen accepteren.

## Wat je krijgt

- `klant_laadpalen.csv`: 57 regels met `customerId, brandInput, typeInput`, zoals klanten ze invulden.
- `mid_catalogus.json`: onze lijst met bekende modellen (`brand, model, maxCurrent, midCertified, midCertifiedPotential, notes`). Het is een werklijst, geen waarheid. Hij kan fouten of tegenstrijdigheden bevatten.

## Opdracht

Schrijf een programma (CLI of functie, plus tests) dat per regel in de CSV precies een van deze drie uitkomsten geeft:

| Uitkomst        | Betekenis                                                               |
| --------------- | ----------------------------------------------------------------------- |
| `certified`     | Eenduidige match met een model waarvan wij weten dat het MID heeft      |
| `not_certified` | Eenduidige match met een model waarvan wij weten dat het geen MID heeft |
| `needs_review`  | Alles wat je niet met vertrouwen kunt beslissen                         |

Schrijf een uitvoer-CSV met de kolommen `customerId, verdict, matchedModel, reason`. Er komt precies een uitvoerregel per invoerregel.

## Op te leveren

1. De code, met tests die iets zeggen over de lastige gevallen (niet alleen het happy path).
2. De uitvoer-CSV.
3. `NOTES.md` (maximaal een pagina):
   - Hoe je bepaalde wanneer iets `needs_review` is, en waarom.
   - Welke gevallen je het lastigst vond en welke aannames je maakte.
   - Wat je ons wilt vragen voordat dit in productie gaat.
4. **Onderzoek (maximaal 15 minuten):** kies twee regels waar je twijfelt, zoek zelf uit wat de werkelijkheid is (fabrikant, datasheet, certificaat) en beschrijf in `NOTES.md` wat je vond en of onze lijst klopt.

## Waar je zelf achter moet komen

Dit staat bewust niet in de opdracht:

- Wat MID betekent in deze context en waarom hetzelfde modelnummer met en zonder MID-meter kan bestaan.
- Welke fout duurder is: een onterecht `certified` of een onterecht `needs_review`.
- Hoe je omgaat met data waarvan je niet zeker weet of die klopt.

## Hoe we beoordelen

We kijken naar je redenering, niet alleen naar het aantal goede antwoorden. Een programma dat minder rijen automatisch beslist maar altijd uitlegt waarom, scoort beter dan een programma dat overal een antwoord op geeft.

Na afloop volgt een gesprek van ongeveer 20 minuten. Daarin vragen we je een regel toe te lichten en een kleine wijziging in je eigen code aan te brengen.
