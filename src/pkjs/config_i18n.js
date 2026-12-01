// Translations for the Clay settings page.
//
// config.json stays the single source of the page's structure, in Dutch. This
// module walks a copy of it and swaps the display strings, so a layout change
// only ever has to be made in one place. Keys are the Dutch strings exactly as
// they appear there; anything without a key is left alone, which is what keeps
// language names, colour values and select values untouched.
//
// Only 'heading', 'submit' and 'text' use defaultValue as display text -- for
// every other item type it is the actual stored value and must never be
// translated. ('text' was missing here, which left its paragraphs in Dutch on
// every non-Dutch page; those items carry no messageKey, so nothing is stored.)
//
// The watch speaks five languages; so does this page. A map that is missing a
// string simply leaves the Dutch through, so a half-finished translation
// degrades rather than breaks.

var EN = {
  'Kaart met vakjes': 'Card with tiles',
  'Kaart bij schudden': 'Card on a shake',
  'Huidig nummer bovenaan (Android)': 'Current song on top (Android)',
  'Vakje 1': 'Tile 1',
  'Vakje 2': 'Tile 2',
  'Vakje 3': 'Tile 3',
  'Vakje 4': 'Tile 4',
  'Vakje 5': 'Tile 5',
  'Kies "Kaart met vakjes" bij "Schudden toont": dan verschijnt bij schudden een kaart. Vakje 1 tot 3 vormen de onderste rij. Speelt er muziek, dan staat het nummer erboven; anders vakje 4 en 5.':
    'Choose "Card with tiles" under "Shaking shows" and a shake raises a card. Tiles 1 to 3 form the bottom row. While music plays the song sits above them; otherwise tiles 4 and 5.',
  'Huidig nummer (Android)': 'Current song (Android)',
  'Complications zijn de waarden die je in de Pebble-app kiest onder Instellingen → Plugins → Complications, in die volgorde.':
    'Complications are the readings you pick in the Pebble app under Settings → Plugins → Complications, in that order.',
  'Contrast uren/minuten':
    'Hour / minute contrast',
  'Hoe sterk de uren en de minuten afsteken tegen de achtergrond.':
    'How strongly the hours and minutes stand out against the background.',
  'Sterk / zwakst':
    'Strong / faintest',
  'Sterk / sterk':
    'Strong / strong',
  'Sterk / zwak':
    'Strong / soft',
  'Zwak / sterk':
    'Soft / strong',
  'Accent / sterk':
    'Accent / strong',
  'Sterk / accent':
    'Strong / accent',
  'Accent / zwakst':
    'Accent / faintest',
  'Accent / zwak':
    'Accent / soft',
  'Achtergrond':
    'Background',
  'Een licht accent wordt op een witte achtergrond automatisch donkerder, zodat je keuze leesbaar blijft.':
    'A light accent is darkened automatically on a white background, so your choice stays readable.',
  'Donker (wit op zwart)':
    'Dark (white on black)',
  'Licht (zwart op wit)':
    'Light (black on white)',
  'Toon icoon en waarde bij schudden':
    'Show icon and value on a shake',
  'Als je hierboven "Niets" of "Alleen icoon" koos, laat schudden de verborgen details vijf seconden zien.':
    'If you chose "Nothing" or "Icon only" above, a shake shows the hidden details for five seconds.',
  'Uiterlijk': 'Appearance',
  'Accentkleur': 'Accent colour',
  'Indeling': 'Layout',
  'Verticaal (uren boven minuten)': 'Vertical (hours above minutes)',
  'Horizontaal (verticale bar)': 'Horizontal (vertical bar)',
  'Horizontaal (twee bars)': 'Horizontal (two bars)',
  '24-uurs klok': '24-hour clock',
  'Schudden toont':
    'Shaking shows',
  'Een korte beweging van de pols (of een tik ertegen) vervangt de widgetrij vijf seconden lang, of toont een kaart.':
    'A flick of the wrist (or a tap against it) replaces the widget row for five seconds, or raises a card.',
  'Seconden': 'Seconds',
  'Volledige datum': 'Full date',
  'Progressbar': 'Progress bar',
  'Toont': 'Shows',
  'Stappen': 'Steps',
  'Batterij': 'Battery',
  'Calorieën': 'Calories',
  'Afstand': 'Distance',
  'Aangepast 1 (JSON-url)': 'Custom 1 (JSON url)',
  'Aangepast 2 (JSON-url)': 'Custom 2 (JSON url)',
  'Daglicht': 'Daylight',
  'Dag verstreken': 'Day elapsed',
  'Week verstreken': 'Week elapsed',
  'Maand verstreken': 'Month elapsed',
  'Jaar verstreken': 'Year elapsed',
  'Tweede bar (alleen bij twee bars)': 'Second bar (two-bar layout only)',
  'Naast de bar': 'Beside the bar',
  'Niets': 'Nothing',
  'Alleen icoon': 'Icon only',
  'Icoon en waarde': 'Icon and value',
  'Icoon en waarde omwisselen': 'Swap icon and value',
  'Toon mijn normale tempo': 'Show my usual pace',
  'Zet een streepje op de bar waar je op dit tijdstip meestal staat. Alleen bij stappen, calorieën en afstand.':
    'Puts a mark on the bar where you usually stand at this time of day. Steps, calories and distance only.',
  'Tweede bar eigen kleur': 'Second bar has its own colour',
  'Kleur tweede bar': 'Second bar colour',
  'Doelen': 'Goals',
  'Waar de bar 100% bereikt. Vul <code>0</code> in om je eigen daggemiddelde als doel te gebruiken.':
    'Where the bar reaches 100%. Enter <code>0</code> to use your own daily average as the goal.',
  'Stappendoel': 'Step goal',
  'Caloriedoel': 'Calorie goal',
  'Eenheid afstand': 'Distance unit',
  'Automatisch (horloge-instelling)': 'Automatic (watch setting)',
  'Kilometers': 'Kilometres',
  'Mijlen': 'Miles',
  'Afstandsdoel (km)': 'Distance goal (km)',
  'Afstandsdoel (mijl)': 'Distance goal (miles)',
  'Widgets onderaan': 'Bottom widgets',
  'Kies per positie welke widget verschijnt (max. 3).':
    'Choose which widget appears in each position (3 at most).',
  'Links': 'Left',
  'Geen': 'None',
  'Datum': 'Date',
  'Weer': 'Weather',
  'Hartslag': 'Heart rate',
  'Zon op/onder': 'Sunrise / sunset',
  'Volgende wekker': 'Next alarm',
  'Midden': 'Middle',
  'Rechts': 'Right',
  'Toon batterijpercentage': 'Show battery percentage',
  'Taal': 'Language',
  'Taal datum': 'Date language',
  'Automatisch (horlogetaal)': 'Automatic (watch language)',
  'Aangepast (JSON-url)': 'Custom (JSON url)',
  'Voor de "Aangepast 1/2"-bars: een url die JSON teruggeeft in de vorm <code>{"items":[{"name":"...","value":42}]}</code> (value 0-100, item 0 → Aangepast 1, item 1 → Aangepast 2). De url zelf blijft op de telefoon en wordt nooit naar het horloge gestuurd — alleen de opgehaalde percentages.':
    'For the "Custom 1/2" bars: a url returning JSON shaped like <code>{"items":[{"name":"...","value":42}]}</code> (value 0-100, item 0 → Custom 1, item 1 → Custom 2). The url itself stays on the phone and is never sent to the watch — only the fetched percentages.',
  'Temperatuureenheid': 'Temperature unit',
  'Weericoon in accentkleur': 'Weather icon in accent colour',
  'Opslaan': 'Save'
  // 'Demi', 'URL', 'Celsius', 'Fahrenheit' and the language names are the same
  // in both, so they are deliberately absent.
};

