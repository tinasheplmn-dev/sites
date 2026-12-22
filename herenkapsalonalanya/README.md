# Heren Kapsalon Alanya, nieuwe website

One-pager voor Heren Kapsalon Alanya, Oude Vlijmenseweg 84-J in 's-Hertogenbosch. Helemaal opnieuw gebouwd; de oudere versies (`websites/alanya-website/`, live op `/sites6/kapsalon-alanya/`) zijn niet gebruikt en staan er nog.

Live: https://tinasheplmn-dev.github.io/sites/herenkapsalonalanya/

## Concept
**Kom wanneer je wilt.** De eerste vraag van iemand die een kapper zoekt is: kan ik nu langs? De site beantwoordt dat direct met een live open-status (topbalk, hero, binnenloop-kaart, chat) en zet binnenlopen en reserveren naast elkaar als twee gelijke mogelijkheden.

Huisstijl afgeleid van de echte zaak: het rode gevelbord met witte letters is het logo, het geel van de binnenmuur is de knopkleur, en de basis is donker espresso. Koppen in Antonio (smal, als belettering op een bord), tekst in Onest.

## Secties
1. Hero met stockfoto (verbreed voor desktop, staand voor mobiel), kop, drie bullets, knoppen, live status en Google-score.
2. Bewijsstrook: 4,6 uit 117, 6 dagen open, koffie of thee, rolstoelvriendelijk.
3. Binnenlopen of reserveren: openingstijden met vandaag gemarkeerd en de reserveringsmodule.
4. Behandelingen (vier kaarten) plus kinderen.
5. Zo gaat een knipbeurt: vier stappen uit wat reviewers noemen.
6. De zaak: eigen foto's uit het Google-profiel en de kappers die klanten bij naam noemen.
7. Reviews: uitgelichte review, zes kaarten, "Bekijk alle 117 reviews op Google" en "Plaats een review".
8. Route en parkeren met de echte gevel.
Chatwidget rechtsonder (WhatsApp), mobiele actiebalk (Bel, Route, Reserveer).

## De reserveringsmodule (alleen voorkant)
Behandeling → dag (komende 12 open dagen) → tijd (elk half uur binnen openingstijden, vanaf een uur na nu) → naam en mobiel nummer. Daarna een ticket met:
- **Stuur naar de zaak**: opent WhatsApp naar 06 10320540 met de reservering ingevuld. Zo werkt het vandaag al zonder server: de kapper bevestigt in WhatsApp.
- In je agenda (.ics met herinnering een uur vooraf), route.
- Andere tijd kiezen en annuleren (twee klikken; daarna een knop om de zaak te laten weten dat je niet komt).
De afspraak wordt alleen in de browser bewaard (localStorage); een terugkerende bezoeker ziet hem meteen en krijgt "Mijn afspraak" in het menu. Er is geen echte agenda gekoppeld en er wordt niets verstuurd zonder dat de bezoeker zelf op WhatsApp drukt. Op de site staat het vermeld als voorbeeld.

Wil de zaak een echte agenda, dan kan deze module op een eigen backend (Mettafel) of op een bestaande dienst als Salonized of Treatwell.

## Keuzes en alternatieven
- **One-pager.** Er is weinig inhoud (geen prijslijst, geen team-info). Alternatief: aparte pagina's voor behandelingen en reserveren.
- **Rood en geel van de eigen zaak** in plaats van een bedacht palet. Een eerdere richting met turquoise is verworpen omdat die bij elke Turkse kapper had kunnen horen.
- **Geen prijzen.** Nergens gevonden. Reviewers noemen de prijs eerlijk; dat staat er als citaat. Alternatief: prijslijst toevoegen zodra de zaak die geeft.
- **Geen duur per behandeling op de site.** De module rekent intern met 30 minuten (60 voor knippen en baard en voor met z'n tweeën) voor het agenda-item.
- **Feestdagen** (25 en 26 dec, 1 jan, 2e paasdag, Koningsdag, Hemelvaart, 2e pinksterdag) zijn niet reserveerbaar en geven in de status "bel even".
- **Geen Engelse versie.** Niet gevraagd en niet gebruikelijk voor een buurtkapper; één Engelse review is vertaald met een vermelding.
- **Eén review per persoon** en alleen positieve; lichte taalcorrectie, strekking gelijk.

## Beeld
Zie `_bouw/stock/bronnen.md`. Stock van Unsplash, eigen foto's uit het openbare Google-profiel. Bewerken: `python3.14 -P _bouw/beeld.py`.

## Draaien en uitrollen
- Lokaal: `node server.js` (poort 9111) of via `.claude/launch.json` (naam `herenkapsalonalanya`).
- Live zetten: `~/sites-deploy/publiceer.sh herenkapsalonalanya`.
- Metingen in de browser: `_bouw/meet/` (contrast, meten, alles.js).

## Open punten voor de eigenaar
1. **Prijzen**: er is nergens een prijslijst gevonden. Graag de tarieven, dan komen ze bij de behandelingen.
2. **Openingstijden rond de feestdagen**: Google meldt dat ze kunnen afwijken. Klopt vrijdag tot 21.00 ook buiten de feestdagen?
3. **Reserveren**: wil de zaak reserveringen via WhatsApp blijven ontvangen, of liever een echte agenda koppelen?
4. **Tijdsduur per behandeling** en het tijdvak tussen afspraken (nu elk half uur).
5. **Kappers bij naam**: Kobbie, Najah en Shero komen uit reviews. Werken ze er nog, en mogen er foto's van het team bij?
6. **Betalen**: één oudere review noemt alleen contant. Kan er nu ook gepind worden? Dan zetten we dat erbij.
7. **Eigen foto's**: de eigen beelden komen uit het Google-profiel en zijn niet scherp. Nieuwe foto's van zaak, team en werk maken de site sterker.
8. **Domein**: de zaak heeft geen website. Canonical en sitemap wijzen nu naar de GitHub-link; aanpassen zodra er een domein is.
9. **Naam**: Google zegt "Heren Kapsalon Alanya", KvK zegt "Alany Kapper". Welke naam is officieel?
