# Weber Tuinrenovatie, nieuwe homepage en offerte-aanvraag (presentatie-versie)

Gebouwd op 14 november 2026 met de website-bouwen skill, op basis van webertuinrenovatie.nl (alle 8 pagina's, de algemene voorwaarden en het RTL 4-item) en de 15 Google-reviews uit de bijlage. Doel: een homepage om te tonen vóór de pitch voor het volledige ontwerp. Knoppen naar subpagina's zijn bewust nog dood en tonen een korte melding ("komt in het volledige ontwerp").

## Bekijken

```bash
node websites/weber-website/server.js
```

Open daarna http://localhost:8980 (homepage), http://localhost:8980/offerte.html (aanvraag) en http://localhost:8980/beheer (Martin, wachtwoord `weber` zolang `BEHEER_TOKEN` niet is gezet).

**Uitrollen:** de site heeft nu een kleine Node-backend (`server.js`, geen dependencies) voor het aanvraagsysteem. Dat vraagt een Node-host (Railway, Render, Fly of een VPS), niet een puur statische host. Omgevingsvariabelen: `PORT`, `BEHEER_TOKEN` (verplicht in productie), optioneel `MELDING_URL` (webhook die bij elke nieuwe aanvraag een JSON-bericht krijgt, bijvoorbeeld naar Make of Zapier voor een mail of WhatsApp naar Martin).

## Offerte-aanvraag (toegevoegd 7 december 2026)

Een eigen aanvraagsysteem, powered by Mettafel, in plaats van een los contactformulier. Doel: de aanvraag komt in één keer compleet binnen, zodat Martin belt met een voorstel in plaats van met vragen, en de klant direct weet wat er gaat gebeuren.

**Voor de klant (`offerte.html`), vier stappen langs het koord:**
1. Wat: negen keuzetegels (terras, oprit, gazon, schutting, overkapping, ontwerp, afwatering, onderhoud, anders) plus de schakelaar "de hele tuin mag op de schop".
2. Je tuin: lengte × breedte rekent zelf het oppervlak uit, situatie (bestaand, nieuwbouw, onderdeel), bereikbaarheid (minikraan, kruiwagen, door het huis), tot zes foto's (worden in de browser verkleind naar 1600 px, dus ook grote telefoonfoto's gaan snel), toelichting.
3. Planning: wanneer klaar, budgetindicatie (optioneel) en voorkeur voor het bezoek (overdag, na 17.00, zaterdag).
4. Gegevens: naam, telefoon, e-mail, adres, akkoord.

Rechts (op mobiel via de knop in de actiebalk) groeit live de **werkbon**: de samenvatting in Weber-stijl. Na versturen: aanvraagnummer (W-2026-0001), de drie volgende stappen, en een WhatsApp-knop met het nummer voorgevuld. Zonder JavaScript post het formulier gewoon en geeft de server een leesbare bevestiging.

**Voor Martin (`/beheer`):** alle aanvragen nieuwste bovenaan, tellers per status (nieuw, gebeld, bezoek gepland, offerte verstuurd, akkoord, afgerond, niet doorgegaan), zoeken op naam of plaats. Per aanvraag: alle antwoorden en foto's, knoppen Bel, WhatsApp (met een bericht dat al naar de aanvraag en de bezoekvoorkeur verwijst) en Route (Google Maps naar het adres), bezoek plannen (datum en tijd: zet de status, maakt een agenda-bestand `.ics` en past het WhatsApp-bericht aan), en een notitieveld dat automatisch opslaat. Vernieuwt elke 30 seconden.

**Techniek:** `POST /api/aanvraag` (multipart), `GET /api/aanvraag` (met token), `POST /api/aanvraag/<id>/status|notitie|bezoek`, `GET /api/aanvraag/<id>/bezoek.ics`. Opslag in `_data/aanvraag.json`, foto's in `_data/uploads/` (alleen met token op te vragen). Het beheerscherm staat in `_beheer/beheer.tpl`.