var FR = {
  'Kaart met vakjes': 'Carte à cases',
  'Kaart bij schudden': 'Carte en secouant',
  'Huidig nummer bovenaan (Android)': 'Morceau en cours en haut (Android)',
  'Vakje 1': 'Case 1',
  'Vakje 2': 'Case 2',
  'Vakje 3': 'Case 3',
  'Vakje 4': 'Case 4',
  'Vakje 5': 'Case 5',
  'Kies "Kaart met vakjes" bij "Schudden toont": dan verschijnt bij schudden een kaart. Vakje 1 tot 3 vormen de onderste rij. Speelt er muziek, dan staat het nummer erboven; anders vakje 4 en 5.':
    'Choisissez « Carte à cases » sous « Secouer affiche » et secouer fait monter une carte. Les cases 1 à 3 forment la rangée du bas. Pendant la musique, le morceau est au-dessus ; sinon les cases 4 et 5.',
  'Huidig nummer (Android)': 'Morceau en cours (Android)',
  'Complications zijn de waarden die je in de Pebble-app kiest onder Instellingen → Plugins → Complications, in die volgorde.':
    "Les complications sont les valeurs choisies dans l'app Pebble sous Réglages → Plugins → Complications, dans cet ordre.",
  'Contrast uren/minuten':
    'Contraste heures / minutes',
  'Hoe sterk de uren en de minuten afsteken tegen de achtergrond.':
    'À quel point les heures et les minutes ressortent sur le fond.',
  'Sterk / zwakst':
    'Fort / le plus faible',
  'Sterk / sterk':
    'Fort / fort',
  'Sterk / zwak':
    'Fort / doux',
  'Zwak / sterk':
    'Doux / fort',
  'Accent / sterk':
    'Accent / fort',
  'Sterk / accent':
    'Fort / accent',
  'Accent / zwakst':
    'Accent / le plus faible',
  'Accent / zwak':
    'Accent / doux',
  'Achtergrond':
    'Arrière-plan',
  'Een licht accent wordt op een witte achtergrond automatisch donkerder, zodat je keuze leesbaar blijft.':
    'Une couleur d\'accent claire est assombrie automatiquement sur fond blanc, pour rester lisible.',
  'Donker (wit op zwart)':
    'Sombre (blanc sur noir)',
  'Licht (zwart op wit)':
    'Clair (noir sur blanc)',
  'Toon icoon en waarde bij schudden':
    'Afficher l\'icône et la valeur en secouant',
  'Als je hierboven "Niets" of "Alleen icoon" koos, laat schudden de verborgen details vijf seconden zien.':
    'Si vous avez choisi « Rien » ou « Icône seule » ci-dessus, secouer affiche les détails masqués pendant cinq secondes.',
  'Uiterlijk': 'Apparence',
  'Accentkleur': 'Couleur d\'accent',
  'Indeling': 'Disposition',
  'Verticaal (uren boven minuten)': 'Vertical (heures au-dessus des minutes)',
  'Horizontaal (verticale bar)': 'Horizontal (barre verticale)',
  'Horizontaal (twee bars)': 'Horizontal (deux barres)',
  '24-uurs klok': 'Horloge 24 heures',
  'Schudden toont':
    'Secouer affiche',
  'Een korte beweging van de pols (of een tik ertegen) vervangt de widgetrij vijf seconden lang, of toont een kaart.':
    'Un petit coup de poignet (ou une tape) remplace la rangée de widgets pendant cinq secondes, ou affiche une carte.',
  'Seconden': 'Secondes',
  'Volledige datum': 'Date complète',
  'Progressbar': 'Barre de progression',
  'Toont': 'Affiche',
  'Stappen': 'Pas',
  'Batterij': 'Batterie',
  'Calorieën': 'Calories',
  'Afstand': 'Distance',
  'Aangepast 1 (JSON-url)': 'Personnalisé 1 (url JSON)',
  'Aangepast 2 (JSON-url)': 'Personnalisé 2 (url JSON)',
  'Daglicht': 'Lumière du jour',
  'Dag verstreken': 'Jour écoulé',
  'Week verstreken': 'Semaine écoulée',
  'Maand verstreken': 'Mois écoulé',
  'Jaar verstreken': 'Année écoulée',
  'Tweede bar (alleen bij twee bars)': 'Deuxième barre (disposition à deux barres)',
  'Naast de bar': 'À côté de la barre',
  'Niets': 'Rien',
  'Alleen icoon': 'Icône seule',
  'Icoon en waarde': 'Icône et valeur',
  'Icoon en waarde omwisselen': 'Permuter l\'icône et la valeur',
  'Toon mijn normale tempo': 'Afficher mon rythme habituel',
  'Zet een streepje op de bar waar je op dit tijdstip meestal staat. Alleen bij stappen, calorieën en afstand.':
    'Place un repère sur la barre là où vous en êtes d\'habitude à cette heure. Pas, calories et distance uniquement.',
  'Tweede bar eigen kleur': 'Couleur propre pour la deuxième barre',
  'Kleur tweede bar': 'Couleur de la deuxième barre',
  'Doelen': 'Objectifs',
  'Waar de bar 100% bereikt. Vul <code>0</code> in om je eigen daggemiddelde als doel te gebruiken.':
    'Où la barre atteint 100 %. Saisissez <code>0</code> pour utiliser votre propre moyenne quotidienne comme objectif.',
  'Stappendoel': 'Objectif de pas',
  'Caloriedoel': 'Objectif de calories',
  'Eenheid afstand': 'Unité de distance',
  'Automatisch (horloge-instelling)': 'Automatique (réglage de la montre)',
  'Kilometers': 'Kilomètres',
  'Mijlen': 'Miles',
  'Afstandsdoel (km)': 'Objectif de distance (km)',
  'Afstandsdoel (mijl)': 'Objectif de distance (miles)',
  'Widgets onderaan': 'Widgets en bas',
  'Kies per positie welke widget verschijnt (max. 3).':
    'Choisissez le widget affiché à chaque position (3 au maximum).',
  'Links': 'Gauche',
  'Geen': 'Aucun',
  'Datum': 'Date',
  'Weer': 'Météo',
  'Hartslag': 'Fréquence cardiaque',
  'Zon op/onder': 'Lever / coucher du soleil',
  'Volgende wekker': 'Prochaine alarme',
  'Midden': 'Milieu',
  'Rechts': 'Droite',
  'Toon batterijpercentage': 'Afficher le pourcentage de batterie',
  'Taal': 'Langue',
  'Taal datum': 'Langue de la date',
  'Automatisch (horlogetaal)': 'Automatique (langue de la montre)',
  'Aangepast (JSON-url)': 'Personnalisé (url JSON)',
  'Voor de "Aangepast 1/2"-bars: een url die JSON teruggeeft in de vorm <code>{"items":[{"name":"...","value":42}]}</code> (value 0-100, item 0 → Aangepast 1, item 1 → Aangepast 2). De url zelf blijft op de telefoon en wordt nooit naar het horloge gestuurd — alleen de opgehaalde percentages.':
    'Pour les barres « Personnalisé 1/2 » : une url renvoyant du JSON de la forme <code>{"items":[{"name":"...","value":42}]}</code> (value 0-100, item 0 → Personnalisé 1, item 1 → Personnalisé 2). L\'url elle-même reste sur le téléphone et n\'est jamais envoyée à la montre — seuls les pourcentages récupérés le sont.',
  'Temperatuureenheid': 'Unité de température',
  'Weericoon in accentkleur': 'Icône météo en couleur d\'accent',
  'Opslaan': 'Enregistrer'
};

