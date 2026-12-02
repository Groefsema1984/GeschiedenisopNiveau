// ===== Voorpagina en inlogpagina =====
// taal-op-niveau.nl opent met een gewone voorpagina: wat is het, voor wie, hoe ziet het eruit.
// Rechtsboven staat de knop Inloggen. Die opent de inlogpagina (#inloggen) met alle manieren om in te loggen.
// Leerlingen die al ingelogd zijn gaan meteen naar hun dashboard.
const VP = {
  app: 'Taal op Niveau', ander: 'Rekenen op Niveau', anderUrl: 'https://rekenenopniveau.nl/',
  anderTekst: 'Getallen, verhoudingen, meten en verbanden. Dezelfde aanpak: op het eigen niveau, met uitleg bij elke fout.',
  basis: 'https://taalenrekenenopniveau.nl/',
  kop: 'Taal oefenen op precies het goede niveau',
  intro: 'Taal op Niveau is een online oefenprogramma voor leerlingen van groep 3 tot en met vwo 6. Een korte instaptoets zoekt uit wat je al kunt. Daarna oefen je lezen, woordenschat, spelling en grammatica precies op jouw niveau, met uitleg bij elke fout.',
  usp: ['Op jouw niveau', 'Uitleg bij elke fout', 'Van 1F tot 4F'],
  domeinen: 'Lezen · Woordenschat · Spelling · Grammatica en schrijven',
  niveaus: 'Twaalf niveaus, van de eerste letters en woordjes in groep 3 tot het eindniveau van het vwo (4F).',
  kenmerken: [
    ['🎯', 'Op het eigen niveau', 'Een korte instaptoets bepaalt waar je begint. Gaat het goed, dan worden de opgaven moeilijker. Gaat het mis, dan makkelijker. Zo oefen je niet te makkelijk en niet te moeilijk.'],
    ['💡', 'Uitleg bij elke fout', 'Bij een fout krijg je uitleg met de regel erbij, bijvoorbeeld bij werkwoordspelling. Daarna komt meteen een vergelijkbare opgave.'],
    ['📖', 'Lezen en voorlezen', 'Leesteksten en luisteropdrachten die passen bij je niveau, van korte verhaaltjes tot betogen. Opgaven en teksten kunnen worden voorgelezen.'],
    ['🎓', 'Toetsen en oefentoetsen', 'Een niveau is pas gehaald na een toets. Er zijn oefentoetsen voor de doorstroomtoets in groep 8 en voor 2F, 3F en 4F.']
  ],
  schermen: [
    ['lezen', 'Begrijpend lezen', 'Teksten op jouw niveau met vragen erbij, al vanaf de instaptoets. Elke tekst kan worden voorgelezen.'],
    ['dashboard', 'Je eigen dashboard', 'Per onderdeel zie je hoe ver je bent en wat nog aandacht nodig heeft.'],
    ['uitleg', 'Uitleg bij een fout', 'Je ziet waarom het fout was en welke regel erbij hoort. De fout komt later terug in de foutenbank.'],
    ['oefentoets', 'Oefentoetsen', 'Oefenen voor de doorstroomtoets in groep 8 en voor 2F, 3F en 4F.'],
    ['ouders', 'Meekijken als ouder', 'Hoeveel er is geoefend, wat goed gaat en wat nog moeite kost, met een tip voor thuis.'],
    ['niveaus', 'Twaalf niveaus', 'Van de eerste letters in groep 3 tot het eindniveau van het vwo. Iedereen gaat in zijn eigen tempo omhoog.']
  ],
  scholenKop: 'Taal op Niveau in de klas',
  startKop: 'Al een account?',
  scholen: 'Scholen kunnen Taal op Niveau in de klas gebruiken. De leerkracht ziet in een dashboard hoe de groep ervoor staat en welke onderdelen extra aandacht nodig hebben. Een proefperiode is gratis. Neem contact op voor de mogelijkheden.'
};

const vpSchool = () => typeof SCHOOL !== 'undefined' && !!SCHOOL;
const vpNaarInloggen = () => { try { if (location.hash !== '#inloggen') history.pushState(null, '', '#inloggen') } catch (e) {} go('inloggen') };
const vpNaarVoorpagina = () => { try { if (location.hash) history.replaceState(null, '', location.pathname + location.search) } catch (e) {} go('welkom') };
// terugknop van de browser: van de inlogpagina terug naar de voorpagina (en weer vooruit)
window.addEventListener('popstate', () => {
  if (S && S.naam) return;
  if (location.hash === '#inloggen' && scherm !== 'inloggen') go('inloggen');
  else if (location.hash !== '#inloggen' && scherm === 'inloggen') go('welkom');
});

