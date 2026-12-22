# Zadero Training, nieuwe website (TitleShot)

Website voor Zadero Training, boks- en kickboksschool van oud-prof Zacky Derouich aan de Veldweg 6N in Hedel. Gebouwd voor TitleShot. Zeven pagina's plus een Engelse homepage, met een proeflesplanner als hoofdfunctie.

Live: https://tinasheplmn-dev.github.io/sites/zadero/

## Concept
**Kickboksen bij een oud-prof.** De site draait om wat Zadero onderscheidt: je traint bij iemand die zelf in Carré won, maar die beginners en kinderen op hun gemak stelt. Hoofdactie overal: plan je proefles.

Huisstijl: de bestaande identiteit (zwart, turquoise ZD-logo, koppen in hoofdletters) blijft herkenbaar, maar warmer en rijker uitgevoerd: een diep petrolzwart in plaats van puur zwart, een dieper turquoise dat minder neon oogt, en gebroken wit voor lichte secties. Koppen in Kanit, tekst in Hind. De ringtouwen (drie turquoise lijnen) zijn de signatuur.

## Pagina's
- `index.html`: hero met Zacky in de ring en live volgende les, bewijsstrook, waarom Zacky, acht lessen, weekrooster met vandaag, Carré-film en verhaal, reviews, abonnementskiezer, drie stappen, proefles-oproep.
- `lessen.html`: alle acht lessen met voor wie, wat en wanneer.
- `rooster.html`: weekrooster met filters (alle, volwassenen, kids, Ladies Only); elke les opent de planner met die les gekozen.
- `tarieven.html`: kiezer, abonnementen volwassenen en kids, losse les en strippenkaart, tabellen 6 en 12 maanden, voorwaarden (inklapbaar).
- `over-zacky.html`: van Olympia via Carré en China naar Hedel, met de Carré-film en een tijdlijn.
- `proefles.html`: de planner.
- `en/index.html`: Engelse homepage met NL/EN-knop en hreflang.
Overal: topbalk met Google-score, chatwidget rechtsonder (WhatsApp, met foto van Zacky), mobiele actiebalk.

## De proeflesplanner (alleen voorkant)
Gebouwd naar het voorbeeld van de Ling Ho- en Kickboxing University-sites, in drie stappen:
1. Over jou: voor jezelf of je kind, naam, mail, mobiel (optioneel), ervaring. Bij een kind: naam en leeftijd van het kind.
2. Les en moment: alleen lessen die passen (kids 3 t/m 6 Family Boxing Fun, 7 t/m 15 Youth; Advanced alleen met ervaring; personal training en Special Boxing als intake). Momenten uit het echte rooster, de komende twee weken, minstens twee uur vooruit, feestdagen overgeslagen.
3. Bevestigen: overzicht, gezondheidsvinkje, bij een kind toestemming van de ouder.
Daarna: ticket, agenda-bestand met herinnering, route, WhatsApp met ingevulde tekst, wat je meeneemt, voorbeelden van de mails (direct, 24 uur, 2 uur, dag erna), verplaatsen en annuleren. "Mijn proefles" verschijnt in het menu. Alles staat alleen in de browser (localStorage); er wordt niets verstuurd. Op de pagina staat het als voorbeeld vermeld.

Koppelen aan een echte agenda kan later via Virtuagym (dat Zadero al gebruikt) of een eigen backend.

## Keuzes en alternatieven
- **Geen zichtbare TitleShot-vermelding** op de site; het is Zacky's site. Alternatief: een kleine credit in de footer.
- **Donker als basis**, zoals de huidige site, met lichte secties voor lezen (tarieven, lessen). Alternatief: volledig licht.
- **Boxing** staat niet op het rooster; op de site loopt het via personal training. Alternatief: een eigen groepsles zodra die er is.
- **Engels alleen voor de homepage** (standaard voor gyms). Andere pagina's linken naar de Nederlandse versie.
- **Inschrijven** blijft via de bestaande Virtuagym-webshop.
- **Reviews**: alleen positieve, licht taalkundig gepolijst, een uitgelichte plus zes kaarten. Op de Engelse pagina vertaald met vermelding.

## Beeld
Eigen beeld van de huidige site (Zacky in de ring, bandages, portret, wedstrijdfoto), de Carré-film (11 seconden uit Zacky's eigen YouTube-video, zonder geluid en zonder de shots met zenderlogo) en stock van Unsplash in dezelfde koele toon. Zie `_bouw/stock/bronnen.md`. Bewerken: `python3.14 -P _bouw/beeld.py`.

## Draaien en uitrollen
- Pagina's worden gemaakt door `node _bouw/bouw.mjs` (teksten, rooster, prijzen en reviews staan daar op één plek).
- Lokaal: `node server.js` of via `.claude/launch.json` (naam `zadero`).
- Live zetten: `~/sites-deploy/publiceer.sh zadero`.
- Metingen in de browser: `_bouw/meet/` (contrast, meten, alles.js).

## Open punten voor de eigenaar
1. **Is de proefles gratis?** De huidige site zegt het niet; de site zegt nu niets over de prijs van de proefles.
2. **Prijzen bevestigen**: overgenomen van /tarieven/. De verborgen pagina met oudere bedragen is genegeerd.
3. **Boxing en Kickboxing Ladies Only** staan wel op de huidige site, maar niet in het Virtuagym-rooster. Worden ze nog gegeven?
4. **Personal training en Special Boxing**: prijzen op aanvraag. Wil Zacky er bedragen bij?
5. **Intake-momenten** voor personal training en Special Boxing zijn voorstellen binnen de openingstijden. Graag de echte beschikbaarheid.
6. **Feestdagen** in de planner: kerst, nieuwjaar, Pasen, Koningsdag, Hemelvaart en Pinksteren 2027 staan dicht. Klopt dat?
7. **Fleur** wordt in reviews genoemd als trainer. Wil Zacky haar op de site?
8. **KvK-nummer** niet gevonden; graag voor de footer.
9. **Carré-film**: geknipt uit Zacky's eigen YouTube-video. Bevestigen dat hij die mag gebruiken (de beelden zijn van de uitzending).
10. **Koppeling Virtuagym**: de planner kan proeflessen straks direct in Virtuagym zetten, als Zacky dat wil.
11. **Domein**: canonical en sitemap wijzen naar zaderotraining.nl. Bij livegang van deze site op dat domein zijn doorverwijzingen (301) van de oude WordPress-URL's nodig om de Google-posities te houden.