**Demo-data:** er staan drie demo-aanvragen in `_data/aanvraag.json` (W-2026-0001 met twee testfoto's, 0002 met gepland bezoek, 0003 met notitie). Leegmaken: verwijder `_data/aanvraag.json` en de map `_data/uploads/`.

**Volgende stappen (niet gebouwd, past er zo in):** bevestigingsmail naar de klant en melding naar Martin (via `MELDING_URL` of een mail-API), offerte als pdf vanuit het beheer, en een "tuinchecklist" die de klant na het bezoek krijgt.

## Concept

**Kernbelofte:** een tuin die strak wordt opgeleverd en zo blijft liggen: de fundering van een stratenmaker, de afwerking van een hovenier, en Martin als enige aanspreekpunt.

**Het ene idee: de fundering van een stratenmaker.** Scherpe hoeken (2 px), geen pillen. De signatuur is **het richtkoord** (het zand-kleurige draadje met twee pinnen) dat zich onder elke kop spant en als scrollbalk bovenin meeloopt. De USP's staan op **tegels in halfsteensverband** met een zand-voeg als omlijning en de projectfoto erin. De werkwijze loopt letterlijk langs het koord.

**Wow-moment:** de hero wisselt over de volle breedte tussen vier eigen projecten (Waalwijk, Den Bosch, Den Dungen), met een plaatslabel en kiesknoppen. Verderop het RTL 4 Woontips-item: een stille teaser-loop van 16 seconden, op klik de hele film van twee minuten.

**Kleur:** steen-wit #f4f2ec, zandsteen #e9e6dd, groen-zwart #14211a, Weber-groen #0a5030 (zelfde tint als het huidige #005d2d, iets dieper zodat het ook als tekst 7:1 haalt), zand #cfa972 (nieuw: het koord en de voegen). Het donkerblauw uit het logo is losgelaten als sitekleur.

**Typografie:** Bitter (slab serif, stevig als gereedschap) voor koppen, Spline Sans voor tekst. Beide zelf gehost in `assets/fonts/`.

## Opbouw homepage

Topbalk (score, telefoon, WhatsApp) · header · hero met wisselende projecten · drie USP-tegels · vier diensten met foto · RTL 4-sectie met film · projectgalerij (8 foto's met plaats) · Martin (still uit het RTL 4-item, VCA, water teruggeven, afval zelf afvoeren) · reviews (1 uitgelicht plus 7, carrousel op mobiel) · werkwijze in vier stappen langs het koord, met garanties en betaling 25/50/25 uit de algemene voorwaarden · slotblok dat de vier stappen van de aanvraag toont en naar `offerte.html` leidt · footer. Plus WhatsApp-widget (06-48379670) en de vaste actiebalk op mobiel.

## Beeld en video

- 11 eigen projectfoto's van de huidige site (1200 tot 1920 px, smartphone), omgezet naar webp in `assets/img/`. Geen stockbeeld.
- RTL 4 Woontips-item (origineel 292 MB, 1080p, 2:00): teaser-loop `woontips-loop.mp4` (1,4 MB, stil, autoplay) en het volledige item `woontips-rtl4-item.mp4` (14 MB, 720p, laadt pas als iemand op afspelen klikt, `preload="none"`).
- Portret van Martin: still uit het RTL 4-item (800x1066). Een echte portretfoto is beter, zie open punten.
- Logo: het cirkelembleem van de huidige site (70 px png) plus een woordmerk in Bitter. Vervangen kan op drie plekken (header, mobiel menu, footer) door de `.logo`-blokken aan te passen.
- OG-beeld: `assets/og.jpg` (project Waalwijk).

## Keuring en controle

`keuring.mjs`: 1 fout, 7 waarschuwingen.
- **Fout "video is 14 MB"**: bewust. Dit is het volledige RTL 4-item dat alleen op klik laadt; de hero en de teaser blijven ruim onder 3 MB. Korter knippen zou het item verminken.
- Waarschuwingen: drie hero-beelden tussen 300 en 410 kB (1600 px breed, nodig voor scherpte over de volle breedte; mobiel krijgt de 900-px-versie via srcset), og.jpg zonder webp (OG-beelden moeten jpg zijn), "geen duidelijke knop in de hero" is een vals alarm (twee knoppen), README ontbrak op het moment van meten.
- Opgelost tijdens de controle: lettertypen laadden niet (pad in fonts.css), hero-kop viel op drie regels, formulier-kop onleesbaar in de donkere sectie, serif-spatiëring, tikdoelen in topbalk en footer, één hero-bullet die op mobiel op twee regels viel, reviewraster met een leeg vak.
- Contrast en maten gemeten in de browser op 1440 en 375 breed (`contrast.js`, `meten.js`). Overgebleven meldingen gaan over tekst op foto's en de donkere overlay, die het script niet ziet; met het oog gecontroleerd. Geen horizontale scroll op mobiel. Nul consolefouten.

## Open punten (eigenaar bevestigt of levert aan)

1. **Subpagina's.** Diensten, projecten, over Martin, contact en privacy bestaan nog niet; de knoppen melden dat. De offerte-aanvraag bestaat wel (`offerte.html`).
11. **Beheer-wachtwoord en meldingen.** Zet `BEHEER_TOKEN` bij livegang en koppel `MELDING_URL` zodat Martin een appje of mail krijgt bij elke nieuwe aanvraag.
2. **Portretfoto van Martin** en een paar nieuwe projectfoto's (2024-2026) in hoge resolutie. De huidige foto's zijn uit 2019 en van een telefoon.
3. **Reactietermijn.** De aanvraagpagina belooft "Martin belt je binnen twee werkdagen". Dat is een aanname voor de demo; bevestigen of aanpassen (staat op drie plekken in `offerte.html`, één in `index.html` en één in `server.js`).
4. **Werkgebied.** Vlijmen, Den Bosch, Den Dungen, Waalwijk en Heusden staan genoemd (uit meta en bestandsnamen). Klopt dat, en welke plaatsen erbij?
5. **Google-reviewlink.** De knop wijst naar dezelfde zoeklink als de huidige site. Een gedeelde link uit het Google-bedrijfsprofiel is netter.
6. **KvK-nummer** (52621847 volgens bedrijvenregister.nl, onbevestigd) staat niet op de site; bevestigen voor de footer.
7. **Garanties en betaling 25/50/25** komen uit de algemene voorwaarden (pdf) op de huidige site; graag bevestigen dat die nog gelden.
8. **Openingstijden** staan nergens; als ze er zijn, kunnen ze in de footer en de topbalk.
9. **WhatsApp** staat op 06-48379670, zoals op de huidige site.
10. **RTL 4-logo** wordt niet getoond (logo van een derde); de vermelding "Bekend van RTL 4 Woontips" staat wel, zoals nu ook op de site.