SCHERMEN.welkom = function () {
  if (vpSchool() && !(S && S.naam)) return SCHERMEN.pilotWelkom();
  const ladder = NIVEAUS.map(x => `<li><b>${x.n}</b><span>${esc(x.ref)}</span></li>`).join('');
  return `<section class="foto held vpheld" style="${foto('start', 1800)}"><div class="in"><div>
    <span class="eyebrow">${esc(VP.app)} · groep 3 tot en met vwo</span>
    <h1>${esc(VP.kop)}</h1>
    <p>${esc(VP.intro)}</p>
    <div class="heldknoppen"><button class="knop groot" onclick="vpNaarInloggen()">Inloggen</button>${typeof DEMOFILM !== 'undefined' && DEMOFILM ? demoFilmKnop() : typeof demoStart === 'function' ? '<button class="knop groot filmknop" type="button" onclick="demoStart()">Probeer de demo</button>' : ''}</div>
    <ul class="usp">${VP.usp.map(u => `<li>${esc(u)}</li>`).join('')}</ul></div></div></section>
   <main class="vp">
   <section class="vpblok"><div class="vpin">
    <span class="eyebrow vpey">Wat is ${esc(VP.app)}?</span>
    <h2>Eén leerlijn zonder klasgrenzen</h2>
    <p class="vplead">Niet het niveau van de klas telt, maar dat van de leerling. Wie verder is, gaat door. Wie iets nog lastig vindt, krijgt extra oefening en uitleg. Het werkt in de browser op Chromebook, iPad, laptop en telefoon.</p>
    <div class="vpkenmerken">${VP.kenmerken.map(([i, t, x]) => `<div class="kaart vpkenmerk"><span class="vpicoon" aria-hidden="true">${i}</span><h3>${esc(t)}</h3><p>${esc(x)}</p></div>`).join('')}</div>
   </div></section>
   <section class="vpblok vpgrijs"><div class="vpin">
    <span class="eyebrow vpey">Voor wie?</span>
    <h2>Van groep 3 tot en met vwo 6</h2>
    <p class="vplead">${esc(VP.niveaus)} Iedere leerling begint op het niveau dat bij hem of haar past. Onderdelen: ${esc(VP.domeinen)}.</p>
    <ol class="vpladder" aria-label="De twaalf niveaus">${ladder}</ol>
   </div></section>
   <section class="vpblok" id="zo-ziet-het-eruit"><div class="vpin">
    <span class="eyebrow vpey">Zo ziet het eruit</span>
    <h2>Een kijkje in de app</h2>
    <div class="vpschermen">${VP.schermen.map(([f, t, x]) => `<figure class="kaart"><img src="voorpagina/${f}.jpg" alt="${esc(t)}" loading="lazy" width="960" height="640"><figcaption><b>${esc(t)}</b>${esc(x)}</figcaption></figure>`).join('')}</div>
    ${typeof DEMOFILM !== 'undefined' && DEMOFILM ? `<div class="kaart vpfilm"><div><h3>Liever een filmpje?</h3><p class="zacht">${esc(VP.film||'')}</p></div><button class="knop" onclick="demoFilm()" type="button">▶ Speel het filmpje af</button></div>` : ''}
   </div></section>
   <section class="vpblok vpgrijs"><div class="vpin"><div class="vptwee">
    <div class="kaart vpdoel"><span class="eyebrow vpey">Voor ouders</span><h3>Thuis oefenen</h3>
     <p>Met een ouderaccount oefent uw kind thuis op het eigen niveau. U ziet wat goed gaat en wat nog aandacht nodig heeft. Uw kind heeft geen e-mailadres of wachtwoord nodig: u koppelt het apparaat met een code.</p>
     <div class="vprij"><a class="knop" href="${VP.basis}account.html?aanmelden=1">Aanmelden</a><a class="knop zacht" href="${VP.basis}prijzen.html">Prijzen</a><a class="vplink" href="${VP.basis}">Meer voor ouders →</a></div></div>
    <div class="kaart vpdoel"><span class="eyebrow vpey">Voor scholen</span><h3>${esc(VP.scholenKop)}</h3>
     <p>${esc(VP.scholen)}</p>
     <div class="vprij"><button class="knop zacht" onclick="go('contact')">Neem contact op</button></div></div>
   </div></div></section>
   <section class="vpblok"><div class="vpin">
    <div class="kaart vpprivacy"><h3>Veilig en zonder reclame</h3><ul>
     <li>Geen reclame, geen tracking-cookies en geen verkoop van gegevens.</li>
     <li>Van een leerling bewaren we zo weinig mogelijk: geen foto's, geen adres, geen geboortedatum.</li>
     ${VP.privacy ? `<li>${esc(VP.privacy)}</li>` : ''}</ul></div>
    <div class="kaart vpstart"><div><h3>${esc(VP.startKop)}</h3><p class="zacht">Log in en ga verder waar je gebleven was.</p></div><button class="knop" onclick="vpNaarInloggen()">Inloggen</button></div>
    <div class="kaart zusje vpzus"><div style="flex:1;min-width:220px"><span class="eyebrow vpey">Ook op niveau oefenen</span><h3 style="margin:6px 0 4px">${esc(VP.ander)}</h3><p class="zacht" style="margin:0">${esc(VP.anderTekst)}</p></div><a class="knop zacht" href="${VP.anderUrl}" rel="noopener">Naar ${esc(VP.ander)} →</a></div>
    ${installLink()}
   </div></section></main>${VOET()}`;
};

