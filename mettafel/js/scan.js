/* scan.js: de online-scan in de browser, gedeeld door Tafel en Bookplate.
   Merk uit <body data-merk="tafel|bookplate">, taal uit <html lang>.
   Drie toestanden: start -> voorstelling (logboek + elf scènes) -> rapport.
   De browser orkestreert de api-stappen en speelt intussen de voorstelling
   met échte data; de klok beweegt mee met wat al binnen is. Geen sleutels
   hier: alles loopt via /api/scan/*. */
(function () {
  'use strict';

  var EN = (document.body.dataset.taal || document.documentElement.lang) === 'en';
  var MERK = document.body.dataset.merk || 'tafel';
  var SALON = MERK === 'bookplate';
  var A = function (nl, en) { return EN ? en : nl; };
  var S = function (tafel, salon) { return SALON ? salon : tafel; };

  /* ---------- teksten ---------- */
  var T = {
    scanning: A('We scannen ', 'Scanning '), laden: A('We halen je rapport op', 'Loading your report'),
    nog: A('nog ongeveer %s seconden', 'about %s seconds left'), bijna: A('bijna klaar', 'almost done'),
    stap: { opening: A('Google-profiel', 'Google profile'), reviews: A('Reviews en sentiment', 'Reviews and sentiment'), fotos: A("Foto's", 'Photos'), kaart: A('Concurrenten in de buurt', 'Competitors nearby'), platform: S(A('Bezorgplatforms', 'Delivery platforms'), A('Treatwell', 'Treatwell')), knop: S(A('Websitelink op Google', 'Website link on Google'), A('Waar "Afspraak maken" heen wijst', 'Where "Book" goes')), website: A('Website', 'Website'), mobiel: A('Snelheid op mobiel', 'Mobile speed'), instagram: A('Instagram', 'Instagram'), ai: A('AI-zoekmachines', 'AI search engines'), stempel: A('De rekening', 'The bill'), rapport: A('Rapport schrijven', 'Writing the report') },
    titel: { opening: A('Zo ziet een klant je nu op Google', 'This is how a client sees you on Google now'), reviews: A('Wat je klanten zeggen', 'What your clients say'), fotos: A("Je foto's op Google", 'Your photos on Google'), kaart: A('Vergelijkbare zaken in de buurt', 'Comparable businesses nearby'), platform: S(A('Jij tussen de buren op het platform', 'You among the neighbours on the platform'), A('Jij op Treatwell, tussen je concurrenten', 'You on Treatwell, among your competitors')), knop: S(A('Waar stuurt de websitelink op je Google-profiel heen?', 'Where does the website link on your Google profile go?'), A('Waar stuurt Google je klanten heen?', 'Where does Google send your clients?')), website: A('Je website', 'Your website'), mobiel: A('Je site op een telefoon', 'Your site on a phone'), instagram: A('Je Instagram', 'Your Instagram'), ai: A('Wat AI-zoekmachines over je zeggen', 'What AI search engines say about you'), stempel: A('Wat het je kost', 'What it costs you') },
    reviews: 'reviews', geenReviews: A('Nog geen reviews gevonden.', 'No reviews found yet.'), geenFotos: A("Nog geen foto's op je Google-profiel.", 'No photos on your Google profile yet.'),
    fotos: A("%s foto's op je Google-profiel", '%s photos on your Google profile'),
    jij: A('Jij', 'You'), geenBuren: A('Geen vergelijkbare zaken in de buurt gemeten.', 'No comparable businesses measured nearby.'),
    open: A('Nu geopend', 'Open now'), dicht: A('Nu gesloten', 'Closed now'), geenSite: A('Geen website gevonden op Google', 'No website found on Google'),
    gKnop: S(A('Website', 'Website'), A('Afspraak maken', 'Book')), gWeb: S(A('Route', 'Directions'), A('Website', 'Website')), gRoute: A('Route', 'Directions'),
    siteLaden: A('We laden je website', 'Loading your website'), siteFout: A('Je website kon niet worden geladen.', 'Your website could not be loaded.'),
    sinds: A('sinds %s', 'since %s'), gebouwd: A('gebouwd met %s', 'built with %s'),
    checks: { https: A('Beveiligde verbinding (https)', 'Secure connection (https)'), viewport: A('Werkt op een telefoon', 'Works on phones'), titel: A('Paginatitel voor Google', 'Page title for Google'), omschrijving: A('Omschrijving voor Google', 'Description for Google'), h1: A('Een duidelijke hoofdkop', 'A clear main heading'), schema: A('Gestructureerde gegevens voor Google', 'Structured facts for Google'), knop: S(A('Eigen bestelknop', 'Own ordering button'), A('Direct boeken op de site', 'Book directly on the site')), telefoon: A('Klikbaar telefoonnummer', 'Clickable phone number'), uren: A('Openingstijden op de pagina', 'Opening hours on the page') },
    knopNaar: A('Knop stuurt naar %s', 'Button sends to %s'),
    snelheid: A('snelheid op mobiel', 'mobile speed'), nietGemeten: A('niet gemeten', 'not measured'), hoofd: A('Hoofdinhoud zichtbaar na ', 'Main content after '),
    race: { jij: A('Jouw site', 'Your site'), snel: A('Een snelle site', 'A fast site'), uitleg: A('Google rekent 2,5 seconden als grens. Elke seconde langer kost klanten.', 'Google counts 2.5 seconds as the limit. Every extra second costs clients.') },
    ig: { geen: A('Geen Instagram-account gevonden via je site of Google.', 'No Instagram account found via your site or Google.'), volgers: A('volgers', 'followers'), posts: 'posts', bio: A('Link in bio', 'Link in bio'), naar: { eigen: A('Je bio-link stuurt naar je eigen site', 'Your bio link sends people to your own site'), ander: A('Je bio-link stuurt naar %s, niet naar jezelf', 'Your bio link sends people to %s, not to you'), leeg: A('Geen boeklink in je bio', 'No booking link in your bio'), onbekend: A('Bio-link niet gemeten', 'Bio link not measured') } },
    aiVraag: A('We vroegen een AI-zoekmachine: ', 'We asked an AI search engine: '), aiGenoemd: A('Je zaak wordt genoemd', 'Your business is mentioned'), aiNiet: A('Je zaak wordt niet genoemd', 'Your business is not mentioned'), aiNietGemeten: A('AI-zoekmachines: 2 van 10. Vrijwel geen restaurant is hier al op ingericht. Dit zijn de Google-zoekresultaten:', 'AI search engines: 2 of 10. Hardly any restaurant is set up for this yet. These are the Google search results:'), serpKop: A('Google-zoekresultaten voor ', 'Google search results for '), serpPos: A('Jij staat op plek %s', 'You are at position %s'), serpNiet: A('Jij staat niet op de eerste pagina', 'You are not on the first page'),
    platformJa: A('staat op %s', 'listed on %s'), platformNee: A('niet gevonden op %s', 'not found on %s'), platformTwijfel: A('%s: niet met zekerheid vastgesteld', '%s: not established with certainty'), platformOnbekend: A('niet gemeten', 'not measured'),
    knopVan: S(A('Website', 'Website'), A('Afspraak maken', 'Book')), knopGoed: A('je eigen site', 'your own site'), knopGeen: A('nergens heen', 'nowhere'), knopUitlegSlecht: S(A('Elke klik op je eigen naam loopt via het platform, met commissie.', 'Every click on your own name runs through the platform, with commission.'), A('Ook vaste klanten die jou al kennen boeken dan via Treatwell, met 35% commissie als ze "nieuw" zijn voor het platform.', 'Even regulars who already know you then book through Treatwell, with 35% commission if they are "new" to the platform.')), knopUitlegGoed: A('Precies zoals het hoort: wie jou zoekt, komt bij jou uit.', 'Exactly right: whoever looks for you ends up with you.'), knopUitlegGeen: A('Wie je op Google vindt, kan nergens heen. Dat kost elke dag klanten.', 'People who find you on Google have nowhere to go. That costs clients every day.'),
    score: A('Online-score', 'Online score'), van: A('van 100', 'of 100'), oordeel: { sterk: A('sterk', 'strong'), redelijk: A('redelijk', 'fair'), kwetsbaar: A('kwetsbaar', 'vulnerable') },
    secties: { website: 'Website', vindbaarheid: A('Online vindbaarheid', 'Online findability'), concurrentie: A('Concurrentie', 'Competition'), gastervaring: A('Gastervaring', 'Guest experience'), klantervaring: A('Klantervaring', 'Client experience'), profiel: A('Google-bedrijfsprofiel', 'Google Business Profile'), commissie: A('Commissie', 'Commission'), kosten: A('Wat het je kost', 'What it costs you'), social: A('Social presence', 'Social presence') },
    punten: A('punten', 'points'), bekeken: A('%s punten bekeken', '%s points checked'), beter: A('%s moeten beter', '%s need work'), goed: A('%s in orde', '%s fine'),
    controles: A('Alle controles', 'All checks'), bron: A('bekijk', 'view'), moetBeter: A('Moet beter', 'Needs work'), inOrde: A('In orde', 'Fine'), nietGemeten: A('Niet gemeten', 'Not measured'), afstand: A('Afstand', 'Distance'), conclusies: A('De drie grootste conclusies', 'The three biggest conclusions'),
    proefsite: { kop: A('Gratis proefsite binnen 48 uur', 'Free trial site within 48 hours'), tekst: S(A('Wij bouwen een proefversie van je eigen site, met je echte foto\'s, kaart en reviews, en bestellen en reserveren zonder commissie. Gratis, zonder verplichting, binnen 48 uur in je mail.', 'We build a trial version of your own site, with your real photos, menu and reviews, and ordering and reservations without commission. Free, no obligation, in your inbox within 48 hours.'), A('Wij bouwen een proefversie van je eigen site, met je echte foto\'s, behandelingen en reviews, en een agenda waar klanten direct boeken. Gratis, zonder verplichting, binnen 48 uur in je mail.', 'We build a trial version of your own site, with your real photos, treatments and reviews, and a calendar where clients book directly. Free, no obligation, in your inbox within 48 hours.')), knop: A('Vraag mijn proefsite aan', 'Request my trial site'), bezig: A('Bezig…', 'Working…'), klaar: A('Aangevraagd. Binnen 48 uur staat je proefsite in je mail.', 'Requested. Your trial site will be in your inbox within 48 hours.'), naam: A('Je naam', 'Your name'), tel: A('06-nummer', 'Mobile number'), mail: A('E-mailadres', 'Email address'), fout: A('Vul je naam, een geldig 06-nummer en e-mailadres in.', 'Enter your name, a valid mobile number and email address.'), punten: [A('Jouw naam, foto\'s en reviews erin', 'Your name, photos and reviews in it'), S(A('Bestellen en reserveren, 0% commissie', 'Ordering and reservations, 0% commission'), A('Online boeken, 0% commissie', 'Online booking, 0% commission')), A('Gratis en zonder verplichting', 'Free and without obligation')] },
    schets: { kop: A('Zo kan jouw site eruitzien', 'This is what your site could look like'), tekst: S(A('Een schets van je eigen site, gebouwd uit je echte foto\'s, reviews en uren, met bestellen en reserveren zonder commissie. Dit is een eerste indruk; de echte site bouwen we samen met jou.', 'A sketch of your own site, built from your real photos, reviews and hours, with ordering and reservations without commission. A first impression; the real site we build together with you.'), A('Een schets van je eigen site, gebouwd uit je echte foto\'s, reviews, uren en behandelingen, met een agenda waar klanten direct boeken. Dit is een eerste indruk; de echte site bouwen we samen met jou.', 'A sketch of your own site, built from your real photos, reviews, hours and treatments, with a calendar where clients book directly. A first impression; the real site we build together with you.')), stappen: [A('Foto\'s van je Google-profiel plaatsen', 'Placing photos from your Google profile'), S(A('Kaart en knoppen inrichten', 'Setting up the menu and buttons'), A('Behandelingen en prijzen inrichten', 'Setting up treatments and prices')), A('Reviews van je gasten ophalen', 'Fetching your reviews'), A('Uren, adres en telefoon invullen', 'Filling in hours, address and phone'), A('Kleuren kiezen bij je soort zaak', 'Choosing colours for your kind of business')], klaar: A('Schets klaar', 'Sketch ready'), desktop: A('Op een laptop', 'On a laptop'), telefoon: A('Op een telefoon', 'On a phone'), fout: A('De schets kon niet worden gemaakt. Plan een belafspraak, dan laten we hem live zien.', 'The sketch could not be made. Book a call and we show it live.') },
    acties: A('Drie dingen om morgen te doen', 'Three things to do tomorrow'),
    call: A('Plan een belafspraak', 'Book a call'), app: A('App ons', 'WhatsApp us'), deel: A('Deel de link', 'Share the link'), gekopieerd: A('Gekopieerd', 'Copied'), opnieuw: A('Nog een zaak scannen', 'Scan another business'), mail: A('Mail me het rapport', 'Email me the report'),
    groot: { geld: S(A('Commissie per jaar, geschat', 'Commission per year, estimated'), A('Wat het platform je per jaar kost, geschat', 'What the platform costs you per year, estimated')), geldNul: A('Er lekt geen geld weg', 'No money leaks away'), rang: A('Je plek in de buurt op Google-score', 'Your rank nearby on Google rating'), rangNiet: A('Buurt niet gemeten', 'Neighbourhood not measured'), ai: A('Genoemd door AI-zoekmachines', 'Mentioned by AI search engines'), ja: A('ja', 'yes'), nee: A('nee', 'no'), aiNiet: A('niet gemeten', 'not measured'), naar: A('naar de uitleg', 'see details') },
    kosten: { schuiven: { medewerkers: A('Medewerkers (incl. jezelf)', 'Staff (including you)'), nieuwe_klanten: A('Nieuwe klanten per maand via het platform', 'New clients per month via the platform'), besteding: A('Gemiddelde besteding per afspraak', 'Average spend per appointment'), betaalkosten: A('Betaalkosten per afspraak (vul in wat jij betaalt)', 'Payment costs per appointment (enter what you pay)'), afspraken: A('Afspraken per maand', 'Appointments per month') }, perMaand: A('Per maand', 'Per month'), perJaar: A('Per jaar', 'Per year'), drieJaar: A('In drie jaar', 'In three years'), zou: A('als je op %s zou zitten', 'if you were on %s') },
    commissie: { kop: A('Wat je afdraagt aan de platforms', 'What you hand to the platforms'), bestellingen: A('Platformbestellingen per maand', 'Platform orders per month'), bedrag: A('Gemiddeld bestelbedrag', 'Average order value'), perMaand: A('Commissie per maand', 'Commission per month'), perJaar: A('Commissie per jaar', 'Commission per year') },
    buren: { naam: A('Zaak', 'Business'), score: 'Score', reviews: 'Reviews', link: A('Websitelink op Google', 'Website link on Google'), eigen: A('eigen site', 'own site'), geen: A('geen website', 'no website'), tw: 'Treatwell' },
    kaart: A('Positie in Google Maps voor "%s"', 'Position in Google Maps for "%s"'), kaartPos: A('plek %s van %s', 'position %s of %s'), kaartNiet: A('niet in de top %s', 'not in the top %s'),
    profielLink: { geen: A('Je Google-profiel heeft geen websitelink.', 'Your Google profile has no website link.'), platform: S(A('De websitelink op je Google-profiel stuurt gasten naar %s. Elke klik op je eigen naam loopt via het platform, met commissie.', 'The website link on your Google profile sends guests to %s. Every click on your name runs through the platform, with commission.'), A('De knop "Afspraak maken" op Google stuurt klanten naar %s. Elke klik op je eigen naam loopt via het platform.', 'The "Book" button on Google sends clients to %s. Every click on your own name runs through the platform.')), eigen: A('Je Google-profiel linkt naar je eigen website. Precies zoals het hoort.', 'Your Google profile links to your own website. Exactly right.') },
    site: { sinds: A('Bestaat sinds', 'Exists since'), bouwer: A('Gebouwd met', 'Built with'), snelheid: A('Snelheid mobiel', 'Mobile speed'), boeken: S(A('Bestellen', 'Ordering'), A('Boeken', 'Booking')), knop: { eigen: A('direct op je site', 'directly on your site'), abonnement: A('op je site via %s', 'on your site via %s'), marktplaats: A('via %s, met commissie', 'via %s, with commission'), geen: A('niet mogelijk, bellen dus', 'not possible, so calling'), onbekend: A('niet met zekerheid te zien', 'could not be seen with certainty') }, onbekend: A('onbekend', 'unknown') },
    afspraak: { kop: A('Plan een belafspraak', 'Book a call'), intro: A('Kies een dag en een tijd. We bellen je 20 minuten, lopen je rapport door en laten zien hoe het eruit kan zien met jouw naam erop.', 'Pick a day and time. We call you for 20 minutes, go through your report and show what it could look like with your name on it.'), laden: A('Vrije momenten ophalen…', 'Loading free slots…'), fout: A('Het boeken lukte even niet. Probeer het nog eens of app ons.', 'Booking did not work just now. Try again or WhatsApp us.'), bezet: A('Dat vak is net geboekt. Kies een ander moment.', 'That slot was just taken. Pick another time.'), naam: A('Je naam', 'Your name'), tel: A('06-nummer', 'Mobile number'), mail: A('E-mailadres', 'Email address'), knop: A('Bevestig belafspraak', 'Confirm call'), bezig: A('Bezig…', 'Working…'), klaar: A('Staat genoteerd. We bellen je %s om %s.', 'Noted. We call you on %s at %s.'), agenda: A('Zet in je agenda (.ics)', 'Add to your calendar (.ics)'), geenTijd: A('Geen vrije tijden op deze dag.', 'No free times on this day.'), ochtend: A('Ochtend', 'Morning'), middag: A('Middag', 'Afternoon') },
    mockup: { kop: A('Zo kan jouw site eruitzien', 'This is what your site could look like'), tekst: S(A('Jouw naam, jouw foto\'s en jouw gerechten, met bestellen en reserveren zonder commissie. Dit is een voorbeeld, in een week bouwen we hem echt.', 'Your name, your photos and your dishes, with ordering and reservations without commission. This is an example; we build the real one in a week.'), A('Jouw naam, jouw foto en je behandelingen met prijzen, met een agenda waar klanten direct boeken. Dit is een voorbeeld, in een week bouwen we hem echt.', 'Your name, your photo and your treatments with prices, with a calendar where clients book directly. This is an example; we build the real one in a week.')), label: S(A('ONLINE BESTELLEN', 'ORDER ONLINE'), A('ONLINE BOEKEN', 'BOOK ONLINE')), kopje: S(A('Populair', 'Popular'), A('Behandelingen', 'Treatments')), cta: S(A('Bestel direct', 'Order now'), A('Boek je afspraak', 'Book your appointment')), prijzenVan: A('prijzen van je Treatwell-pagina', 'prices from your Treatwell page') },
    ctaKop: A('Wil je dit opgelost zien, in het echt?', 'Want to see this fixed, for real?'), ctaTekst: S(A('Wij bouwen je eigen site met bestellen en reserveren, verhuizen je vaste gasten en laten na zes weken de cijfers zien. Het eerste gesprek is gratis.', 'We build your own site with ordering and reservations, move your regulars and show the numbers after six weeks. The first call is free.'), A('Wij bouwen je eigen site met online agenda, zetten je behandelingen en klanten over en laten de knop op Google naar jou wijzen. Het eerste gesprek is gratis.', 'We build your own site with online booking, move your treatments and clients, and point the Google button to you. The first call is free.')),
    poortCode: { kop: A('Vul de code in', 'Enter the code'), tekst: A('We hebben een code gestuurd per %s naar %s.', 'We sent a code by %s to %s.'), label: A('Code (6 cijfers)', 'Code (6 digits)'), knop: A('Open mijn rapport', 'Open my report'), opnieuw: A('Code opnieuw sturen', 'Send the code again'), fout: A('Die code klopt niet of is verlopen.', 'That code is wrong or has expired.'), sms: A('sms', 'text message'), mail: A('e-mail', 'email') },
    poortKop: A('Ontgrendel je volledige rapport', 'Unlock your full report'), poortTekst: A('Zie welke %s punten beter moeten, wie je in de buurt voorbijstreeft en wat je per jaar kwijt bent.', 'See which %s points need work, who passes you nearby and what you lose per year.'), poortKop2: A('Nog één stap: aan wie sturen we het?', 'One more step: who are we sending it to?'), poortTekst2: A('Je naam, 06-nummer en e-mailadres. Daarna opent het volledige rapport meteen.', 'Your name, mobile number and email. Then the full report opens right away.'), poortFout: A('Vul een geldig 06-nummer en e-mailadres in.', 'Enter a valid mobile number and email address.'), poortBezig: A('Versturen', 'Sending'),
    fout: { nietGevonden: A('We konden je zaak niet vinden. Probeer de naam plus de plaats, of kies er een uit de lijst.', 'We could not find your business. Try the name plus the town, or pick one from the list.'), server: A('De scan lukte even niet. Probeer het nog eens, of app ons.', 'The scan did not work just now. Try again, or WhatsApp us.') },
    log: {
      start: A('Scan gestart', 'Scan started'), profiel: A('Google-profiel gevonden · %s ★ · %s reviews', 'Google profile found · %s ★ · %s reviews'), profielTw: A('Profiel via Treatwell (Google kent de zaak niet)', 'Profile via Treatwell (Google does not know the business)'), site: A('Website: %s', 'Website: %s'), geenSite: A('Geen website op het Google-profiel', 'No website on the Google profile'), tw: A('Treatwell-vermelding gevonden · %s reviews daar · plek %s van %s in %s', 'Treatwell listing found · %s reviews there · rank %s of %s in %s'), twNee: A('Niet gevonden op Treatwell', 'Not found on Treatwell'), buren: A('%s vergelijkbare zaken in de buurt', '%s comparable businesses nearby'), kaart: A('Google Maps "%s": plek %s', 'Google Maps "%s": position %s'), kaartNiet: A('Google Maps "%s": niet in de top %s', 'Google Maps "%s": not in the top %s'), fotos: A("%s foto's op het profiel", '%s photos on the profile'),
      siteOk: A('Site laadt · %s', 'Site loads · %s'), siteNee: A('Site laadt niet', 'Site does not load'), bouwer: A('Gebouwd met %s', 'Built with %s'), sinds: A('Bestaat sinds %s', 'Exists since %s'), knop: S(A('Bestelknop op site → %s', 'Order button on site → %s'), A('Boekknop op site → %s', 'Booking button on site → %s')), knopEigen: A('eigen', 'own'), knopGeen: A('geen', 'none'),
      snelheid: A('Snelheid mobiel %s/100', 'Mobile speed %s/100'), snelheidNiet: A('Snelheid: eigen meting', 'Speed: own measurement'), ig: A('Instagram @%s gevonden', 'Instagram @%s found'), igCijfers: A('@%s · %s volgers · %s posts', '@%s · %s followers · %s posts'), igBio: A('Bio-link → %s', 'Bio link → %s'), igGeen: A('Geen Instagram gevonden', 'No Instagram found'),
      ai: A('AI-zoekmachine noemt je %s', 'AI search engine %s'), aiJa: A('wél', 'mentions you'), aiNee: A('niet', 'does not mention you'), platformen: A('Platformcheck: %s', 'Platform check: %s'), platformTwijfel: A('Platformcheck: niet met zekerheid vastgesteld', 'Platform check: not established with certainty'), gKnop: S(A('Websitelink op Google → %s', 'Website link on Google → %s'), A('Google "Afspraak maken" → %s', 'Google "Book" → %s')),
      analyse: A('Alles op een rij zetten…', 'Putting it all together…'), klaar: A('%s punten bekeken, %s moeten beter', '%s points checked, %s need work'), score: A('Score: %s van 100', 'Score: %s of 100')
    }
  };
  var STAP_ICOON = { opening: 'i-pin', reviews: 'i-ster', fotos: 'i-web', kaart: 'i-mensen', platform: 'i-tas', knop: 'i-pijl', website: 'i-web', mobiel: 'i-telefoon', instagram: 'i-chat', ai: 'i-robot', stempel: 'i-euro' };
  var ICONEN = { website: 'i-web', vindbaarheid: 'i-robot', concurrentie: 'i-mensen', gastervaring: 'i-tas', klantervaring: 'i-kalender', profiel: 'i-pin', commissie: 'i-euro', kosten: 'i-euro', social: 'i-chat' };
  var LEX = {
    pos: ['top', 'fijn', 'fijne', 'goed', 'goede', 'geweldig', 'geweldige', 'vriendelijk', 'vriendelijke', 'super', 'aanrader', 'lekker', 'lekkere', 'prettig', 'prettige', 'professioneel', 'professionele', 'heerlijk', 'heerlijke', 'mooi', 'mooie', 'snel', 'snelle', 'netjes', 'blij', 'tevreden', 'perfect', 'gezellig', 'gezellige', 'vers', 'verse', 'vakkundig', 'kundig', 'relaxed', 'warm', 'warme', 'gastvrij', 'uitstekend', 'fantastisch', 'fantastische', 'beste', 'prima', 'schoon', 'schone', 'great', 'friendly', 'good', 'excellent', 'best', 'love', 'loved', 'amazing', 'recommend', 'recommended', 'delicious', 'nice', 'fresh', 'perfect', 'clean', 'professional', 'quick', 'happy', 'wonderful', 'fantastic', 'tasty'],
    neg: ['wachten', 'wachttijd', 'slecht', 'slechte', 'jammer', 'duur', 'dure', 'teleurgesteld', 'teleurstellend', 'traag', 'trage', 'onvriendelijk', 'onvriendelijke', 'koud', 'koude', 'vies', 'vieze', 'lang', 'helaas', 'nooit', 'rommelig', 'rommel', 'niet', 'geen', 'fout', 'verkeerd', 'verkeerde', 'druk', 'bad', 'slow', 'rude', 'cold', 'wait', 'waiting', 'expensive', 'disappointed', 'disappointing', 'never', 'dirty', 'worst', 'wrong', 'late', 'poor']
  };

  /* ---------- hulpjes ---------- */
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var el = function (tag, cls, tekst) { var e = document.createElement(tag); if (cls) e.className = cls; if (tekst != null) e.textContent = tekst; return e; };
  var wacht = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var fmt = function (s) { var a = [].slice.call(arguments, 1); var i = 0; return String(s).replace(/%s/g, function () { return a[i++]; }); };
  var euro = function (n) { return '€' + Math.round(n || 0).toLocaleString(EN ? 'en-GB' : 'nl-NL'); };
  var komma = function (n) { return n == null ? '–' : String(n).replace('.', EN ? '.' : ','); };
  var sterren = function (n) { var s = ''; for (var i = 1; i <= 5; i++) s += i <= Math.round(n || 0) ? '★' : '☆'; return s; };
  var kalm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var post = function (url, body) {
    return fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().then(function (j) { j._status = r.status; return j; }); });
  };
  var basis = location.origin + (EN ? '/en' : '');
  var domein = function (u) { return String(u || '').replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/.*$/, ''); };
  function telOp(node, naar, duur, na) {
    if (kalm) { node.textContent = na ? na(naar) : naar; return; }
    var t0 = null;
    (function tik(ts) { if (!t0) t0 = ts; var p = Math.min((ts - t0) / (duur || 1200), 1); var v = Math.round(naar * (1 - Math.pow(1 - p, 3))); node.textContent = na ? na(v) : v; if (p < 1) requestAnimationFrame(tik); })(performance.now());
  }
  function typ(node, tekst, ms, klaar) {
    var i = 0; node.textContent = ''; node.classList.add('typ');
    if (kalm) { node.textContent = tekst; node.classList.remove('typ'); if (klaar) klaar(); return; }
    var t = setInterval(function () { node.textContent = tekst.slice(0, ++i); if (i >= tekst.length) { clearInterval(t); node.classList.remove('typ'); if (klaar) klaar(); } }, ms || 40);
  }
  function animRing(boog, score, getal) {
    var C = 2 * Math.PI * 36; boog.style.strokeDasharray = C; boog.style.strokeDashoffset = C;
    requestAnimationFrame(function () { requestAnimationFrame(function () { boog.style.strokeDashoffset = C - C * (score || 0) / 100; }); });
    if (getal) telOp(getal, score || 0, 1400);
  }
  function naamMatch(naam, kandidaat) {
    var n = String(naam).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(), k = String(kandidaat).toLowerCase();
    var kern = n.split(' ').filter(function (w) { return w.length > 3 && !/^(restaurant|pizzeria|eethuis|cafe|café|bar|grill|snackbar|cafetaria|salon|kapsalon|kapper|barbershop|studio|the|het|de)$/.test(w); });
    return k.indexOf(n) !== -1 || (kern.length > 0 && kern.every(function (w) { return k.indexOf(w) !== -1; }));
  }

  var start = $('#start'), theater = $('#theater'), rapport = $('#rapport'), poort = $('[data-poort]');
  /* ?open=1 slaat de poort over (eigen controle); vóór de url-wissel vastleggen */
  var OPEN_PARAM = new URLSearchParams(location.search).get('open') === '1';
  var fout = $('[data-scan-fout]');

  function toon(sectie) {
    [start, theater, rapport].forEach(function (s) { s.hidden = s !== sectie; });
    document.body.classList.toggle('in-theater', sectie === theater);
    window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  }
  function meldFout(tekst) { toon(start); fout.textContent = tekst; fout.hidden = false; }

  /* ---------- het logboek en de klok ---------- */
  var logT0 = 0;
  /* Het stappenpaneel ([data-stappen]): per scène een rij met icoon, naam,
     status en één bevinding in gewone taal. Het oude logboek ([data-lb-regels])
     blijft werken voor pagina's die dat nog hebben. */
  var stappenBox = $('[data-stappen]');
  function stappenBouw() {
    if (!stappenBox) return; stappenBox.innerHTML = '';
    VOLGORDE.forEach(function (n) {
      var li = el('li', 'stap-rij wacht'); li.dataset.stap = n;
      var ic = el('span', 'ic'); ic.innerHTML = '<svg><use href="assets/iconen.svg#' + (STAP_ICOON[n] || 'i-vink') + '"/></svg>'; li.appendChild(ic);
      var t = el('div', 't'); t.appendChild(el('b', null, T.stap[n])); t.appendChild(el('span', 'bevinding', '')); li.appendChild(t);
      li.appendChild(el('span', 'status')); stappenBox.appendChild(li);
    });
  }
  function stapStatus(naam) {
    if (!stappenBox) return;
    var i = VOLGORDE.indexOf(naam);
    stappenBox.querySelectorAll('.stap-rij').forEach(function (li, j) {
      li.classList.remove('wacht', 'bezig', 'klaar');
      li.classList.add(j < i ? 'klaar' : j === i ? 'bezig' : 'wacht');
      if (j === i && !kalm) li.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    });
  }
  function logStart() { logT0 = Date.now(); var r = $('[data-lb-regels]'); if (r) r.innerHTML = ''; stappenBouw(); }
  function log(tekst, soort, stap) {
    if (stappenBox && stap) {
      var rij = stappenBox.querySelector('.stap-rij[data-stap="' + stap + '"]');
      if (rij) { var b = rij.querySelector('.bevinding'); b.textContent = tekst; b.className = 'bevinding'; rij.classList.add('met-bevinding'); }
    }
    var r = $('[data-lb-regels]'); if (!r) return;
    var li = el('li', soort || ''); var s = Math.round((Date.now() - logT0) / 1000);
    li.appendChild(el('time', null, '+' + String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0')));
    li.appendChild(el('span', null, tekst)); r.appendChild(li);
    while (r.children.length > 14) r.removeChild(r.firstChild);
  }
  var klok = { rest: 30, totaal: 30, timer: null };
  function klokStart(sec) {
    klok.rest = sec; klok.totaal = sec; clearInterval(klok.timer);
    klok.timer = setInterval(function () {
      klok.rest = Math.max(1, klok.rest - 1);
      $('[data-klok]').textContent = klok.rest <= 2 ? T.bijna : fmt(T.nog, klok.rest);
      $('[data-balk-vul]').style.width = Math.min(97, (1 - klok.rest / klok.totaal) * 100) + '%';
    }, 1000);
  }
  function klokZet(sec) { klok.rest = Math.max(2, Math.round(sec)); klok.totaal = Math.max(klok.totaal, klok.rest + (klok.totaal - klok.rest)); }
  function klokStop() { clearInterval(klok.timer); $('[data-balk-vul]').style.width = '100%'; $('[data-klok]').textContent = T.bijna; }
  function scene(naam) {
    document.querySelectorAll('.scene').forEach(function (s) { s.classList.toggle('aan', s.dataset.scene === naam); });
    var st = $('[data-lb-stap]'); if (st) st.textContent = T.stap[naam] || '';
    stapStatus(naam);
    var podium = $('[data-podium]');
    if (window.innerWidth < 1020 && podium) window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function sceneTitel(naam, tekst) { var s = $('[data-scene="' + naam + '"] .scene-titel'); if (s) s.textContent = tekst || T.titel[naam]; }

  /* ---------- de scènes ---------- */
  function vulOpening(p) {
    var box = $('[data-scene="opening"] .kader'); box.innerHTML = '';
    var zb = el('div', 'zoekbalk'); zb.appendChild(el('span', 'g', 'G')); var q = el('span', 'typ'); zb.appendChild(q); box.appendChild(zb);
    var k = el('div', 'g-kaart'); k.style.animationPlayState = 'paused';
    if (p.fotos && p.fotos[0]) { var f = el('div', 'foto'); var img = el('img'); img.src = p.fotos[0]; img.alt = ''; img.referrerPolicy = 'no-referrer'; f.appendChild(img); k.appendChild(f); }
    k.appendChild(el('div', 'naam', p.naam));
    var r = el('div'); r.appendChild(el('span', 'sterren', sterren(p.score))); var m = el('span', 'mono'); m.textContent = ' ' + (p.score ? komma(p.score) : '–') + ' · '; var n = el('span', null, '0'); m.appendChild(n); m.appendChild(document.createTextNode(' ' + T.reviews)); r.appendChild(m); k.appendChild(r);
    k.appendChild(el('div', 'regel', p.adres));
    if (p.nu_open != null) k.appendChild(el('div', 'open' + (p.nu_open ? '' : ' dicht'), p.nu_open ? T.open : T.dicht));
    var gk0 = platformVan(p.website) || socialVan(p.website);
    k.appendChild(el('div', 'regel mono' + (!p.website || gk0 ? ' rood' : ' ok'), p.website ? (gk0 ? fmt(A('Websitelink → %s (%s)', 'Website link → %s (%s)'), gk0, domein(p.website)) : fmt(A('Websitelink → %s', 'Website link → %s'), domein(p.website))) : T.geenSite));
    var kn = el('div', 'knoppen'); kn.appendChild(el('span', 'cta', T.gKnop)); kn.appendChild(el('span', null, T.gWeb)); kn.appendChild(el('span', null, T.gRoute)); k.appendChild(kn);
    box.appendChild(k);
    typ(q, p.naam + (p.plaats ? ' ' + p.plaats : ''), 45, function () { k.style.animationPlayState = 'running'; setTimeout(function () { telOp(n, p.aantal_reviews || 0, 1200); }, 400); });
    $('[data-th-kop]').textContent = T.scanning + p.naam; $('[data-th-zaak]').textContent = p.adres;
  }
  function woorden(tekst) {
    var frag = document.createDocumentFragment();
    String(tekst || '').split(/(\s+)/).forEach(function (w) {
      var kaal = w.toLowerCase().replace(/[^a-zà-ÿ]/g, '');
      var soort = LEX.pos.indexOf(kaal) !== -1 ? 'pos' : LEX.neg.indexOf(kaal) !== -1 ? 'neg' : null;
      if (soort) { var s = el('span', 'w ' + soort, w); frag.appendChild(s); } else frag.appendChild(document.createTextNode(w));
    });
    return frag;
  }
  function vulReviews(p) {
    var st = $('[data-rv-stroom]'); st.innerHTML = ''; var chips = $('[data-sentiment]'); chips.innerHTML = '';
    var lijst = (p.reviews || []).slice(0, 5);
    if (!lijst.length) { st.appendChild(el('div', 'rv', T.geenReviews)); return; }
    var tel = {};
    lijst.forEach(function (r, i) {
      var d = el('div', 'rv'); d.style.animationDelay = (i * .8) + 's';
      var kop = el('div', 'kop');
      var av = el('div', 'av'); if (r.avatar) { var im = el('img'); im.src = r.avatar; im.alt = ''; im.referrerPolicy = 'no-referrer'; av.appendChild(im); } else av.textContent = (r.auteur || '?').charAt(0).toUpperCase();
      var wie = el('div'); wie.appendChild(el('b', null, r.auteur)); wie.appendChild(el('small', null, r.wanneer)); kop.appendChild(av); kop.appendChild(wie); kop.appendChild(el('span', 'sterren', sterren(r.score)));
      d.appendChild(kop); var pt = el('p'); pt.appendChild(woorden(r.tekst)); d.appendChild(pt); st.appendChild(d);
      pt.querySelectorAll('.w').forEach(function (w, j) { var kaal = w.textContent.toLowerCase().replace(/[^a-zà-ÿ]/g, ''); tel[kaal] = tel[kaal] || { n: 0, soort: w.classList.contains('pos') ? 'pos' : 'neg' }; tel[kaal].n++; setTimeout(function () { w.classList.add('aan'); }, 900 + i * 800 + j * 180); });
    });
    var top = Object.keys(tel).map(function (w) { return { w: w, n: tel[w].n, soort: tel[w].soort }; }).sort(function (a, b) { return b.n - a.n; }).slice(0, 6);
    top.forEach(function (x, i) { var c = el('span', 'chip ' + x.soort); c.style.animationDelay = (2.2 + i * .3) + 's'; c.appendChild(el('b', null, x.n + '×')); c.appendChild(document.createTextNode(x.w)); chips.appendChild(c); });
  }
  function vulFotos(p) {
    var box = $('[data-polaroids]'); box.innerHTML = '';
    var fotos = (p.fotos || []).slice(0, 6);
    if (!fotos.length) { box.appendChild(el('div', 'rv', T.geenFotos)); return; }
    var posities = [[6, 4, -6], [52, 2, 5], [28, 26, 3], [4, 50, -4], [56, 46, 7], [30, 66, -3]];
    fotos.forEach(function (u, i) {
      var pos = posities[i % posities.length];
      var d = el('div', 'polaroid'); d.style.left = pos[0] + '%'; d.style.top = pos[1] + '%'; d.style.setProperty('--r', pos[2] + 'deg'); d.style.animationDelay = (i * .6) + 's';
      var im = el('img'); im.src = u; im.alt = ''; im.referrerPolicy = 'no-referrer'; d.appendChild(im); box.appendChild(d);
    });
    var chip = el('div', 'teller-chip'); var n = el('b', null, '0'); chip.appendChild(n); chip.appendChild(document.createTextNode(' ')); box.appendChild(chip);
    setTimeout(function () { telOp(n, (p.fotos || []).length, 1000, function (v) { return fmt(T.fotos, v); }); }, 600);
  }
  /* mercator: pixelpositie van een punt op een Static Map met vaste center en zoom (14, 640x400) */
  function merc(lat, lng, zoom) { var s = 256 * Math.pow(2, zoom); var x = (lng + 180) / 360 * s; var sin = Math.sin(lat * Math.PI / 180); var y = (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * s; return [x, y]; }
  function vulKaart(p, buren, kaartUrl) {
    var box = $('[data-kaart]'); box.innerHTML = '';
    var lijst = (buren || []).filter(function (b) { return b.score; }).slice(0, 8);
    var vlak;
    if (kaartUrl && p.locatie) {
      vlak = el('div', 'kaartvlak'); var img = el('img'); img.src = kaartUrl; img.alt = ''; vlak.appendChild(img);
      var c = merc(p.locatie.latitude, p.locatie.longitude, 14);
      var plaats = function (loc) { var q = merc(loc.latitude, loc.longitude, 14); return [50 + (q[0] - c[0]) / 640 * 100, 50 + (q[1] - c[1]) / 400 * 100]; };
      var eigen = el('div', 'pin eigen'); eigen.style.left = '50%'; eigen.style.top = '50%'; eigen.appendChild(el('i')); var es = el('span'); es.appendChild(document.createTextNode(T.jij + ' ')); es.appendChild(el('b', null, p.score ? komma(p.score) + ' ★' : '')); eigen.appendChild(es); vlak.appendChild(eigen);
      lijst.filter(function (b) { return b.locatie && b.locatie.latitude; }).forEach(function (b, i) {
        var xy = plaats(b.locatie); if (xy[0] < 4 || xy[0] > 96 || xy[1] < 6 || xy[1] > 94) return;
        var d = el('div', 'pin'); d.style.left = xy[0] + '%'; d.style.top = xy[1] + '%'; d.style.animationDelay = (.4 + i * .4) + 's'; d.appendChild(el('i'));
        var sp = el('span'); sp.appendChild(document.createTextNode(b.naam + ' ')); sp.appendChild(el('b', null, komma(b.score) + ' ★')); d.appendChild(sp); vlak.appendChild(d);
      });
    } else {
      vlak = el('div', 'radar'); vlak.appendChild(el('div', 'veeg'));
      var e2 = el('div', 'pin eigen'); e2.style.left = '50%'; e2.style.top = '50%'; e2.appendChild(el('i')); var s2 = el('span'); s2.appendChild(document.createTextNode(T.jij + ' ')); s2.appendChild(el('b', null, p.score ? komma(p.score) + ' ★' : '')); e2.appendChild(s2); vlak.appendChild(e2);
      if (!lijst.length) { var leeg = el('div', 'pin leeg'); leeg.style.left = '50%'; leeg.style.top = '82%'; leeg.appendChild(el('span', null, T.geenBuren)); vlak.appendChild(leeg); }
      lijst.forEach(function (b, i) {
        var hoek = (i / lijst.length) * Math.PI * 2 - Math.PI / 2, afstand = 26 + (i % 3) * 9;
        var d = el('div', 'pin'); d.style.left = (50 + Math.cos(hoek) * afstand) + '%'; d.style.top = (50 + Math.sin(hoek) * afstand) + '%'; d.style.animationDelay = (.3 + i * .45) + 's'; d.appendChild(el('i'));
        var sp = el('span'); sp.appendChild(document.createTextNode(b.naam + ' ')); sp.appendChild(el('b', null, komma(b.score) + ' ★')); d.appendChild(sp); vlak.appendChild(d);
      });
    }
    box.appendChild(vlak);
    if (lijst.length) {
      var rij = lijst.map(function (b) { return { naam: b.naam, score: b.score, reviews: b.aantal_reviews, eigen: false }; });
      rij.push({ naam: p.naam, score: p.score || 0, reviews: p.aantal_reviews || 0, eigen: true });
      rij.sort(function (a, b) { return b.score - a.score || b.reviews - a.reviews; });
      var ol = el('ol', 'ranglijst');
      rij.slice(0, 7).forEach(function (x, i) { if (!x.eigen && i > 5 && !rij.slice(0, 7).some(function (y) { return y.eigen; })) return; var li = el('li', x.eigen ? 'eigen' : ''); li.style.animationDelay = (2 + i * .25) + 's'; li.appendChild(el('span', 'nr', String(i + 1))); li.appendChild(el('span', 'n', x.eigen ? T.jij + ' · ' + x.naam : x.naam)); li.appendChild(el('span', 's', komma(x.score) + ' ★')); li.appendChild(el('span', 'r', x.reviews + ' ' + T.reviews)); ol.appendChild(li); });
      var ei = rij.findIndex(function (x) { return x.eigen; });
      if (ei > 6) { var li2 = el('li', 'eigen'); li2.style.animationDelay = '3.8s'; li2.appendChild(el('span', 'nr', String(ei + 1))); li2.appendChild(el('span', 'n', T.jij + ' · ' + p.naam)); li2.appendChild(el('span', 's', komma(p.score) + ' ★')); li2.appendChild(el('span', 'r', (p.aantal_reviews || 0) + ' ' + T.reviews)); ol.appendChild(li2); }
      box.appendChild(ol);
    }
  }
  function vulPlatform(p, tw, buren, web) {
    var box = $('[data-platform]'); box.innerHTML = '';
    var lijst = el('div', 'platformlijst');
    var top = el('div', 'top');
    if (SALON) { top.appendChild(el('span', null, 'Treatwell')); top.appendChild(el('small', null, (p.categorie || 'kapper') + (p.plaats ? ' · ' + p.plaats : ''))); }
    else { top.appendChild(el('span', null, 'Thuisbezorgd')); top.appendChild(el('small', null, (p.categorie || 'restaurant') + (p.plaats ? ' · ' + p.plaats : ''))); }
    lijst.appendChild(top);
    lijst.appendChild(el('div', 'zoek', SALON ? fmt(A('%s salons in %s', '%s salons in %s'), tw && tw.totaal ? tw.totaal : '…', p.plaats || '') : fmt(A('Bezorgen in %s', 'Delivering in %s'), p.plaats || '')));
    var rijen = [];
    if (SALON) {
      ((tw && tw.stad_top) || []).slice(0, 4).forEach(function (s) { if (!tw || s.slug !== tw.slug) rijen.push({ naam: s.naam, sub: (s.score ? komma(s.score) + ' ★ · ' : '') + s.aantal_reviews + ' ' + T.reviews, eigen: false }); });
      if (tw) rijen.splice(Math.min(rijen.length, Math.max(0, (tw.positie || 99) - 1)), 0, { naam: tw.naam || p.naam, sub: (tw.score ? komma(tw.score) + ' ★ · ' : '') + tw.aantal_reviews + ' ' + T.reviews + (tw.positie ? ' · ' + fmt(A('plek %s', 'rank %s'), tw.positie) : ''), eigen: true, foto: (tw.fotos && tw.fotos[0]) || (p.fotos && p.fotos[0]) });
    } else {
      var gevonden = web && web.platformen && web.platformen.gevonden ? web.platformen.gevonden : [];
      (buren || []).filter(function (b) { return b.website_platform; }).slice(0, 4).forEach(function (b) { rijen.push({ naam: b.naam, sub: (b.score ? komma(b.score) + ' ★ · ' : '') + b.aantal_reviews + ' ' + T.reviews, eigen: false }); });
      if (gevonden.length) rijen.splice(Math.min(1, rijen.length), 0, { naam: p.naam, sub: (p.score ? komma(p.score) + ' ★ · ' : '') + (p.aantal_reviews || 0) + ' ' + T.reviews, eigen: true, foto: p.fotos && p.fotos[0] });
    }
    var opPlatform = rijen.some(function (r) { return r.eigen; });
    if (!rijen.length) rijen.push({ naam: A('Niemand uit je buurt gevonden', 'Nobody from your area found'), sub: '', eigen: false });
    rijen.forEach(function (r, i) {
      var d = el('div', 'rij' + (r.eigen ? ' eigen' : '')); d.style.animationDelay = (.3 + i * .35) + 's';
      var f = el('div', 'f'); if (r.foto) { var im = el('img'); im.src = r.foto; im.alt = ''; im.referrerPolicy = 'no-referrer'; f.appendChild(im); } d.appendChild(f);
      var t = el('div'); t.appendChild(el('b', null, r.naam)); t.appendChild(el('small', null, r.sub)); d.appendChild(t);
      d.appendChild(el('span', 'k', SALON ? A('Boek', 'Book') : A('Bestel', 'Order'))); lijst.appendChild(d);
    });
    box.appendChild(lijst);
    if (opPlatform) { var st = el('div', 'sticker'); st.appendChild(el('b', null, SALON ? '35%' : '14%')); st.appendChild(el('small', null, SALON ? A('op nieuwe klanten', 'on new clients') : A('+ €0,21 per bestelling', '+ €0.21 per order'))); box.appendChild(st); }
    sceneTitel('platform', opPlatform ? T.titel.platform : (SALON ? A('Niet op Treatwell gevonden: zo staan je buren er', 'Not found on Treatwell: this is how your neighbours look there') : A('Niet op een bezorgplatform gevonden', 'Not found on a delivery platform')));
  }
  function vulKnop(p) {
    var box = $('[data-knop]'); box.innerHTML = '';
    var w = el('div', 'knopstroom');
    var van = el('div', 'van'); van.appendChild(el('b', null, p.naam)); van.appendChild(el('span', 'cta', T.knopVan)); w.appendChild(van);
    w.appendChild(el('div', 'pijl', '→'));
    var naar = el('div', 'naar'); var pl = platformVan(p.website);
    var uitleg;
    var soc = socialVan(p.website);
    if (!p.website) { naar.classList.add('slecht'); naar.textContent = T.knopGeen; uitleg = T.knopUitlegGeen; }
    else if (soc) { naar.classList.add('slecht'); naar.textContent = soc; naar.appendChild(el('small', null, domein(p.website))); uitleg = A('Wie op Google op "' + T.knopVan + '" tikt, komt op ' + soc + ' terecht. Daar kan niemand direct ' + (SALON ? 'boeken' : 'bestellen') + '.', 'Whoever taps "' + T.knopVan + '" on Google lands on ' + soc + '. Nobody can ' + (SALON ? 'book' : 'order') + ' directly there.'); }
    else if (pl) { naar.classList.add('slecht'); naar.textContent = pl; naar.appendChild(el('small', null, domein(p.website))); uitleg = T.knopUitlegSlecht; }
    else { naar.classList.add('goed'); naar.textContent = T.knopGoed; naar.appendChild(el('small', null, domein(p.website))); uitleg = T.knopUitlegGoed; }
    w.appendChild(naar); box.appendChild(w); box.appendChild(el('p', 'knop-uitleg', uitleg));
  }
  var PLATFORMEN = SALON ? [['treatwell', 'Treatwell'], ['salonized', 'Salonized'], ['fresha', 'Fresha'], ['booksy', 'Booksy']] : [['thuisbezorgd', 'Thuisbezorgd'], ['takeaway', 'Thuisbezorgd'], ['ubereats', 'Uber Eats'], ['deliveroo', 'Deliveroo']];
  function platformVan(url) { var u = String(url || '').toLowerCase(); for (var i = 0; i < PLATFORMEN.length; i++) if (u.indexOf(PLATFORMEN[i][0]) !== -1) return PLATFORMEN[i][1]; return null; }
  function socialVan(url) { var m = String(url || '').match(/^https?:\/\/(?:www\.)?(instagram|facebook|tiktok)\.com\//i); return m ? m[1].charAt(0).toUpperCase() + m[1].slice(1) : null; }
  function vulSite(p, site, leeftijd, shot) {
    var b = $('[data-browser]'); b.innerHTML = '';
    var top = el('div', 'top'); top.appendChild(el('i')); top.appendChild(el('i')); top.appendChild(el('i')); top.appendChild(el('div', 'url', p.website || '')); b.appendChild(top);
    var body = el('div', 'body'); b.appendChild(body);
    if (!site || !site.bereikbaar) { body.appendChild(el('div', 'titel', site ? T.siteFout : T.geenSite)); if (site && site.fouten) site.fouten.slice(0, 2).forEach(function (f) { body.appendChild(el('div', 'regel', f)); }); return; }
    if (shot) { body.classList.add('met-shot'); var sh = el('div', 'shot'); var im = el('img'); im.src = shot; im.alt = ''; sh.appendChild(im); body.appendChild(sh); }
    var titel = el('div', 'titel'); body.appendChild(titel); typ(titel, site.titel || site.h1 || p.naam, 28);
    var ul = el('ul', 'checks'); body.appendChild(ul);
    var kn = site.knop;
    var regels = [['https', site.https && site.cert_ok !== false], ['viewport', site.viewport], ['titel', !!site.titel], ['omschrijving', !!site.omschrijving], ['h1', !!site.h1 || (site.js_app ? 'nvt' : false)], ['schema', site.schema_lokaal], ['knop', kn === 'eigen' || kn === 'abonnement' ? true : kn === 'marktplaats' ? 'half' : kn === 'onbekend' ? 'nvt' : false], ['telefoon', site.telefoon || (site.js_app ? 'nvt' : false)], ['uren', site.openingstijden || (site.js_app ? 'nvt' : false)]];
    regels.forEach(function (x, i) {
      var li = el('li', x[1] === true ? 'ok' : x[1] === 'half' ? 'half' : x[1] === 'nvt' ? 'nvt' : 'nee'); li.style.animationDelay = (.6 + i * .3) + 's';
      li.appendChild(el('i', null, x[1] === true ? '✓' : x[1] === 'half' ? '±' : x[1] === 'nvt' ? '?' : '✗'));
      li.appendChild(el('span', null, x[0] === 'knop' && (kn === 'marktplaats' || kn === 'abonnement') ? fmt(T.knopNaar, site.knop_systeem) : T.checks[x[0]]));
      ul.appendChild(li);
    });
    var st = [];
    if (leeftijd && leeftijd.sinds) st.push(fmt(T.sinds, leeftijd.sinds));
    if (site.generator) st.push(fmt(T.gebouwd, site.generator));
    if (st.length) b.appendChild(el('div', 'sinds', st.join(' · ')));
  }
  function vulMobiel(sp, shot) {
    var box = $('[data-mobiel]'); box.innerHTML = '';
    var vlak = el('div', 'mobiel-vlak');
    var tel = el('div', 'telefoon'); var scherm = el('div', 'scherm');
    var score = sp && sp.score != null ? sp.score : null;
    if (shot) { var im = el('img'); im.src = shot; im.alt = ''; scherm.appendChild(im); }
    else {
      var m = el('div', 'meter'); var ring = el('div', 'ring'); ring.innerHTML = '<svg viewBox="0 0 84 84"><circle class="spoor" cx="42" cy="42" r="36"/><circle class="boog" cx="42" cy="42" r="36"/></svg>';
      var g = el('div', 'getal', score == null ? '–' : '0'); ring.appendChild(g); m.appendChild(ring); m.appendChild(el('div', 'label', T.snelheid));
      m.appendChild(el('div', 'uit', sp ? (sp.lcp ? T.hoofd + sp.lcp : (sp.details || []).join(' · ') || T.nietGemeten) : T.nietGemeten)); scherm.appendChild(m);
      if (score != null) { var boog = ring.querySelector('.boog'); boog.style.stroke = score >= 90 ? 'var(--s-ok)' : score >= 50 ? 'var(--s-accent)' : 'var(--s-rood)'; animRing(boog, score, g); }
    }
    tel.appendChild(scherm); vlak.appendChild(tel);
    var rechts = el('div');
    if (shot) { var ring2 = el('div', 'ring'); ring2.innerHTML = '<svg viewBox="0 0 84 84"><circle class="spoor" cx="42" cy="42" r="36"/><circle class="boog" cx="42" cy="42" r="36"/></svg>'; var g2 = el('div', 'getal', score == null ? '–' : '0'); g2.appendChild(el('small', null, T.snelheid)); ring2.appendChild(g2); ring2.style.marginBottom = '1rem'; ring2.querySelector('.spoor').style.stroke = 'rgba(255,255,255,.14)'; rechts.appendChild(ring2); if (score != null) { var b2 = ring2.querySelector('.boog'); b2.style.stroke = score >= 90 ? 'var(--s-ok-op-donker)' : score >= 50 ? 'var(--s-accent)' : 'var(--s-rood-op-donker)'; animRing(b2, score, g2.firstChild ? g2 : null); } }
    var lcp = sp && sp.lcp ? (function (t) { var n = parseFloat(String(t).replace(',', '.')); return isNaN(n) ? null : (/\bms\b/.test(String(t)) ? n / 1000 : n); })(sp.lcp) : null;
    if (lcp != null) {
      var race = el('div', 'race');
      [[T.race.jij, lcp, lcp > 2.5], [T.race.snel, 1.2, false]].forEach(function (x) { var baan = el('div', 'baan' + (x[2] ? ' traag' : '')); var lab = el('label'); lab.appendChild(el('span', null, x[0])); lab.appendChild(el('b', null, komma(Math.round(x[1] * 10) / 10) + ' s')); baan.appendChild(lab); var sp2 = el('div', 'spoor'); var i = el('i'); i.style.setProperty('--d', Math.min(x[1], 8) + 's'); sp2.appendChild(i); baan.appendChild(sp2); race.appendChild(baan); setTimeout(function () { i.style.width = '100%'; }, 500); });
      race.appendChild(el('p', 'uitleg', T.race.uitleg)); rechts.appendChild(race);
    } else rechts.appendChild(el('p', 'uitleg', sp ? (sp.details || []).join(' · ') || T.nietGemeten : T.nietGemeten));
    vlak.appendChild(rechts); box.appendChild(vlak);
  }
  function vulInstagram(p, soc, box) {
    box = box || $('[data-scene="instagram"] [data-instagram]'); if (!box) return; box.innerHTML = '';
    var ig = soc && soc.instagram;
    if (!ig) { var k = el('div', 'ai-venster'); k.appendChild(el('div', 'vraag', T.ig.geen)); box.appendChild(k); return; }
    var w = el('div', 'ig');
    var kop = el('div', 'kop'); var av = el('div', 'av'); var avi = el('i'); if (p.fotos && p.fotos[0]) avi.style.backgroundImage = 'url("' + p.fotos[0] + '")'; av.appendChild(avi); kop.appendChild(av);
    var c = el('div', 'cijfers');
    if (ig.posts != null || ig.volgers != null) [[ig.posts, T.ig.posts], [ig.volgers, T.ig.volgers]].forEach(function (x) { var d = el('div'); var b = el('b', null, x[0] == null ? '–' : '0'); d.appendChild(b); d.appendChild(document.createTextNode(x[1])); c.appendChild(d); if (x[0] != null) setTimeout(function () { telOp(b, x[0], 1200, function (v) { return v.toLocaleString(EN ? 'en-GB' : 'nl-NL'); }); }, 500); });
    kop.appendChild(c); w.appendChild(kop);
    w.appendChild(el('div', 'handle', '@' + ig.handle));
    w.appendChild(el('div', 'bio', ig.bio || p.naam + (p.plaats ? ' · ' + p.plaats : '')));
    if (ig.bio_link) { var a = el('span', 'link aan', domein(ig.bio_link)); w.appendChild(a); }
    var raster = el('div', 'raster'); (p.fotos || []).slice(0, 6).forEach(function (u) { var i = el('i'); i.style.backgroundImage = 'url("' + u + '")'; raster.appendChild(i); }); for (var j = (p.fotos || []).slice(0, 6).length; j < 6; j++) raster.appendChild(el('i')); w.appendChild(raster);
    if (ig.bio_link || ig.bron === 'claude') { var naar = el('div', 'naar ' + (ig.bio_link ? (ig.bio_link_naar === 'eigen' ? 'goed' : 'slecht') : 'leeg')); naar.textContent = ig.bio_link ? (ig.bio_link_naar === 'eigen' ? T.ig.naar.eigen : fmt(T.ig.naar.ander, ig.bio_link_systeem || domein(ig.bio_link))) : T.ig.naar.leeg; w.appendChild(naar); }
    box.appendChild(w);
  }
  function vulAi(p, web, site) {
    var a = $('[data-ai]'); a.innerHTML = '';
    if (web && web.ai) {
      var vr = el('div', 'vraag'); var vt = el('span'); vr.appendChild(vt); a.appendChild(vr);
      var ant = el('div', 'antwoord'); var ol = el('ol'); ant.appendChild(ol); a.appendChild(ant);
      typ(vt, '“' + web.ai.vraag + '”', 30, function () {
        (web.ai.top || []).slice(0, 10).forEach(function (n, i) { var li = el('li', naamMatch(p.naam, n) ? 'eigen' : '', n); li.style.animationDelay = (i * .22) + 's'; ol.appendChild(li); });
        setTimeout(function () { a.appendChild(el('div', 'callout ' + (web.ai.genoemd ? 'groen' : 'rood'), web.ai.genoemd ? T.aiGenoemd : T.aiNiet)); }, 400 + (web.ai.top || []).length * 220);
      });
    } else if (web && web.serp) {
      var sr = web.serp; a.appendChild(el('div', 'vraag', T.serpKop + '“' + sr.term + '”'));
      var ant2 = el('div', 'antwoord'); var ol2 = el('ol'); ant2.appendChild(ol2); a.appendChild(ant2);
      (sr.top || []).slice(0, 10).forEach(function (x, i) { var li = el('li', sr.positie === i + 1 ? 'eigen' : '', x.titel); li.style.animationDelay = (i * .18) + 's'; ol2.appendChild(li); });
      setTimeout(function () { a.appendChild(el('div', 'callout ' + (sr.positie ? 'groen' : 'rood'), sr.positie ? fmt(T.serpPos, sr.positie) : T.serpNiet)); }, 400 + (sr.top || []).length * 180);
    } else a.appendChild(el('div', 'vraag', T.aiNietGemeten));
    var chips = el('div', 'platform-chips'); a.appendChild(chips);
    var gevonden = (web && web.platformen && web.platformen.gevonden) ? web.platformen.gevonden.slice() : null;
    /* wat de site en de Google-link al bewijzen telt altijd mee */
    var bewezen = []; var gp = platformVan(p.website); if (gp) bewezen.push(gp);
    ((site && site.platformlinks) || []).forEach(function (x) { if (bewezen.indexOf(x.platform) === -1) bewezen.push(x.platform); });
    if (site && site.knop === 'marktplaats' && site.knop_systeem && bewezen.indexOf(site.knop_systeem) === -1) bewezen.push(site.knop_systeem);
    if (bewezen.length) { gevonden = gevonden || []; bewezen.forEach(function (n) { if (gevonden.indexOf(n) === -1) gevonden.push(n); }); }
    var onzeker = !!(web && web.platformen && web.platformen.onzeker && !(gevonden && gevonden.length));
    var namen = []; PLATFORMEN.forEach(function (x) { if (namen.indexOf(x[1]) === -1) namen.push(x[1]); });
    namen.forEach(function (naam, i) {
      var ja = gevonden ? gevonden.indexOf(naam) !== -1 : null;
      var c = el('span', 'chip ' + (ja === null ? '' : ja ? 'ja' : onzeker ? 'twijfel' : 'nee'), ja === null ? naam + ': ' + T.platformOnbekend : ja ? fmt(T.platformJa, naam) : onzeker ? fmt(T.platformTwijfel, naam) : fmt(T.platformNee, naam)); c.style.animationDelay = (1 + i * .3) + 's'; chips.appendChild(c);
    });
  }
  function vulStempel(r) {
    var box = $('[data-stempel]'); box.innerHTML = '';
    var vlak = el('div', 'slot-vlak');
    var bon = el('div', 'bon');
    var kop = el('div', 'bon-kop'); kop.appendChild(el('b', null, T.titel.stempel)); kop.appendChild(el('small', null, r.profiel.naam)); bon.appendChild(kop);
    var regels = [];
    if (r.kosten) r.kosten.posten.forEach(function (p) { if (p.bedrag || p.id !== 'betaalkosten') regels.push([p.label, p.bedrag]); });
    else if (r.commissie) regels.push([T.commissie.perMaand, r.commissie.per_maand]);
    var totaal = r.kosten ? r.kosten.per_maand : (r.commissie ? r.commissie.per_maand : 0);
    regels.forEach(function (x, i) { var d = el('div', 'bon-regel'); d.style.animationDelay = (.3 + i * .5) + 's'; d.appendChild(el('span', null, x[0])); d.appendChild(el('span', 'mono' + (x[1] ? ' rood' : ''), euro(x[1]) + A(' p/m', ' p/m'))); bon.appendChild(d); });
    var tot = el('div', 'bon-regel totaal'); tot.style.animationDelay = (.5 + regels.length * .5) + 's'; tot.appendChild(el('span', null, T.kosten.perJaar)); var tv = el('span', 'groot' + (totaal ? ' rood' : ''), euro(0)); tot.appendChild(tv); bon.appendChild(tot);
    setTimeout(function () { telOp(tv, totaal * 12, 1400, euro); }, 600 + regels.length * 500);
    bon.appendChild(el('div', 'bon-voet', r.kosten ? (r.kosten.posten[1] && r.kosten.posten[1].aanname) || '' : (r.commissie ? r.commissie.aanname : '')));
    vlak.appendChild(bon);
    var st = el('div', 'stempel ' + (r.score.totaal >= 75 ? 'ok' : r.score.totaal >= 50 ? 'half' : '')); st.style.animationDelay = (1.6 + regels.length * .5) + 's';
    st.appendChild(el('b', null, String(r.score.totaal))); st.appendChild(el('small', null, T.van)); st.appendChild(el('small', null, r.profiel.naam)); vlak.appendChild(st);
    box.appendChild(vlak);
  }

  /* ---------- de scan zelf: elf scènes, de klok loopt mee met de data ---------- */
  var DUUR = { opening: [4200, 5600], reviews: [6600, 9000], fotos: [4500, 6600], kaart: [7000, 9500], website: [7000, 10000], mobiel: [5600, 7600], instagram: [5000, 6600], stempel: [5200, 6600] };
  var VOLGORDE = ['opening', 'reviews', 'fotos', 'kaart', 'website', 'mobiel', 'instagram', 'stempel'];
  function restTijd(vanaf) { var i = VOLGORDE.indexOf(vanaf); return VOLGORDE.slice(i).reduce(function (a, n) { return a + DUUR[n][0]; }, 0) / 1000; }
  /* speel een scène: vul met data (wacht eerst op de belofte, hooguit tot max), blijf minimaal min staan */
  async function speel(naam, belofte, vul) {
    scene(naam); klokZet(restTijd(naam));
    var t0 = Date.now(); var data = null;
    if (belofte) { data = await Promise.race([belofte, wacht(DUUR[naam][1]).then(function () { return '__wacht__'; })]); if (data === '__wacht__') { scene(naam); data = await belofte; } }
    try { vul(data); } catch (e) { /* een scène die stuk gaat mag de scan niet breken */ }
    var over = DUUR[naam][0] - (Date.now() - t0);
    if (over > 0) await wacht(over);
  }
  var bezig = false;
  async function scan(q, place_id) {
    if (bezig) return; bezig = true;
    fout.hidden = true; toon(theater); logStart(); log(T.log.start, 'kop');
    $('[data-th-kop]').textContent = T.scanning + (q || '…'); $('[data-th-zaak]').textContent = '';
    klokStart(Math.round(restTijd('opening')) + 4);
    scene('opening');
    var P;
    try { P = await post('/api/scan/place', { q: q, place_id: place_id }); } catch (e) { P = null; }
    if (!P || !P.profiel) { bezig = false; klokStop(); meldFout(P && P._status === 404 ? T.fout.nietGevonden : T.fout.server); return; }
    var p = P.profiel, tw = P.treatwell || null;
    try { history.replaceState(null, '', (EN ? '/en' : '') + '/scan.html?q=' + encodeURIComponent(p.naam + (p.plaats ? ', ' + p.plaats : ''))); } catch (e) {}
    var eigenSite = p.website && !socialVan(p.website);
    log(p.bron === 'treatwell' ? T.log.profielTw : fmt(T.log.profiel, komma(p.score), p.aantal_reviews || 0), 'goed', 'opening');
    log(!p.website ? T.log.geenSite : socialVan(p.website) ? A('Geen eigen website: Google linkt naar ' + socialVan(p.website), 'No website of your own: Google links to ' + socialVan(p.website)) : fmt(T.log.site, domein(p.website)), eigenSite ? '' : 'slecht', 'opening');
    if ((p.fotos || []).length) log(fmt(T.log.fotos, p.fotos.length), '', 'fotos');
    log((p.reviews || []).length ? fmt(A('%s recente reviews bekeken', '%s recent reviews read'), p.reviews.length) : T.geenReviews, (p.reviews || []).length ? '' : 'slecht', 'reviews');
    if (SALON) log(tw ? fmt(T.log.tw, tw.aantal_reviews, tw.positie || '?', tw.totaal || '?', tw.stad || p.plaats) : T.log.twNee, tw ? 'slecht' : 'goed', 'platform');
    if ((P.concurrenten || []).length) log(fmt(T.log.buren, P.concurrenten.length), '', 'kaart');
    if (P.kaart && P.kaart.term) log(P.kaart.positie ? fmt(T.log.kaart, P.kaart.term, P.kaart.positie) : fmt(T.log.kaartNiet, P.kaart.term, P.kaart.totaal || 20), P.kaart.positie && P.kaart.positie <= 3 ? 'goed' : P.kaart.positie ? '' : 'slecht', 'kaart');
    var gk = platformVan(p.website) || socialVan(p.website); log(fmt(T.log.gKnop, !p.website ? T.knopGeen : gk ? gk : domein(p.website)), gk || !p.website ? 'slecht' : 'goed', 'knop');

    /* zware stappen alvast starten; de voorstelling loopt intussen door */
    var siteP = p.website ? post('/api/scan/site', { url: p.website, profiel: p }).catch(function () { return { site: null, leeftijd: null, social: null }; }) : Promise.resolve({ site: null, leeftijd: null, social: { instagram: null, consistentie: {} } });
    var speedP = eigenSite ? post('/api/scan/speed', { url: p.website }).catch(function () { return { snelheid: null }; }) : Promise.resolve({ snelheid: null });
    var webP = post('/api/scan/web', { profiel: p, concurrenten: P.concurrenten || [] }).catch(function () { return { ai: null, platformen: null }; });
    siteP.then(function (S) {
      var s = S.site;
      if (s && !s.social_url) { log(s.bereikbaar ? fmt(T.log.siteOk, s.titel || domein(s.url)) : T.log.siteNee, s.bereikbaar ? 'goed' : 'slecht', 'website'); if (s.generator) log(fmt(T.log.bouwer, s.generator), '', 'website'); if (S.leeftijd && S.leeftijd.sinds) log(fmt(T.log.sinds, S.leeftijd.sinds), '', 'website'); log(fmt(T.log.knop, s.knop === 'eigen' ? T.log.knopEigen : s.knop === 'geen' ? T.log.knopGeen : s.knop_systeem || s.knop), s.knop === 'eigen' || s.knop === 'abonnement' ? 'goed' : s.knop === 'onbekend' ? '' : 'slecht', 'website'); }
      var ig = S.social && S.social.instagram;
      if (ig) { log(ig.volgers != null ? fmt(T.log.igCijfers, ig.handle, ig.volgers.toLocaleString(EN ? 'en-GB' : 'nl-NL'), ig.posts == null ? '–' : ig.posts) : fmt(T.log.ig, ig.handle), 'goed', 'instagram'); if (ig.bio_link) log(fmt(T.log.igBio, ig.bio_link_systeem || domein(ig.bio_link)), ig.bio_link_naar === 'eigen' ? 'goed' : 'slecht', 'instagram'); }
      else if (s) log(T.log.igGeen, 'slecht', 'instagram');
    });
    speedP.then(function (SP) { if (SP.snelheid && SP.snelheid.score != null) log(fmt(T.log.snelheid, SP.snelheid.score), SP.snelheid.score >= 90 ? 'goed' : SP.snelheid.score < 50 ? 'slecht' : '', 'mobiel'); else if (p.website) log(T.log.snelheidNiet, '', 'mobiel'); });
    webP.then(function (W) {
      if (W.platformen) { var gev = W.platformen.gevonden && W.platformen.gevonden.length; log(gev ? fmt(A('Staat op %s', 'Listed on %s'), W.platformen.gevonden.join(', ')) : W.platformen.onzeker ? A('Platformvermelding niet zeker', 'Platform listing uncertain') : A('Niet op een bezorgplatform gevonden', 'Not found on a delivery platform'), '', 'opening'); }
      var bp = (W.buren_platform || []).filter(function (x) { return x.op_platform != null; });
    });

    await speel('opening', null, function () { vulOpening(p); });
    await speel('reviews', null, function () { vulReviews(p); });
    if ((p.fotos || []).length) await speel('fotos', null, function () { vulFotos(p); });
    await speel('kaart', null, function () { vulKaart(p, P.concurrenten, P.kaart_url); });
    var S = null, SP = null, W = null;
    if (eigenSite) {
      await speel('website', siteP, function (d) { S = d; vulSite(p, S.site, S.leeftijd, null); });
      await speel('mobiel', speedP, function (d) { SP = d; vulMobiel(SP.snelheid, SP.snelheid && SP.snelheid.screenshot); if (SP.snelheid && SP.snelheid.screenshot && S && S.site && S.site.bereikbaar) vulSite(p, S.site, S.leeftijd, SP.snelheid.screenshot); });
    } else { S = await siteP; SP = await speedP; }
    if (SALON || (S && S.social && S.social.instagram)) await speel('instagram', null, function () { vulInstagram(p, S && S.social); });
    W = await webP;

    log(T.log.analyse, 'kop'); klokZet(DUUR.stempel[0] / 1000 + 6);
    var analyseP = post('/api/scan/analyse', { profiel: p, treatwell: tw, site: S && S.site, leeftijd: S ? S.leeftijd : null, social: S ? S.social : null, snelheid: SP && SP.snelheid, concurrenten: P.concurrenten, kaart: P.kaart, kaart_url: P.kaart_url, ai: W && W.ai, serp: W && W.serp, platformen: W && W.platformen, buren_platform: W && W.buren_platform, taal: EN ? 'en' : 'nl' }).catch(function () { return null; });
    var AA = null;
    await speel('stempel', analyseP, function (d) { AA = d; if (AA && AA.rapport) { log(fmt(T.log.klaar, AA.rapport.controles_totaal, AA.rapport.controles_beter), 'kop'); log(fmt(T.log.score, AA.rapport.score.totaal), 'goed', 'stempel'); vulStempel(AA.rapport); } });
    klokStop(); bezig = false;
    if (!AA || !AA.rapport) { meldFout(T.fout.server); return; }
    await wacht(700);
    toonRapport(AA.rapport, true);
  }

  /* ---------- het rapport ---------- */
  var huidig = null, leadData = {};
  function sectieVolgorde(r) { return Object.keys(r.score.onderdelen); }
  function toonRapport(r, vers) {
    huidig = r;
    var url = basis + '/scan/r/' + r.id;
    try { history.replaceState(null, '', (EN ? '/en' : '') + '/scan/r/' + r.id); } catch (e) {}
    document.title = r.profiel.naam + ' · ' + T.score + ' ' + r.score.totaal + '/100';
    toon(rapport);
    var o = r.score.onderdelen, kleur = r.score.totaal >= 75 ? 'var(--s-ok-op-donker)' : r.score.totaal >= 50 ? 'var(--s-accent-licht)' : 'var(--s-rood-op-donker)';
    var k = $('[data-score-kaart]'); k.innerHTML = '';
    var ring = el('div', 'ring'); ring.innerHTML = '<svg viewBox="0 0 84 84"><circle class="spoor" cx="42" cy="42" r="36"/><circle class="boog" cx="42" cy="42" r="36" style="stroke:' + kleur + '"/></svg>';
    var g = el('div', 'getal'); var gs = el('span', null, String(r.score.totaal)); g.appendChild(gs); g.appendChild(el('small', null, T.van)); ring.appendChild(g); k.appendChild(ring);
    k.appendChild(el('div', 'oordeel ' + r.score.oordeel, T.score + ': ' + T.oordeel[r.score.oordeel]));
    k.appendChild(el('div', 'zaak', r.profiel.naam + (r.profiel.plaats ? ' · ' + r.profiel.plaats : '')));
    var ds = el('div', 'deelscores');
    sectieVolgorde(r).forEach(function (naam) {
      var a = el('a'); a.href = '#s-' + naam;
      var rij = el('div', 'r'); rij.appendChild(el('span', null, T.secties[naam] || naam)); rij.appendChild(el('b', null, o[naam].punten + '/' + o[naam].max)); a.appendChild(rij);
      var b = el('div', 'b'); var i = el('i'); var pct = o[naam].punten / o[naam].max; i.style.setProperty('--c', pct >= .75 ? 'var(--s-ok-op-donker)' : pct >= .45 ? 'var(--s-accent-licht)' : 'var(--s-rood-op-donker)'); b.appendChild(i); a.appendChild(b); ds.appendChild(a);
      setTimeout(function () { i.style.setProperty('--w', Math.round(pct * 100) + '%'); }, 300);
    });
    k.appendChild(ds);
    var acts = el('div', 'acties');
    var call = el('a', 'knop knop-messing', T.call); call.href = '#afspraak'; call.addEventListener('click', function () { var b = document.querySelector('#afspraak .afspraak'); var o = document.querySelector('#afspraak > button.knop'); if (b && o) { b.hidden = false; o.hidden = true; o.click(); } }); acts.appendChild(call);
    var deel = el('button', 'knop knop-lijn', T.deel); deel.type = 'button'; deel.addEventListener('click', function () { kopieer(url, deel); }); acts.appendChild(deel);
    var opnieuw = el('a', 'knop knop-lijn knop-klein', T.opnieuw); opnieuw.href = (EN ? '/en' : '') + '/scan.html'; acts.appendChild(opnieuw);
    k.appendChild(acts);
    var d = el('div', 'deel'); d.textContent = url.replace(/^https?:\/\//, ''); k.appendChild(d);
    animRing(ring.querySelector('.boog'), r.score.totaal, vers ? gs : null);

    var h = $('[data-rapport-hoofd]'); h.innerHTML = '';
    h.appendChild(el('h1', null, r.tekst.kop));
    h.appendChild(el('p', 'samenvatting', r.tekst.samenvatting));
    if (r.conclusies && r.conclusies.length) h.appendChild(conclusies(r));
    h.appendChild(ringen(r));
    if (r.controles && r.controles.length) h.appendChild(telling(r));
    h.appendChild(r.kosten ? kaartKosten(r) : kaartCommissie(r));
    sectieVolgorde(r).filter(function (n) { return !/commissie|kosten/.test(n); }).forEach(function (naam) { h.appendChild(kaartSectie(r, naam)); });
    h.appendChild(kaartActies(r));
    h.appendChild(kaartAfspraak(r));
    h.appendChild(kaartProefsite(r));
    h.appendChild(kaartCta(r, url));
    if (window.Motion && window.Motion.kijk) { h.querySelectorAll('.r-kaart, .rapport-cta, .grote-getallen').forEach(function (x) { x.setAttribute('data-rev', ''); }); window.Motion.kijk(rapport); }
    if (window.innerWidth < 1020) rapport.scrollIntoView({ block: 'start' });
    poortPlan(r);
  }
  function conclusies(r) {
    var w = el('section', 'conclusies'); w.appendChild(el('h2', null, T.conclusies));
    var ol = el('ol');
    r.conclusies.slice(0, 3).forEach(function (c, i) { var li = el('li'); li.appendChild(el('i', null, String(i + 1))); var a = el('a', null, c.zin); a.href = '#s-' + c.sectie; li.appendChild(a); ol.appendChild(li); });
    w.appendChild(ol); return w;
  }
  /* zes ringen met subscore, één per domein; klik springt naar het blok */
  function ringen(r) {
    var w = el('div', 'ringen');
    sectieVolgorde(r).forEach(function (naam) {
      var o = r.score.onderdelen[naam]; var pct = o.max ? o.punten / o.max : 0;
      var a = el('a', 'ring-kaart'); a.href = '#s-' + naam;
      var ring = el('div', 'ring'); ring.innerHTML = '<svg viewBox="0 0 84 84"><circle class="spoor" cx="42" cy="42" r="36"/><circle class="boog" cx="42" cy="42" r="36"/></svg>';
      var g = el('div', 'getal'); var gs = el('span', null, '0'); g.appendChild(gs); g.appendChild(el('small', null, '/ ' + o.max)); ring.appendChild(g); a.appendChild(ring);
      var boog = ring.querySelector('.boog'); boog.style.stroke = pct >= .75 ? 'var(--s-ok)' : pct >= .45 ? 'var(--s-accent)' : 'var(--s-rood)';
      a.appendChild(el('b', null, T.secties[naam] || naam));
      w.appendChild(a);
      setTimeout(function () { animRing(boog, Math.round(pct * 100), null); telOp(gs, o.punten, 1200); }, 300);
    });
    return w;
  }
  function groteGetallen(r) {
    var w = el('div', 'grote-getallen');
    var geld = r.kosten ? r.kosten.per_jaar : (r.commissie ? r.commissie.per_jaar : 0);
    var g1 = el('div', 'groot-getal'); g1.appendChild(el('div', 'k', T.groot.geld)); var v1 = el('div', 'v ' + (geld ? 'rood' : 'ok'), geld ? euro(0) : T.groot.geldNul); g1.appendChild(v1); var s1 = el('div', 's'); var a1 = el('a', null, T.groot.naar); a1.href = '#s-' + (r.kosten ? 'kosten' : 'commissie'); s1.appendChild(a1); g1.appendChild(s1); w.appendChild(g1);
    if (geld) setTimeout(function () { telOp(v1, geld, 1600, euro); }, 400);
    var o = r.score.onderdelen.concurrentie || {}; var feit = (o.feiten || [])[0] || '';
    var m = feit.match(/(\d+) van (\d+)|(\d+) of (\d+)/);
    var g2 = el('div', 'groot-getal'); g2.appendChild(el('div', 'k', T.groot.rang)); g2.appendChild(el('div', 'v' + (m && +(m[1] || m[3]) <= 3 ? ' ok' : ''), m ? (m[1] || m[3]) + ' / ' + (m[2] || m[4]) : '–')); var s2 = el('div', 's'); var a2 = el('a', null, m ? T.groot.naar : T.groot.rangNiet); a2.href = '#s-concurrentie'; s2.appendChild(a2); g2.appendChild(s2); w.appendChild(g2);
    var ai = r.vindbaarheid && r.vindbaarheid.ai;
    var g3 = el('div', 'groot-getal'); g3.appendChild(el('div', 'k', T.groot.ai)); g3.appendChild(el('div', 'v ' + (ai ? (ai.genoemd ? 'ok' : 'rood') : ''), ai ? (ai.genoemd ? T.groot.ja : T.groot.nee) : T.groot.aiNiet)); var s3 = el('div', 's'); var a3 = el('a', null, T.groot.naar); a3.href = '#s-vindbaarheid'; s3.appendChild(a3); g3.appendChild(s3); w.appendChild(g3);
    return w;
  }
  function telling(r) {
    var w = el('div', 'telling');
    var b1 = el('span'); b1.appendChild(el('b', null, String(r.controles_totaal))); b1.appendChild(document.createTextNode(' ' + fmt(T.bekeken, '').trim())); w.appendChild(b1);
    var st = el('div', 'staaf'); var i = el('i'); st.appendChild(i); w.appendChild(st);
    var b2 = el('span'); b2.appendChild(el('b', null, String(r.controles_beter))); b2.appendChild(document.createTextNode(' ' + fmt(T.beter, '').trim())); w.appendChild(b2);
    setTimeout(function () { i.style.setProperty('--w', Math.round((r.controles_goed || (r.controles_totaal - r.controles_beter)) / Math.max(1, r.controles_totaal) * 100) + '%'); }, 400);
    return w;
  }
  function kopKaart(naam, onderdeel) {
    var kop = el('div', 'kop'); var h2 = el('h2'); h2.id = 's-' + naam;
    kop.addEventListener('click', function (e) { if (e.target.closest('a')) return; kop.parentNode.classList.toggle('dicht'); });
    var ic = el('span', 'bullet-icoon'); ic.innerHTML = '<svg><use href="assets/iconen.svg#' + (ICONEN[naam] || 'i-vink') + '"/></svg>'; h2.appendChild(ic); h2.appendChild(document.createTextNode(T.secties[naam] || naam)); kop.appendChild(h2);
    if (onderdeel) { var pct = onderdeel.punten / onderdeel.max; kop.appendChild(el('span', 'punten ' + (pct >= .75 ? 'ok' : pct >= .45 ? 'half' : 'nee'), onderdeel.punten + ' / ' + onderdeel.max + ' ' + T.punten)); }
    return kop;
  }
  function controlesVan(r, sectie, open) {
    var lijst = (r.controles || []).filter(function (c) { return c.sectie === sectie; });
    if (!lijst.length) return null;
    lijst.sort(function (a, b) { return (a.ok === false ? 0 : a.ok === true ? 1 : 2) - (b.ok === false ? 0 : b.ok === true ? 1 : 2); });
    var det = el('details', 'controles'); det.open = false; /* dropdown: dicht tot je klikt */
    var sum = el('summary'); sum.appendChild(el('span', null, T.controles)); var tel = el('span', 'tel'); var nee = lijst.filter(function (c) { return c.ok === false; }).length, ok = lijst.filter(function (c) { return c.ok === true; }).length;
    if (nee) tel.appendChild(el('i', 'nee', nee + ' ✗')); if (ok) tel.appendChild(el('i', 'ok', ok + ' ✓')); sum.appendChild(tel); det.appendChild(sum);
    var kol = el('div', 'controles-kolommen');
    function kolom(titel, soort, items) {
      var w = el('div', 'kolom ' + soort); if (!items.length) return null;
      w.appendChild(el('h4', null, titel + ' · ' + items.length));
      var ul = el('ul');
      items.forEach(function (c) { var li = el('li', c.ok === true ? 'ok' : c.ok === false ? 'nee' : 'nvt'); li.appendChild(el('i', null, c.ok === true ? '✓' : c.ok === false ? '✗' : '?')); var sp = el('span', null, c.zin); if (c.bron && /^https?:/.test(c.bron)) { var a = el('a', null, T.bron); a.href = c.bron; a.target = '_blank'; a.rel = 'noopener'; sp.appendChild(a); } li.appendChild(sp); ul.appendChild(li); });
      w.appendChild(ul); return w;
    }
    var nee = lijst.filter(function (c) { return c.ok === false; });
    var ja = lijst.filter(function (c) { return c.ok === true; });
    /* niet gemeten: apart, grijs, zelfde zin maar één keer */
    var gezien = {}; var nvt = lijst.filter(function (c) { if (c.ok !== null) return false; if (gezien[c.zin]) return false; gezien[c.zin] = true; return true; });
    var l = kolom(T.moetBeter, 'nee', nee);
    var r2 = kolom(T.inOrde, 'ok', ja);
    if (l) kol.appendChild(l); if (r2) kol.appendChild(r2);
    if (!l || !r2) kol.classList.add('een');
    else { var a = Math.max(1, nee.length), b = Math.max(1, ja.length); var fa = Math.min(2, Math.max(.5, a / b)); kol.style.gridTemplateColumns = 'minmax(0, ' + fa.toFixed(2) + 'fr) minmax(0, 1fr)'; }
    det.appendChild(kol);
    var n2 = kolom(T.nietGemeten, 'nvt', nvt); if (n2) det.appendChild(n2);
    return det;
  }
  function kaartSectie(r, naam) {
    var o = r.score.onderdelen[naam];
    var k = el('section', 'r-kaart'); k.appendChild(kopKaart(naam, o));
    k.appendChild(el('p', 'uitleg', (r.tekst.onderdelen || {})[naam] || ''));
    var s = r.site;
    if (naam === 'website' && s && s.bereikbaar) {
      var rij = el('div', 'site-rij');
      if (r.snelheid && r.snelheid.screenshot) { var sh = el('div', 'shot'); var im = el('img'); im.src = r.snelheid.screenshot; im.alt = ''; sh.appendChild(im); rij.appendChild(sh); } else rij.classList.add('zonder-shot');
      var dl = el('dl');
      var kn = s.knop || (s.bestelknop === 'eigen' ? 'eigen' : s.bestelknop === 'platform' ? 'marktplaats' : s.bestelknop === 'onbekend' ? 'onbekend' : 'geen');
      [[T.site.sinds, r.leeftijd && r.leeftijd.sinds ? r.leeftijd.sinds : T.site.onbekend], [T.site.bouwer, s.generator || T.site.onbekend], [T.site.snelheid, r.snelheid && r.snelheid.score != null ? r.snelheid.score + '/100' + (r.snelheid.lcp ? ' · ' + r.snelheid.lcp : '') : T.nietGemeten], [T.site.boeken, fmt(T.site.knop[kn] || T.site.knop.geen, s.knop_systeem || s.bestel_platform || '')]].forEach(function (x) { dl.appendChild(el('dt', null, x[0])); dl.appendChild(el('dd', null, x[1])); });
      rij.appendChild(dl); k.appendChild(rij);
    }
    if (naam === 'vindbaarheid') {
      var v = r.vindbaarheid || {};
      if (v.term) k.appendChild(el('div', 'callout ' + (v.positie && v.positie <= 3 ? 'groen' : v.positie ? 'geel' : 'rood'), fmt(T.kaart, v.term) + ': ' + (v.positie ? fmt(T.kaartPos, v.positie, v.totaal || 20) : fmt(T.kaartNiet, v.totaal || 20))));
      if (v.ai && v.ai.top && v.ai.top.length) { var ai = el('div', 'ai-venster'); ai.style.boxShadow = 'none'; ai.style.padding = '1rem 1.1rem'; ai.style.marginTop = '.9rem'; ai.style.background = 'var(--s-papier)'; ai.appendChild(el('div', 'vraag', T.aiVraag + '“' + v.ai.vraag + '”')); var ant = el('div', 'antwoord'); var ol = el('ol'); v.ai.top.slice(0, 10).forEach(function (n) { var li = el('li', naamMatch(r.profiel.naam, n) ? 'eigen' : '', n); li.style.animation = 'none'; li.style.opacity = 1; ol.appendChild(li); }); ant.appendChild(ol); ai.appendChild(ant); k.appendChild(ai); }
      if (r.treatwell && /^https:\/\/(www\.)?treatwell\./.test(r.treatwell.url || '')) { var a = el('a', 'knop knop-lijn knop-klein', A('Bekijk je Treatwell-pagina', 'View your Treatwell page')); a.href = r.treatwell.url; a.target = '_blank'; a.rel = 'noopener'; a.style.marginTop = '.9rem'; k.appendChild(a); }
    }
    if (naam === 'concurrentie') {
      if (o.pijlers && o.pijlers.length) {
        var pj = el('div', 'pijlers');
        o.pijlers.forEach(function (x) { var d = el('div', 'pijler ' + (x.punten >= 3 ? 'ok' : x.punten >= 2 ? 'half' : 'nee')); d.appendChild(el('b', null, x.label)); var w = ''; if (x.id === 'website') w = x.jij ? A('jij én ' + x.buren + ' van ' + x.totaal + ' buren', 'you and ' + x.buren + ' of ' + x.totaal + ' neighbours') : A(x.buren + ' van ' + x.totaal + ' buren wel, jij niet', x.buren + ' of ' + x.totaal + ' neighbours do, you do not'); else if (x.id === 'score' || x.id === 'reviews') w = fmt(A('plek %s van %s', 'rank %s of %s'), x.rang, x.totaal); else if (x.id === 'vindbaarheid') w = x.jij ? fmt(A('plek %s in Google Maps', 'position %s in Google Maps'), x.jij) : A('niet in de top ' + x.totaal, 'not in the top ' + x.totaal); else if (x.id === 'direct') w = x.jij ? A('op je eigen site', 'on your own site') : A('niet bij jou: wie wil, moet bellen of naar een platform', 'not with you: whoever wants to has to call or go to a platform'); d.appendChild(el('span', null, w)); d.appendChild(el('i', null, x.punten + '/3')); pj.appendChild(d); });
        k.appendChild(pj);
      }
      if (r.kaart_url && r.profiel.locatie) { var kj = el('div', 'kaartje'); var km = el('img'); km.src = r.kaart_url; km.alt = ''; km.loading = 'lazy'; kj.appendChild(km); var ep = el('div', 'pin eigen'); ep.style.left = '50%'; ep.style.top = '50%'; ep.style.animation = 'none'; ep.style.opacity = 1; ep.appendChild(el('i')); ep.appendChild(el('span', null, T.jij)); kj.appendChild(ep); k.appendChild(kj); }
      if ((r.concurrenten || []).length) {
        /* de kolom "Google-knop gaat naar" alleen als de eigen knop een probleem is (naar een platform, of er is geen site) */
        var eigenPlat = o.platform || (r.score.onderdelen.profiel || {}).platform;
        var knopKolom = !r.profiel.website || !!eigenPlat;
        var metAfstand = r.concurrenten.some(function (c) { return typeof c.afstand_m === 'number'; });
        var afst = function (m) { return m == null ? '' : m < 1000 ? m + ' m' : komma(Math.round(m / 100) / 10) + ' km'; };
        /* pijlers: eigen site, score, reviews, direct bestellen, op het platform; de eigen zaak staat waar hij hoort in de ranglijst */
        var tab = o.tabel || null;
        var opPl = false;
        var ja = EN ? 'yes' : 'ja', nee = EN ? 'no' : 'nee';
        var koppen = [T.buren.naam, T.buren.score, T.buren.reviews].concat(metAfstand ? [T.afstand] : []).concat([A('Eigen site', 'Own site')]).concat(opPl ? [A('Op Thuisbezorgd', 'On Thuisbezorgd')] : []).concat(knopKolom ? [T.buren.link] : []);
        var ts = el('div', 'tabel-scroll'); var tb = el('table'); tb.innerHTML = '<thead><tr>' + koppen.map(function (k) { return '<th>' + k + '</th>'; }).join('') + '</tr></thead>';
        var body = el('tbody');
        var socialHost = function (u) { return /instagram\.com|facebook\.com|tiktok\.com/i.test(String(u || '')); };
        var rijen = r.concurrenten.filter(function (c) { return c.score; }).slice(0, 8).map(function (c) { var t = tab ? tab.find(function (x) { return x.naam === c.naam; }) : null; return { naam: c.naam, score: c.score, reviews: c.aantal_reviews, afstand: c.afstand_m, site: t ? t.eigen_site : !!(c.website && !c.website_platform && !socialHost(c.website)), op: t ? t.op_platform : null, link: c.website_platform ? c.website_platform : c.website ? T.buren.eigen : T.buren.geen, eigen: false }; });
        var eigenSite = !!(r.profiel.website && !eigenPlat && !(r.site && r.site.social_url));
        rijen.push({ naam: r.profiel.naam, score: r.profiel.score, reviews: r.profiel.aantal_reviews, afstand: null, site: eigenSite, op: (r.platformen && r.platformen.gevonden || []).indexOf('Thuisbezorgd') !== -1, link: eigenPlat || (r.profiel.website ? T.buren.eigen : T.buren.geen), eigen: true });
        rijen.sort(function (a, b) { return ((b.site ? 1 : 0) - (a.site ? 1 : 0)) || (b.score || 0) - (a.score || 0) || (b.reviews || 0) - (a.reviews || 0); });
        rijen.forEach(function (x, i) { var tr = el('tr', x.eigen ? 'eigen' : ''); var td = function (t, cls) { var d = el('td', cls || ''); d.textContent = t; tr.appendChild(d); }; td((i + 1) + '. ' + x.naam); td(x.score ? komma(x.score) : '–', 'mono'); td(String(x.reviews || 0), 'mono'); if (metAfstand) td(x.eigen ? (EN ? 'you' : 'jij') : afst(x.afstand), 'mono'); td(x.site ? ja : nee, x.site ? 'ok' : 'rood'); if (opPl) td(x.op == null ? '–' : x.op ? ja : nee, 'mono'); if (knopKolom) td(x.link); body.appendChild(tr); });
        tb.appendChild(body); ts.appendChild(tb); k.appendChild(ts);
      }
    }
    if (naam === 'klantervaring' || naam === 'gastervaring') {
      var ig = r.social && r.social.instagram;
      if (ig) { var cont = el('div'); k.appendChild(cont); vulInstagram(r.profiel, r.social, cont); }
    }
    if (naam === 'profiel') {
      var rij2 = el('div', 'google-rij'); if (r.profiel.fotos && r.profiel.fotos[0]) { var im2 = el('img'); im2.src = r.profiel.fotos[0]; im2.alt = ''; im2.referrerPolicy = 'no-referrer'; rij2.appendChild(im2); } else rij2.appendChild(el('div'));
      var t = el('div'); t.appendChild(el('b', null, r.profiel.naam)); t.appendChild(el('div', 'dim', (r.profiel.score ? sterren(r.profiel.score) + ' ' + komma(r.profiel.score) + ' (' + r.profiel.aantal_reviews + ' ' + T.reviews + ')' : '') )); t.appendChild(el('div', 'dim', r.profiel.adres || '')); rij2.appendChild(t); k.appendChild(rij2);
      if ((r.profiel.fotos || []).length > 1) { var fs = el('div', 'fotos'); r.profiel.fotos.slice(1, 7).forEach(function (u) { var i = el('img'); i.src = u; i.alt = ''; i.loading = 'lazy'; i.referrerPolicy = 'no-referrer'; fs.appendChild(i); }); k.appendChild(fs); }
      var pl = o.platform; k.appendChild(el('div', 'callout ' + (!r.profiel.website ? 'geel' : pl ? 'rood' : 'groen'), !r.profiel.website ? T.profielLink.geen : pl ? fmt(T.profielLink.platform, pl) : T.profielLink.eigen));
      if (/^https:\/\/(maps\.app\.goo\.gl|maps\.google\.com|www\.google\.com\/maps)/.test(r.profiel.maps || '')) { var a2 = el('a', 'knop knop-lijn knop-klein', A('Bekijk je Google-profiel', 'Open your Google profile')); a2.href = r.profiel.maps; a2.target = '_blank'; a2.rel = 'noopener'; a2.style.marginTop = '.9rem'; k.appendChild(a2); }
    }
    var ctr = controlesVan(r, naam, true); if (ctr) k.appendChild(ctr);
    else { var feiten = (o.feiten || []).filter(function (f) { return f && ((r.tekst.onderdelen || {})[naam] || '').indexOf(f) === -1; }); if (feiten.length) { var fl = el('ul', 'feiten'); feiten.forEach(function (f) { fl.appendChild(el('li', null, f)); }); k.appendChild(fl); } }
    return k;
  }
  function schuif(form, naam, label, min, max, stap, waarde, uit, reken) {
    var w = el('div', 'schuif'); var l = el('label'); l.htmlFor = 'c-' + naam; l.appendChild(document.createTextNode(label + ' ')); var out = el('output', null, uit(waarde)); l.appendChild(out); w.appendChild(l);
    var inp = el('input'); inp.type = 'range'; inp.id = 'c-' + naam; inp.name = naam; inp.min = min; inp.max = max; inp.step = stap; inp.value = waarde; w.appendChild(inp);
    inp.addEventListener('input', function () { out.textContent = uit(+inp.value); reken(); });
    form.appendChild(w); return inp;
  }
  function kaartKosten(r) {
    var o = r.score.onderdelen.kosten, c = r.kosten;
    var k = el('section', 'r-kaart kosten'); k.appendChild(kopKaart('kosten', o));
    k.appendChild(el('p', 'uitleg', (r.tekst.onderdelen || {}).kosten || ''));
    var form = el('form'); form.addEventListener('submit', function (e) { e.preventDefault(); });
    var sch = c.schuiven, tar = {}; (c.tarieven || []).forEach(function (t) { tar[t.naam] = t; });
    var abo = c.systemen.abonnement ? tar[c.systemen.abonnement] : null, markt = c.systemen.marktplaats ? tar[c.systemen.marktplaats] : tar.Treatwell;
    var posten = el('div', 'posten'); var regels = {};
    function regel(id, label, aanname) { var d = el('div', 'post'); d.appendChild(el('b', null, label)); var b = el('span', 'bedrag', ''); d.appendChild(b); if (aanname) d.appendChild(el('small', null, aanname)); posten.appendChild(d); regels[id] = b; }
    c.posten.forEach(function (p) { regel(p.id, p.label + (p.id === 'commissie' && !c.systemen.marktplaats ? ' (' + fmt(T.kosten.zou, 'Treatwell') + ')' : ''), p.aanname); });
    var tot = el('div', 'post totaal'); tot.appendChild(el('b', null, T.kosten.perJaar)); var tb = el('span', 'bedrag'); tot.appendChild(tb); var sub = el('small'); tot.appendChild(sub); posten.appendChild(tot);
    function reken() {
      var med = +form.medewerkers.value, nk = +form.nieuwe_klanten.value, best = +form.besteding.value, bk = +form.betaalkosten.value, afs = +form.afspraken.value;
      var a = abo ? abo.abonnement + (abo.perMedewerker || 0) * Math.max(0, med - 1) : 0;
      var m = c.systemen.marktplaats && markt ? markt.abonnement + (markt.perMedewerker || 0) * Math.max(0, med - 1) : 0;
      var co = markt ? nk * best * (markt.commissiePct || 0) : 0;
      var b = afs * bk;
      if (regels.abonnement) regels.abonnement.textContent = euro(a) + ' p/m'; if (regels.marktplaats) regels.marktplaats.textContent = euro(m) + ' p/m'; if (regels.commissie) regels.commissie.textContent = euro(co) + ' p/m'; if (regels.betaalkosten) regels.betaalkosten.textContent = euro(b) + ' p/m';
      var pm = a + m + (c.systemen.marktplaats ? co : 0) + b;
      tb.textContent = euro(pm * 12); tb.classList.toggle('ok', pm === 0); sub.textContent = T.kosten.perMaand + ': ' + euro(pm) + ' · ' + T.kosten.drieJaar + ': ' + euro(pm * 36);
    }
    schuif(form, 'medewerkers', T.kosten.schuiven.medewerkers, 1, 12, 1, sch.medewerkers, String, reken);
    schuif(form, 'nieuwe_klanten', T.kosten.schuiven.nieuwe_klanten, 0, 100, 1, sch.nieuwe_klanten, String, reken);
    schuif(form, 'besteding', T.kosten.schuiven.besteding, 10, 200, 1, sch.besteding, euro, reken);
    schuif(form, 'afspraken', T.kosten.schuiven.afspraken, 20, 800, 10, sch.afspraken, String, reken);
    schuif(form, 'betaalkosten', T.kosten.schuiven.betaalkosten, 0, 3, .05, sch.betaalkosten, function (v) { return '€' + (+v).toFixed(2).replace('.', EN ? '.' : ','); }, reken);
    k.appendChild(form); k.appendChild(posten); reken();
    var ctr = controlesVan(r, 'kosten', true); if (ctr) k.appendChild(ctr);
    return k;
  }
  function kaartCommissie(r) {
    var o = r.score.onderdelen.commissie, c = r.commissie;
    var k = el('section', 'r-kaart commissie'); k.appendChild(kopKaart('commissie', o));
    k.appendChild(el('p', 'uitleg', (r.tekst.onderdelen || {}).commissie || ''));
    var form = el('form'); form.addEventListener('submit', function (e) { e.preventDefault(); });
    var bon = el('div', 'bon'); bon.innerHTML = '<div class="bon-kop"><b></b><small></small></div><div class="bon-regel" style="opacity:1;animation:none"><span></span><span class="rood mono" data-c-maand></span></div><div class="bon-regel totaal" style="opacity:1;animation:none"><span></span><span class="groot rood" data-c-jaar></span></div><div class="bon-voet"></div>';
    bon.querySelector('.bon-kop b').textContent = T.commissie.kop; bon.querySelector('.bon-kop small').textContent = r.profiel.naam;
    bon.querySelectorAll('.bon-regel > span:first-child')[0].textContent = T.commissie.perMaand; bon.querySelectorAll('.bon-regel > span:first-child')[1].textContent = T.commissie.perJaar;
    bon.querySelector('.bon-voet').textContent = (c.aanname || '') + (o.platformen && o.platformen.length ? ' · ' + o.platformen.join(', ') : '');
    function reken() { var n = +form.bestellingen.value, b = +form.bedrag.value; var m = c.met_bezorging ? n * b * c.tarief : n * (b * c.tarief + c.per_bestelling); bon.querySelector('[data-c-maand]').textContent = euro(m); bon.querySelector('[data-c-jaar]').textContent = euro(m * 12); }
    schuif(form, 'bestellingen', T.commissie.bestellingen, 20, 1500, 10, c.bestellingen, String, reken);
    schuif(form, 'bedrag', T.commissie.bedrag, 10, 80, 1, c.bedrag, euro, reken);
    k.appendChild(form); var rb = el('div', 'rapport-bon'); rb.appendChild(bon); k.appendChild(rb); reken();
    var ctr = controlesVan(r, 'commissie', true); if (ctr) k.appendChild(ctr);
    return k;
  }
  function kaartActies(r) {
    var k = el('section', 'r-kaart'); var kop = el('div', 'kop'); kop.appendChild(el('h2', null, T.acties)); k.appendChild(kop);
    var l = el('div', 'actie-lijst');
    (r.tekst.acties || []).forEach(function (a, i) { var d = el('div', 'actie'); d.appendChild(el('div', 'nr', '0' + (i + 1))); var t = el('div'); t.appendChild(el('b', null, a.titel)); t.appendChild(el('span', null, a.waarom)); d.appendChild(t); l.appendChild(d); });
    k.appendChild(l); return k;
  }
  function kaartMockup(r) {
    var k = el('section', 'r-kaart'); var kop = el('div', 'kop'); kop.appendChild(el('h2', null, T.mockup.kop)); k.appendChild(kop);
    var vlak = el('div', 'mockup-vlak');
    var m = el('div', 'mockup'); var sc = el('div', 'scherm');
    var hero = el('div', 'hero'); if (r.profiel.fotos && r.profiel.fotos[0]) hero.style.backgroundImage = 'url("' + r.profiel.fotos[0] + '")'; var lab = el('div', 'label'); lab.appendChild(el('small', null, T.mockup.label)); lab.appendChild(el('b', null, r.profiel.naam)); hero.appendChild(lab); sc.appendChild(hero);
    sc.appendChild(el('div', 'kopje', T.mockup.kopje));
    var di = el('div', 'diensten');
    var items = [];
    if (SALON && r.treatwell && (r.treatwell.prijzen || []).length) items = r.treatwell.prijzen.slice(0, 4).map(function (p) { return [p.naam, p.duur ? p.duur + ' min' : '', euro(p.prijs)]; });
    else if (SALON) items = [[A('Knippen', 'Haircut'), '30 min', '€ –'], [A('Knippen + baard', 'Cut + beard'), '45 min', '€ –'], [A('Kleuren', 'Colour'), '90 min', '€ –']];
    else items = [[A('Afhalen', 'Pickup'), A('klaar op jouw tijd', 'ready at your time'), ''], [A('Bezorgen', 'Delivery'), A('zonder commissie', 'no commission'), ''], [A('Reserveren', 'Reserve'), A('een tafel in twee tikken', 'a table in two taps'), '']];
    items.forEach(function (x) { var d = el('div', 'dienst'); var t = el('div'); t.appendChild(el('b', null, x[0])); if (x[1]) t.appendChild(el('small', null, x[1])); d.appendChild(t); if (x[2]) d.appendChild(el('span', 'p', x[2])); di.appendChild(d); });
    sc.appendChild(di); sc.appendChild(el('div', 'cta', T.mockup.cta)); m.appendChild(sc); vlak.appendChild(m);
    var u = el('div', 'mockup-uitleg'); u.appendChild(el('h3', null, r.profiel.naam + A(', met jouw naam erop', ', with your name on it'))); u.appendChild(el('p', null, T.mockup.tekst + (SALON && r.treatwell && (r.treatwell.prijzen || []).length ? ' (' + T.mockup.prijzenVan + ')' : '')));
    var acts = el('div', 'hero-acties'); var a = el('a', 'knop knop-messing', T.call); a.href = '#afspraak'; acts.appendChild(a); u.appendChild(acts); vlak.appendChild(u);
    k.appendChild(vlak); return k;
  }
  /* proefsite: gratis aanvragen, binnen 48 uur in de mail (lead met bron proefsite) */
  function kaartProefsite(r) {
    var k = el('section', 'r-kaart proefsite'); k.id = 'proefsite'; var kop = el('div', 'kop'); var h2 = el('h2'); var ic = el('span', 'bullet-icoon'); ic.innerHTML = '<svg><use href="assets/iconen.svg#i-web"/></svg>'; h2.appendChild(ic); h2.appendChild(document.createTextNode(T.proefsite.kop)); kop.appendChild(h2); k.appendChild(kop);
    var vlak = el('div', 'proef-vlak');
    var links = el('div'); links.appendChild(el('p', 'uitleg', T.proefsite.tekst));
    var ul = el('ul', 'lijst-merk'); T.proefsite.punten.forEach(function (t) { var li = el('li'); var bi = el('span', 'bullet-icoon'); bi.innerHTML = '<svg><use href="assets/iconen.svg#i-vink"/></svg>'; li.appendChild(bi); li.appendChild(document.createTextNode(t)); ul.appendChild(li); }); links.appendChild(ul); vlak.appendChild(links);
    var form = el('form', 'proef-form'); form.noValidate = true;
    [['naam', T.proefsite.naam, 'text', 'name'], ['telefoon', T.proefsite.tel, 'tel', 'tel'], ['email', T.proefsite.mail, 'email', 'email']].forEach(function (x) { var l = el('label', null, x[1]); var i = el('input'); i.name = x[0]; i.type = x[2]; i.autocomplete = x[3]; i.required = true; if (leadData[x[0]]) i.value = leadData[x[0]]; l.appendChild(i); form.appendChild(l); });
    var fo = el('div', 'fout'); fo.hidden = true; form.appendChild(fo);
    var knop = el('button', 'knop knop-messing', T.proefsite.knop); knop.type = 'submit'; form.appendChild(knop);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var data = { naam: form.naam.value.trim(), telefoon: form.telefoon.value.trim(), email: form.email.value.trim(), rapport_id: r.id, zaak: r.profiel.naam, plaats: r.profiel.plaats, bron: 'proefsite' };
      if (data.naam.length < 2 || data.telefoon.replace(/\D/g, '').length < 8 || !/^\S+@\S+\.\S+$/.test(data.email)) { fo.textContent = T.proefsite.fout; fo.hidden = false; return; }
      fo.hidden = true; knop.disabled = true; knop.textContent = T.proefsite.bezig;
      post('/api/lead', data).then(function (j) {
        if (j && j.ok) { leadData = { naam: data.naam, telefoon: data.telefoon, email: data.email }; var kl = el('div', 'klaar'); kl.appendChild(el('b', null, T.proefsite.klaar)); form.replaceWith(kl); poortOpen(); }
        else { knop.disabled = false; knop.textContent = T.proefsite.knop; fo.textContent = (j && j.error) || T.fout.server; fo.hidden = false; }
      }).catch(function () { knop.disabled = false; knop.textContent = T.proefsite.knop; fo.textContent = T.fout.server; fo.hidden = false; });
    });
    vlak.appendChild(form); k.appendChild(vlak); return k;
  }
  /* de schets (niet meer in het rapport; endpoint blijft bestaan) */
  function kaartSchets(r) {
    var k = el('section', 'r-kaart schets'); var kop = el('div', 'kop'); var h2 = el('h2'); var ic = el('span', 'bullet-icoon'); ic.innerHTML = '<svg><use href="assets/iconen.svg#i-web"/></svg>'; h2.appendChild(ic); h2.appendChild(document.createTextNode(T.schets.kop)); kop.appendChild(h2); k.appendChild(kop);
    k.appendChild(el('p', 'uitleg', T.schets.tekst));
    var bouw = el('div', 'schets-bouw'); var ol = el('ol');
    T.schets.stappen.forEach(function (t) { var li = el('li'); li.appendChild(el('i')); li.appendChild(el('span', null, t)); ol.appendChild(li); });
    bouw.appendChild(ol); var balk = el('div', 'balk'); balk.appendChild(el('i')); bouw.appendChild(balk); k.appendChild(bouw);
    var kaders = el('div', 'schets-kaders'); kaders.hidden = true; k.appendChild(kaders);
    var acts = el('div', 'hero-acties'); var a = el('a', 'knop knop-messing', T.call); a.href = '#afspraak'; acts.appendChild(a); k.appendChild(acts);
    var src = '/api/scan/schets?id=' + encodeURIComponent(r.id) + (EN ? '&taal=en' : '');
    var gestart = false;
    function kader(soort) { var w = el('div', 'kader k-' + soort); /* k-: botst niet met .telefoon uit style.css */ w.appendChild(el('div', 'label', soort === 'laptop' ? T.schets.desktop : T.schets.telefoon)); var sc = el('div', 'scherm'); var f = el('iframe'); f.src = src; f.title = T.schets.kop; f.loading = 'lazy'; f.setAttribute('sandbox', ''); f.setAttribute('referrerpolicy', 'no-referrer'); sc.appendChild(f); w.appendChild(sc); return w; }
    function start() {
      if (gestart) return; gestart = true;
      var items = ol.querySelectorAll('li'); var duur = kalm ? 1200 : 20000; var stap = duur / items.length;
      balk.firstChild.style.transitionDuration = duur + 'ms'; requestAnimationFrame(function () { balk.firstChild.style.width = '100%'; });
      items.forEach(function (li, i) { setTimeout(function () { li.classList.add('bezig'); }, i * stap); setTimeout(function () { li.classList.remove('bezig'); li.classList.add('klaar'); }, (i + 1) * stap - 200); });
      fetch(src, { method: 'HEAD' }).then(function (x) { if (!x.ok) throw new Error('geen schets'); }).catch(function () { kaders.hidden = false; kaders.appendChild(el('p', 'uitleg', T.schets.fout)); gestart = 'fout'; });
      setTimeout(function () { if (gestart === 'fout') { bouw.hidden = true; return; } bouw.classList.add('klaar'); kaders.hidden = false; kaders.appendChild(kader('laptop')); kaders.appendChild(kader('telefoon')); setTimeout(function () { bouw.hidden = true; }, 600); }, duur + 300);
    }
    if ('IntersectionObserver' in window) { var io = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); start(); } }, { rootMargin: '0px 0px -20% 0px' }); io.observe(k); }
    else setTimeout(start, 1500);
    return k;
  }
  function kaartCta(r, url) {
    var k = el('section', 'rapport-cta'); k.appendChild(el('h2', null, T.ctaKop)); k.appendChild(el('p', null, T.ctaTekst));
    var a = el('div', 'hero-acties');
    var call = el('a', 'knop knop-messing', T.call); call.href = '#afspraak'; a.appendChild(call);
    var wa = el('a', 'knop knop-lijn', T.app); wa.href = 'https://wa.me/31636503509?text=' + encodeURIComponent((SALON ? 'Hoi Bookplate, ' : 'Hoi Tafel, ') + 'ik heb de scan gedaan voor ' + r.profiel.naam + ' (' + r.score.totaal + '/100): ' + url); wa.rel = 'noopener'; a.appendChild(wa);
    var mail = el('a', 'knop knop-lijn', T.mail); mail.href = 'mailto:' + (SALON ? 'info@bookplate.nl' : 'info@mettafel.nl') + '?subject=' + encodeURIComponent((EN ? 'Scan report ' : 'Scanrapport ') + r.profiel.naam) + '&body=' + encodeURIComponent(url); a.appendChild(mail);
    k.appendChild(a); return k;
  }
  function kopieer(tekst, knop) {
    var klaar = function () { var oud = knop.textContent; knop.textContent = T.gekopieerd + ' ✓'; setTimeout(function () { knop.textContent = oud; }, 1800); };
    if (navigator.share) { navigator.share({ title: document.title, url: tekst }).then(klaar).catch(function () {}); return; }
    if (navigator.clipboard) navigator.clipboard.writeText(tekst).then(klaar);
  }

  /* ---------- belafspraak, à la Calendly ---------- */
  function kaartAfspraak(r) {
    var k = el('section', 'r-kaart'); k.id = 'afspraak'; var kop = el('div', 'kop'); var h2 = el('h2'); var ic = el('span', 'bullet-icoon'); ic.innerHTML = '<svg><use href="assets/iconen.svg#i-telefoon"/></svg>'; h2.appendChild(ic); h2.appendChild(document.createTextNode(T.afspraak.kop)); kop.appendChild(h2); k.appendChild(kop);
    k.appendChild(el('p', 'uitleg', T.afspraak.intro));
    var open = el('button', 'knop knop-messing', T.call); open.type = 'button'; k.appendChild(open);
    var w = el('div', 'afspraak'); w.hidden = true; k.appendChild(w);
    open.addEventListener('click', function () { w.hidden = false; open.hidden = true; laad(); w.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); });
    var dagen = el('div', 'dagen', T.afspraak.laden); w.appendChild(dagen);
    var tijden = el('div', 'tijden'); w.appendChild(tijden);
    var gekozen = el('div', 'gekozen'); gekozen.hidden = true; w.appendChild(gekozen);
    var form = el('form'); form.hidden = true;
    [['naam', T.afspraak.naam, 'text', 'name'], ['telefoon', T.afspraak.tel, 'tel', 'tel'], ['email', T.afspraak.mail, 'email', 'email']].forEach(function (x) { var l = el('label', null, x[1]); var i = el('input'); i.name = x[0]; i.type = x[2]; i.autocomplete = x[3]; i.required = true; if (leadData[x[0]]) i.value = leadData[x[0]]; l.appendChild(i); form.appendChild(l); });
    var fo = el('div', 'fout'); fo.hidden = true; form.appendChild(fo);
    var knop = el('button', 'knop knop-messing', T.afspraak.knop); knop.type = 'submit'; form.appendChild(knop); w.appendChild(form);
    var keuze = { datum: null, tijd: null };
    var maanden = EN ? ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] : ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];
    var dagnamen = EN ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] : ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'];
    function datumTekst(d) { var x = new Date(d + 'T12:00:00'); return dagnamen[x.getDay()] + ' ' + x.getDate() + ' ' + maanden[x.getMonth()]; }
    function laad() {
      fetch('/api/afspraak').then(function (r) { return r.json(); }).then(function (j) {
        dagen.innerHTML = '';
        (j.dagen || []).forEach(function (d, i) {
          var b = el('button', 'dag'); b.type = 'button'; var x = new Date(d.datum + 'T12:00:00'); b.appendChild(el('small', null, dagnamen[x.getDay()])); b.appendChild(el('b', null, String(x.getDate()))); b.appendChild(el('small', null, maanden[x.getMonth()]));
          if (!d.tijden.length) b.disabled = true;
          b.addEventListener('click', function () { dagen.querySelectorAll('.dag').forEach(function (y) { y.classList.remove('aan'); }); b.classList.add('aan'); keuze.datum = d.datum; keuze.tijd = null; gekozen.hidden = true; form.hidden = true; toonTijden(d); });
          dagen.appendChild(b);
          if (i === 0 && d.tijden.length) { b.classList.add('aan'); keuze.datum = d.datum; toonTijden(d); }
          else if (i === 1 && !keuze.datum && d.tijden.length) { b.classList.add('aan'); keuze.datum = d.datum; toonTijden(d); }
        });
      }).catch(function () { dagen.textContent = T.afspraak.fout; });
    }
    function toonTijden(d) {
      tijden.innerHTML = '';
      if (!d.tijden.length) { tijden.appendChild(el('p', 'uitleg', T.afspraak.geenTijd)); return; }
      d.tijden.forEach(function (t) { var b = el('button', 'tijd', t); b.type = 'button'; b.addEventListener('click', function () { tijden.querySelectorAll('.tijd').forEach(function (y) { y.classList.remove('aan'); }); b.classList.add('aan'); keuze.tijd = t; gekozen.textContent = datumTekst(d.datum) + ' · ' + t + ' – ' + ((+t.slice(0, 2) * 60 + +t.slice(3) + 20) / 60 | 0).toString().padStart(2, '0') + ':' + String((+t.slice(3) + 20) % 60).padStart(2, '0'); gekozen.hidden = false; form.hidden = false; form.querySelector('input').focus({ preventScroll: true }); }); tijden.appendChild(b); });
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var data = { datum: keuze.datum, tijd: keuze.tijd, naam: form.naam.value.trim(), telefoon: form.telefoon.value.trim(), email: form.email.value.trim(), rapport_id: huidig ? huidig.id : '', zaak: huidig ? huidig.profiel.naam : '' };
      if (!data.datum || !data.tijd || data.naam.length < 2 || data.telefoon.replace(/\D/g, '').length < 8 || !/^\S+@\S+\.\S+$/.test(data.email)) { fo.textContent = T.poortFout; fo.hidden = false; return; }
      fo.hidden = true; knop.disabled = true; knop.textContent = T.afspraak.bezig;
      post('/api/afspraak', data).then(function (j) {
        knop.disabled = false; knop.textContent = T.afspraak.knop;
        if (j && j.ok) {
          leadData = { naam: data.naam, telefoon: data.telefoon, email: data.email };
          var kl = el('div', 'klaar'); kl.appendChild(el('b', null, fmt(T.afspraak.klaar, datumTekst(j.datum), j.tijd)));
          var a = el('a', null, T.afspraak.agenda); a.href = 'data:text/calendar;charset=utf-8,' + encodeURIComponent(j.ics); a.download = 'belafspraak.ics'; kl.appendChild(a);
          w.innerHTML = ''; w.appendChild(kl);
          try { localStorage.setItem('scan-lead', '1'); } catch (e2) {}
          poortOpen();
        } else if (j && j._status === 409) { fo.textContent = T.afspraak.bezet; fo.hidden = false; laad(); }
        else { fo.textContent = (j && j.error) || T.afspraak.fout; fo.hidden = false; }
      }).catch(function () { knop.disabled = false; knop.textContent = T.afspraak.knop; fo.textContent = T.afspraak.fout; fo.hidden = false; });
    });
    if (location.hash === '#afspraak') { w.hidden = false; open.hidden = true; laad(); }
    return k;
  }

  /* ---------- de poort: na 6 seconden "ik ben geen robot", dan naam, 06 en mail ---------- */
  var poortTimer = null;
  function ontgrendeld(id) { try { return localStorage.getItem('scan-open-' + id) === '1' || localStorage.getItem('scan-lead') === '1' || localStorage.getItem('tafel-lead') === '1'; } catch (e) { return false; } }
  function poortPlan(r) {
    clearTimeout(poortTimer);
    if (ontgrendeld(r.id) || OPEN_PARAM) return;
    var pt = $('[data-poort-tekst]'); if (pt && r.controles_beter != null) pt.textContent = fmt(T.poortTekst, r.controles_beter);
    poortTimer = setTimeout(function () { rapport.classList.add('vervaagd'); poort.classList.add('aan'); poort.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden'; }, 6000);
  }
  function poortOpen() {
    clearTimeout(poortTimer);
    rapport.classList.remove('vervaagd'); poort.classList.remove('aan'); poort.setAttribute('aria-hidden', 'true'); document.body.style.overflow = '';
    try { if (huidig) localStorage.setItem('scan-open-' + huidig.id, '1'); localStorage.setItem('scan-lead', '1'); } catch (e) {}
  }
  var captcha = $('[data-captcha]'), poortForm = $('[data-poort-form]');
  if (captcha) captcha.addEventListener('click', function () {
    if (captcha.classList.contains('klaar') || captcha.classList.contains('bezig')) return;
    captcha.classList.add('bezig');
    setTimeout(function () {
      captcha.classList.remove('bezig'); captcha.classList.add('klaar'); poortForm.classList.add('aan');
      $('[data-poort-kop]').textContent = T.poortKop2; $('[data-poort-tekst]').textContent = T.poortTekst2;
      var eerste = poortForm.querySelector('input'); if (eerste) eerste.focus();
    }, 900);
  });
  /* stap 2: naam, 06 en mail. Is er een sms- of mailprovider, dan volgt stap 3:
     de code. De lead is al vastgelegd zodra de gegevens kloppen. */
  function poortCodeStap(data, kanaal) {
    var kaart = poortForm.parentNode;
    poortForm.classList.remove('aan'); poortForm.hidden = true;
    $('[data-poort-kop]').textContent = T.poortCode.kop; $('[data-poort-tekst]').textContent = fmt(T.poortCode.tekst, T.poortCode[kanaal], kanaal === 'sms' ? data.telefoon : data.email);
    var cf = el('form', 'poort-form aan'); cf.noValidate = true;
    var l = el('label', null, T.poortCode.label); var inp = el('input'); inp.name = 'code'; inp.inputMode = 'numeric'; inp.autocomplete = 'one-time-code'; inp.maxLength = 6; inp.pattern = '[0-9]{6}'; inp.placeholder = '123456'; inp.className = 'code'; l.appendChild(inp); cf.appendChild(l);
    var fo = el('div', 'fout'); fo.hidden = true; cf.appendChild(fo);
    var kn = el('button', 'knop knop-messing', T.poortCode.knop); kn.type = 'submit'; cf.appendChild(kn);
    var op = el('button', 'opnieuw', T.poortCode.opnieuw); op.type = 'button'; cf.appendChild(op);
    poortForm.insertAdjacentElement('afterend', cf); inp.focus();
    op.addEventListener('click', function () { op.disabled = true; post('/api/scan/code', { actie: 'stuur', rapport_id: data.rapport_id, telefoon: data.telefoon, email: data.email }).then(function () { setTimeout(function () { op.disabled = false; }, 20000); }); });
    cf.addEventListener('submit', function (e) {
      e.preventDefault(); fo.hidden = true; kn.disabled = true;
      post('/api/scan/code', { actie: 'check', rapport_id: data.rapport_id, telefoon: data.telefoon, code: inp.value.trim() }).then(function (j) {
        kn.disabled = false;
        if (j && j.ok) { poortOpen(); } else { fo.textContent = (j && j.error) || T.poortCode.fout; fo.hidden = false; inp.select(); }
      }).catch(function () { kn.disabled = false; fo.textContent = T.fout.server; fo.hidden = false; });
    });
  }
  if (poortForm) poortForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var f = $('[data-poort-fout]'), knop = poortForm.querySelector('button[type="submit"]');
    var data = { naam: poortForm.naam.value.trim(), telefoon: poortForm.telefoon.value.trim(), email: poortForm.email.value.trim(), rapport_id: huidig ? huidig.id : '', zaak: huidig ? huidig.profiel.naam : '', plaats: huidig ? huidig.profiel.plaats : '' };
    if (data.naam.length < 2 || data.telefoon.replace(/\D/g, '').length < 8 || !/^\S+@\S+\.\S+$/.test(data.email)) { f.textContent = T.poortFout; f.hidden = false; return; }
    f.hidden = true; knop.disabled = true; var oud = knop.textContent; knop.textContent = T.poortBezig + '…';
    post('/api/lead', data).then(function (j) {
      knop.disabled = false; knop.textContent = oud;
      if (!(j && j.ok)) { f.textContent = (j && j.error) || T.fout.server; f.hidden = false; return; }
      leadData = { naam: data.naam, telefoon: data.telefoon, email: data.email }; document.querySelectorAll('#afspraak input').forEach(function (i) { if (leadData[i.name]) i.value = leadData[i.name]; });
      return post('/api/scan/code', { actie: 'stuur', rapport_id: data.rapport_id, telefoon: data.telefoon, email: data.email }).then(function (c) {
        if (c && c.kanaal && c.ok !== false) poortCodeStap(data, c.kanaal); else poortOpen();
      }).catch(poortOpen);
    }).catch(function () { knop.disabled = false; knop.textContent = oud; f.textContent = T.fout.server; f.hidden = false; });
  });

  /* ---------- start: formulier, suggesties, url ---------- */
  var startForm = $('[data-scan-start]');
  if (startForm) startForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var q = startForm.q.value.trim(); var pid = startForm.querySelector('input[name="place"]');
    if (q.length < 2) return;
    scan(q, pid ? pid.value : '');
  });
  var mId = location.pathname.match(/\/scan\/r\/([A-Za-z0-9_.-]+)$/);
  var params = new URLSearchParams(location.search);
  var rId = (mId && mId[1]) || params.get('r');
  if (rId) {
    toon(theater); logStart(); $('[data-th-kop]').textContent = T.laden; klokStart(6); scene('opening');
    fetch('/api/scan/rapport?id=' + encodeURIComponent(rId)).then(function (r) { return r.json().then(function (j) { j._status = r.status; return j; }); }).then(function (j) {
      klokStop();
      if (j.rapport) { toonRapport(j.rapport, true); return; }
      if (j.place_id) { scan('', j.place_id); return; }
      meldFout(T.fout.nietGevonden);
    }).catch(function () { klokStop(); meldFout(T.fout.server); });
  } else if (params.get('q')) {
    var q0 = params.get('q');
    if (startForm) startForm.q.value = q0;
    scan(q0, params.get('place') || '');
  }
})();