var DE = {
  'Kaart met vakjes': 'Karte mit Kacheln',
  'Kaart bij schudden': 'Karte beim Schütteln',
  'Huidig nummer bovenaan (Android)': 'Aktueller Titel oben (Android)',
  'Vakje 1': 'Kachel 1',
  'Vakje 2': 'Kachel 2',
  'Vakje 3': 'Kachel 3',
  'Vakje 4': 'Kachel 4',
  'Vakje 5': 'Kachel 5',
  'Kies "Kaart met vakjes" bij "Schudden toont": dan verschijnt bij schudden een kaart. Vakje 1 tot 3 vormen de onderste rij. Speelt er muziek, dan staat het nummer erboven; anders vakje 4 en 5.':
    'Wähle „Karte mit Kacheln“ unter „Schütteln zeigt“, dann zeigt Schütteln eine Karte. Kachel 1 bis 3 bilden die untere Reihe. Läuft Musik, steht der Titel darüber; sonst Kachel 4 und 5.',
  'Huidig nummer (Android)': 'Aktueller Titel (Android)',
  'Complications zijn de waarden die je in de Pebble-app kiest onder Instellingen → Plugins → Complications, in die volgorde.':
    'Complications sind die Werte, die du in der Pebble-App unter Einstellungen → Plugins → Complications wählst, in dieser Reihenfolge.',
  'Contrast uren/minuten':
    'Kontrast Stunden / Minuten',
  'Hoe sterk de uren en de minuten afsteken tegen de achtergrond.':
    'Wie stark Stunden und Minuten sich vom Hintergrund abheben.',
  'Sterk / zwakst':
    'Stark / am schwächsten',
  'Sterk / sterk':
    'Stark / stark',
  'Sterk / zwak':
    'Stark / sanft',
  'Zwak / sterk':
    'Sanft / stark',
  'Accent / sterk':
    'Akzent / stark',
  'Sterk / accent':
    'Stark / Akzent',
  'Accent / zwakst':
    'Akzent / am schwächsten',
  'Accent / zwak':
    'Akzent / sanft',
  'Achtergrond':
    'Hintergrund',
  'Een licht accent wordt op een witte achtergrond automatisch donkerder, zodat je keuze leesbaar blijft.':
    'Eine helle Akzentfarbe wird auf weißem Hintergrund automatisch abgedunkelt, damit sie lesbar bleibt.',
  'Donker (wit op zwart)':
    'Dunkel (weiß auf schwarz)',
  'Licht (zwart op wit)':
    'Hell (schwarz auf weiß)',
  'Toon icoon en waarde bij schudden':
    'Symbol und Wert beim Schütteln zeigen',
  'Als je hierboven "Niets" of "Alleen icoon" koos, laat schudden de verborgen details vijf seconden zien.':
    'Wenn du oben „Nichts“ oder „Nur Symbol“ gewählt hast, zeigt Schütteln die verborgenen Details fünf Sekunden lang.',
  'Uiterlijk': 'Erscheinungsbild',
  'Accentkleur': 'Akzentfarbe',
  'Indeling': 'Layout',
  'Verticaal (uren boven minuten)': 'Vertikal (Stunden über Minuten)',
  'Horizontaal (verticale bar)': 'Horizontal (vertikaler Balken)',
  'Horizontaal (twee bars)': 'Horizontal (zwei Balken)',
  '24-uurs klok': '24-Stunden-Uhr',
  'Schudden toont':
    'Schütteln zeigt',
  'Een korte beweging van de pols (of een tik ertegen) vervangt de widgetrij vijf seconden lang, of toont een kaart.':
    'Ein kurzes Schütteln des Handgelenks (oder ein Tippen dagegen) ersetzt die Widget-Reihe fünf Sekunden lang oder zeigt eine Karte.',
  'Seconden': 'Sekunden',
  'Volledige datum': 'Vollständiges Datum',
  'Progressbar': 'Fortschrittsbalken',
  'Toont': 'Zeigt',
  'Stappen': 'Schritte',
  'Batterij': 'Akku',
  'Calorieën': 'Kalorien',
  'Afstand': 'Entfernung',
  'Aangepast 1 (JSON-url)': 'Eigene 1 (JSON-URL)',
  'Aangepast 2 (JSON-url)': 'Eigene 2 (JSON-URL)',
  'Daglicht': 'Tageslicht',
  'Dag verstreken': 'Tag vergangen',
  'Week verstreken': 'Woche vergangen',
  'Maand verstreken': 'Monat vergangen',
  'Jaar verstreken': 'Jahr vergangen',
  'Tweede bar (alleen bij twee bars)': 'Zweiter Balken (nur bei zwei Balken)',
  'Naast de bar': 'Neben dem Balken',
  'Niets': 'Nichts',
  'Alleen icoon': 'Nur Symbol',
  'Icoon en waarde': 'Symbol und Wert',
  'Icoon en waarde omwisselen': 'Symbol und Wert tauschen',
  'Toon mijn normale tempo': 'Mein übliches Tempo anzeigen',
  'Zet een streepje op de bar waar je op dit tijdstip meestal staat. Alleen bij stappen, calorieën en afstand.':
    'Setzt eine Markierung auf den Balken, wo du um diese Uhrzeit normalerweise stehst. Nur bei Schritten, Kalorien und Entfernung.',
  'Tweede bar eigen kleur': 'Eigene Farbe für zweiten Balken',
  'Kleur tweede bar': 'Farbe des zweiten Balkens',
  'Doelen': 'Ziele',
  'Waar de bar 100% bereikt. Vul <code>0</code> in om je eigen daggemiddelde als doel te gebruiken.':
    'Wo der Balken 100 % erreicht. Gib <code>0</code> ein, um deinen eigenen Tagesdurchschnitt als Ziel zu verwenden.',
  'Stappendoel': 'Schrittziel',
  'Caloriedoel': 'Kalorienziel',
  'Eenheid afstand': 'Entfernungseinheit',
  'Automatisch (horloge-instelling)': 'Automatisch (Uhreinstellung)',
  'Kilometers': 'Kilometer',
  'Mijlen': 'Meilen',
  'Afstandsdoel (km)': 'Entfernungsziel (km)',
  'Afstandsdoel (mijl)': 'Entfernungsziel (Meilen)',
  'Widgets onderaan': 'Widgets unten',
  'Kies per positie welke widget verschijnt (max. 3).':
    'Wähle pro Position, welches Widget erscheint (höchstens 3).',
  'Links': 'Links',
  'Geen': 'Keins',
  'Datum': 'Datum',
  'Weer': 'Wetter',
  'Hartslag': 'Herzfrequenz',
  'Zon op/onder': 'Sonnenauf-/untergang',
  'Volgende wekker': 'Nächster Wecker',
  'Midden': 'Mitte',
  'Rechts': 'Rechts',
  'Toon batterijpercentage': 'Akkuprozent anzeigen',
  'Taal': 'Sprache',
  'Taal datum': 'Sprache des Datums',
  'Automatisch (horlogetaal)': 'Automatisch (Uhrensprache)',
  'Aangepast (JSON-url)': 'Eigene (JSON-URL)',
  'Voor de "Aangepast 1/2"-bars: een url die JSON teruggeeft in de vorm <code>{"items":[{"name":"...","value":42}]}</code> (value 0-100, item 0 → Aangepast 1, item 1 → Aangepast 2). De url zelf blijft op de telefoon en wordt nooit naar het horloge gestuurd — alleen de opgehaalde percentages.':
    'Für die Balken „Eigene 1/2“: eine URL, die JSON der Form <code>{"items":[{"name":"...","value":42}]}</code> zurückgibt (value 0-100, item 0 → Eigene 1, item 1 → Eigene 2). Die URL selbst bleibt auf dem Telefon und wird nie an die Uhr gesendet — nur die abgerufenen Prozentwerte.',
  'Temperatuureenheid': 'Temperatureinheit',
  'Weericoon in accentkleur': 'Wettersymbol in Akzentfarbe',
  'Opslaan': 'Speichern'
};