// Inlogpagina: alle manieren om binnen te komen op één plek.
SCHERMEN.inloggen = function () {
  if (vpSchool() && !(S && S.naam)) return SCHERMEN.pilotWelkom();
  const tegel = (ey, t, x, knop, actie) => `<div class="kaart vptegel"><span class="eyebrow vpey">${ey}</span><h3>${t}</h3><p class="zacht">${x}</p><button class="knop vol" onclick="${actie}">${knop}</button></div>`;
  const tegels = [
    typeof PILOTS !== 'undefined' ? tegel('School', 'Ik heb een kaartje van school', 'Log in met de code op je kaartje.', 'Inloggen met kaartje', "go('pilotWelkom')") : '',
    typeof GEZIN !== 'undefined' && GEZIN.url ? tegel('Thuis', 'Thuis met een ouderaccount', 'Je ouder maakt een koppelcode in het ouderportaal.', 'Koppel dit apparaat', "go('gezinKoppel')") : '',
    typeof demoStart === 'function' ? tegel('Demo', 'Eerst rondkijken', 'Probeer de app zonder account. Er wordt niets bewaard.', 'Bekijk de demo', 'demoStart()') : ''
  ].filter(Boolean);
  return `<div class="wrap vpinlog" style="max-width:1000px">
   <p class="vpterug"><a href="#" onclick="vpNaarVoorpagina();return false">← Terug naar de voorpagina</a></p>
   <h1>Inloggen</h1><p class="zacht vplead">Kies hoe je wilt inloggen.</p>
   ${tegels.length ? `<div class="vptegels">${tegels.join('')}</div>` : ''}
   <div class="welkom-grid" id="aanmelden" style="margin-top:22px">
   ${serverModus() ? `<div class="kaart"><span class="eyebrow" style="color:var(--knop)">Terugkomen</span><h3 style="margin:6px 0 0">Ik heb al een account</h3>
    <p class="zacht" style="margin:6px 0 0;font-size:15px">Nieuw apparaat, of de app opnieuw geopend? Vul je leerling-ID en herstelcode in. Je voortgang komt terug.</p>
    <label class="label" for="hId">Leerling-ID</label><input type="text" id="hId" autocapitalize="characters" placeholder="bijv. K1-K7QM">
    <label class="label" for="hCode">Herstelcode (6 cijfers)</label><input type="text" id="hCode" inputmode="numeric" maxlength="6" onkeydown="if(event.key==='Enter')herstelAccount()">
    <div class="voet"><button class="knop vol" onclick="herstelAccount()">Herstel mijn voortgang</button></div></div>` :
    `<div class="kaart"><h3 style="margin-top:0">Testmodus</h3><p class="zacht" style="margin:0">Er is nog geen server ingesteld. De voortgang staat alleen op dit apparaat.</p></div>`}
   <div class="kaart"><span class="eyebrow" style="color:var(--knop)">Eerste keer</span><h3 style="margin:6px 0 0">Ik ben nieuw</h3>
    <label class="label" for="wNaam">Je voor- en achternaam</label><input type="text" id="wNaam" autocomplete="name">
    <label class="label" for="wKlas">Je groep of klas</label>${klasSelect('wKlas')}
    ${serverModus() ? `<label class="label" for="wCode">Inschrijfcode</label><input type="text" id="wCode" autocomplete="off" autocapitalize="characters">
    <p class="zacht" style="margin:6px 0 0;font-size:14px">Een nieuw account maken kan alleen met een inschrijfcode. Die krijg je van je leerkracht. Thuis oefenen? Dan maakt je ouder een <a href="${VP.basis}">ouderaccount</a>.</p>` : ''}
    <div class="voet"><button class="knop zacht vol" id="wMaak" onclick="nieuwAccount()">Account maken</button></div></div></div>
   <p class="mid zacht" style="margin-top:22px">Ben je leerkracht? <a href="#" onclick="go('docentLogin');return false">Log hier in als docent</a>.</p>
   ${installLink()}</div>${VOET()}`;
};
