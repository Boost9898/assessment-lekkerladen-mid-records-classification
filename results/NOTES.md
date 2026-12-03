# NOTES – MID classification check

- **Runnen** (Node.js >= 24): `npm install`, `npm start` (export `results.csv`), `npm test`, `npm run typecheck`. Classifier: `src/classify.ts`, schematisch: [decision-tree.md](decision-tree.md).
- **Results:** 57 klanten => 18 `certified`, 9 `not_certified`, 30 `needs_review`.

## Wanneer `needs_review` en waarom
MID is een keuring van de ingebouwde kWh-meter, niet van het model. Dezelfde laadpaal bestaat soms met en zonder MID. Een onterecht `certified` betekent onterecht kWh's inboeken bij de NEa en potentieel financiële of juridische gevolgen. Een onterecht `needs_review` kost alleen handwerk. Het algoritme beslist daarom alleen `certified` als drie controles slagen. Anders: `needs_review`.

1. **De naam is exact die van één catalogusmodel.** Merk en type worden als één naam gelezen, hoofdletters, spaties en leestekens tellen niet mee. Bekende schrijfwijzen staan in een aliaslijst. Een naam die er alleen op lijkt, telt niet: Zaptec "Go" en "Go 2" schelen één teken en de MID-status. Ontbreekt merk of model, dan is er geen match.
2. **De catalogus is eenduidig over MID.** Alleen `midCertified: true` met "Yes", of `false` met "No" telt. Optioneel, tegenstrijdig of onbekend gaat naar review. Belangrijk is dat een note kan een oordeel tegenhouden, maar nooit geven.
3. **De naam kan niet ingekort zijn.** "EV Wall" is een model, maar ook het begin van "EV Wall Home" zijn, dat een andere MID-status heeft. De klant kan dan het langere model bedoelen.

## Lastigste gevallen en aannames
- Regel 3 werkt beide kanten op: Peblar "Home" (geen MID) gaat naar review omdat Home Plus bestaat; zo ook Zaptec "Go" en Ratio "Solar".
- Onbekende extra tekst wordt niet genegeerd ("Cable", "+ Em4"); een externe MID-meter zegt niets over de installatie.
- Aliassen zijn handmatig onderhouden lijsten van bekende alternatieve schrijfwijzen voor merk en model. Dit blijft handmatig werk en moet regelmatig worden bijgewerkt om nieuwe merken en varianten te dekken.
- We vertrouwen überhaupt op de invoer van gebruikers terwijl we geen feitelijke controle hebben van de laadpalen zelf.

## Onderzoek
**Tesla Wall Connector 3 MID (KLANT-025).**
De catalogus zegt MID (`true`, "Yes"), maar de note zegt "MID optional variant".

Tesla blijkt voor de MID-uitvoering een aparte EU-conformiteitsverklaring te hebben (model 1529455-5X-X), met een ingebouwde meter die door NMi Certin is goedgekeurd.

De gewone Gen 3 heeft een eigen verklaring, zonder MID. De catalogus klopt dus, maar het lijkt erop dat de note bedoelt dat dit model de MID-variant is en KLANT-025 is dus `certified`.

Klanten die "MID" niet noemden (011 en 031) kunnen de gewone uitvoering hebben en blijven `needs_review`.

Bronnen: [verklaring](https://energylibrary.tesla.com/docs/Public/Charging/WallConnector/Gen3/DoC/DoC-EU-Wall-Connector-Gen-3-EN-MID.pdf), [certificeringspagina](https://energylibrary.tesla.com/docs/Public/Directory/en-us/GUID-51660E88-E6D6-4943-99D5-2919CC349E80.html).

**Smappee EV Wall Home (KLANT-012).**
De catalogus spreekt zichzelf tegen. De entries zeggen geen MID (`false`, "No"), maar de note zegt "MID-certified meter included".

Smappee's datasheet voor de Home noemt alleen "kWH meter compliant with IEC 62053-21". Dat is een nauwkeurigheidsnorm, geen MID-keuring. De datasheet van de Business noemt MID wel: "MID metering, certified class B".

De entries lijken dus te kloppen en de note niet. Maar dat MID niet genoemd wordt, bewijst niet dat het ontbreekt. KLANT-012 blijft daarom `needs_review`.

Bronnen: [Home](https://www.smappee.com/technical_documentation_technical-specifications_ev-wall-home_en/), [Business](https://www.smappee.com/technical_documentation_technical-specifications_ev-wall-business_en/).

## Vragen voor productie
1. Is eigen opgave genoeg voor `certified`, of vragen we bewijs in de vorm van een API koppeling, foto typeplaatje, artikelnummer etc.?
2. Accepteert de NEa daadwerkelijk geen externe MID-meter? En mag een zelfbouwlaadpaal met interne MID-meter worden gebruikt?
3. Mag een exacte match zonder MID worden afgewezen als er een MID-variant bestaat (Peblar Home)?
4. Aangezien vrije invoer tot zeer complexe/vervuilde resultaten kan leiden, ben ik benieuwd of er mogelijkheden zijn deze invoer van data beter te structureren. Is het mogelijk om dit aan te passen naar een aanmeldformulier met stappen waarbij je merk => model => variant uit een lijst (o.b.v. de database) selecteert? In het geval van onbekende laadpalen kan er nog steeds vrije tekst worden ingevoerd, maar de meeste gevallen worden dan al correct gestructureerd.