var ES = {
  'Kaart met vakjes': 'Tarjeta con casillas',
  'Kaart bij schudden': 'Tarjeta al agitar',
  'Huidig nummer bovenaan (Android)': 'Canción actual arriba (Android)',
  'Vakje 1': 'Casilla 1',
  'Vakje 2': 'Casilla 2',
  'Vakje 3': 'Casilla 3',
  'Vakje 4': 'Casilla 4',
  'Vakje 5': 'Casilla 5',
  'Kies "Kaart met vakjes" bij "Schudden toont": dan verschijnt bij schudden een kaart. Vakje 1 tot 3 vormen de onderste rij. Speelt er muziek, dan staat het nummer erboven; anders vakje 4 en 5.':
    'Elige «Tarjeta con casillas» en «Agitar muestra» y al agitar sube una tarjeta. Las casillas 1 a 3 forman la fila inferior. Si suena música, la canción va encima; si no, las casillas 4 y 5.',
  'Huidig nummer (Android)': 'Canción actual (Android)',
  'Complications zijn de waarden die je in de Pebble-app kiest onder Instellingen → Plugins → Complications, in die volgorde.':
    'Las complications son los valores que eliges en la app Pebble en Ajustes → Plugins → Complications, en ese orden.',
  'Contrast uren/minuten':
    'Contraste horas / minutos',
  'Hoe sterk de uren en de minuten afsteken tegen de achtergrond.':
    'Cuánto destacan las horas y los minutos sobre el fondo.',
  'Sterk / zwakst':
    'Fuerte / el más tenue',
  'Sterk / sterk':
    'Fuerte / fuerte',
  'Sterk / zwak':
    'Fuerte / suave',
  'Zwak / sterk':
    'Suave / fuerte',
  'Accent / sterk':
    'Acento / fuerte',
  'Sterk / accent':
    'Fuerte / acento',
  'Accent / zwakst':
    'Acento / el más tenue',
  'Accent / zwak':
    'Acento / suave',
  'Achtergrond':
    'Fondo',
  'Een licht accent wordt op een witte achtergrond automatisch donkerder, zodat je keuze leesbaar blijft.':
    'Un acento claro se oscurece automáticamente sobre fondo blanco, para que siga siendo legible.',
  'Donker (wit op zwart)':
    'Oscuro (blanco sobre negro)',
  'Licht (zwart op wit)':
    'Claro (negro sobre blanco)',
  'Toon icoon en waarde bij schudden':
    'Mostrar icono y valor al agitar',
  'Als je hierboven "Niets" of "Alleen icoon" koos, laat schudden de verborgen details vijf seconden zien.':
    'Si arriba elegiste «Nada» o «Solo icono», agitar muestra los detalles ocultos durante cinco segundos.',
  'Uiterlijk': 'Apariencia',
  'Accentkleur': 'Color de acento',
  'Indeling': 'Disposición',
  'Verticaal (uren boven minuten)': 'Vertical (horas sobre minutos)',
  'Horizontaal (verticale bar)': 'Horizontal (barra vertical)',
  'Horizontaal (twee bars)': 'Horizontal (dos barras)',
  '24-uurs klok': 'Reloj de 24 horas',
  'Schudden toont':
    'Agitar muestra',
  'Een korte beweging van de pols (of een tik ertegen) vervangt de widgetrij vijf seconden lang, of toont een kaart.':
    'Un giro de muñeca (o un toque) sustituye la fila de widgets durante cinco segundos, o muestra una tarjeta.',
  'Seconden': 'Segundos',
  'Volledige datum': 'Fecha completa',
  'Progressbar': 'Barra de progreso',
  'Toont': 'Muestra',
  'Stappen': 'Pasos',
  'Batterij': 'Batería',
  'Calorieën': 'Calorías',
  'Afstand': 'Distancia',
  'Aangepast 1 (JSON-url)': 'Personalizado 1 (url JSON)',
  'Aangepast 2 (JSON-url)': 'Personalizado 2 (url JSON)',
  'Daglicht': 'Luz diurna',
  'Dag verstreken': 'Día transcurrido',
  'Week verstreken': 'Semana transcurrida',
  'Maand verstreken': 'Mes transcurrido',
  'Jaar verstreken': 'Año transcurrido',
  'Tweede bar (alleen bij twee bars)': 'Segunda barra (solo con dos barras)',
  'Naast de bar': 'Junto a la barra',
  'Niets': 'Nada',
  'Alleen icoon': 'Solo icono',
  'Icoon en waarde': 'Icono y valor',
  'Icoon en waarde omwisselen': 'Intercambiar icono y valor',
  'Toon mijn normale tempo': 'Mostrar mi ritmo habitual',
  'Zet een streepje op de bar waar je op dit tijdstip meestal staat. Alleen bij stappen, calorieën en afstand.':
    'Pone una marca en la barra donde sueles estar a esta hora. Solo para pasos, calorías y distancia.',
  'Tweede bar eigen kleur': 'Color propio para la segunda barra',
  'Kleur tweede bar': 'Color de la segunda barra',
  'Doelen': 'Objetivos',
  'Waar de bar 100% bereikt. Vul <code>0</code> in om je eigen daggemiddelde als doel te gebruiken.':
    'Donde la barra llega al 100 %. Introduce <code>0</code> para usar tu propia media diaria como objetivo.',
  'Stappendoel': 'Objetivo de pasos',
  'Caloriedoel': 'Objetivo de calorías',
  'Eenheid afstand': 'Unidad de distancia',
  'Automatisch (horloge-instelling)': 'Automático (ajuste del reloj)',
  'Kilometers': 'Kilómetros',
  'Mijlen': 'Millas',
  'Afstandsdoel (km)': 'Objetivo de distancia (km)',
  'Afstandsdoel (mijl)': 'Objetivo de distancia (millas)',
  'Widgets onderaan': 'Widgets inferiores',
  'Kies per positie welke widget verschijnt (max. 3).':
    'Elige qué widget aparece en cada posición (3 como máximo).',
  'Links': 'Izquierda',
  'Geen': 'Ninguno',
  'Datum': 'Fecha',
  'Weer': 'Tiempo',
  'Hartslag': 'Frecuencia cardíaca',
  'Zon op/onder': 'Amanecer / atardecer',
  'Volgende wekker': 'Próxima alarma',
  'Midden': 'Centro',
  'Rechts': 'Derecha',
  'Toon batterijpercentage': 'Mostrar porcentaje de batería',
  'Taal': 'Idioma',
  'Taal datum': 'Idioma de la fecha',
  'Automatisch (horlogetaal)': 'Automático (idioma del reloj)',
  'Aangepast (JSON-url)': 'Personalizado (url JSON)',
  'Voor de "Aangepast 1/2"-bars: een url die JSON teruggeeft in de vorm <code>{"items":[{"name":"...","value":42}]}</code> (value 0-100, item 0 → Aangepast 1, item 1 → Aangepast 2). De url zelf blijft op de telefoon en wordt nooit naar het horloge gestuurd — alleen de opgehaalde percentages.':
    'Para las barras «Personalizado 1/2»: una url que devuelva JSON con la forma <code>{"items":[{"name":"...","value":42}]}</code> (value 0-100, item 0 → Personalizado 1, item 1 → Personalizado 2). La url en sí permanece en el teléfono y nunca se envía al reloj — solo los porcentajes obtenidos.',
  'Temperatuureenheid': 'Unidad de temperatura',
  'Weericoon in accentkleur': 'Icono del tiempo en color de acento',
  'Opslaan': 'Guardar'
};

// Deep copy, translating display strings as it goes.
function translate(node, map) {
  if (Array.isArray(node)) {
    return node.map(function (n) { return translate(n, map); });
  }
  if (node === null || typeof node !== 'object') { return node; }

  var out = {};
  var displayDefault = (node.type === 'heading' || node.type === 'submit' ||
                        node.type === 'text');
  Object.keys(node).forEach(function (k) {
    var v = node[k];
    var translatable = (k === 'label' || k === 'description' ||
                        (k === 'defaultValue' && displayDefault));
    if (translatable && typeof v === 'string' && map[v]) {
      out[k] = map[v];
    } else {
      out[k] = translate(v, map);
    }
  });
  return out;
}

// Keyed by the watch-side language index (see src/c/config.h). 1 = Nederlands
// is absent on purpose: that is the page as authored, so it needs no pass.
var MAPS = {
  0: EN,
  2: FR,
  3: DE,
  4: ES
};

// lang is the watch-side index. Nederlands keeps the page as authored;
// anything without a map of its own -- including LANG_AUTO -- gets English.
function buildConfig(clayConfig, lang) {
  if (lang === 1) { return clayConfig; }
  return translate(clayConfig, MAPS[lang] || EN);
}

module.exports = { buildConfig: buildConfig, EN: EN, FR: FR, DE: DE, ES: ES };
