// SPRACHEN: Deutsch (Original), English, Italiano.
// Das Spiel schreibt seine Texte weiter auf Deutsch; dieser Übersetzer tauscht sie direkt auf dem Bildschirm aus
// (MutationObserver über alle Textknoten + placeholder/title). Spiel-Logik, Physik und Spielstände bleiben unberührt.
// Gespeichert wird nur die gewählte Sprache (localStorage trv_lang).

// [Deutsch, English, Italiano]
const T = [
  // Menü
  ['Baue deinen Rekord auf', 'Build your record', 'Costruisci il tuo record'],
  ['REKORD', 'RECORD', 'RECORD'],
  ['Fünf Welten. Zwölf Maschinen. Keine zweite Chance. Fahre deinen eigenen Run.', 'Five worlds. Twelve machines. No second chance. Drive your own run.', 'Cinque mondi. Dodici bolidi. Nessuna seconda possibilità. Guida la tua corsa.'],
  ['SPIELMODUS', 'GAME MODE', 'MODALITÀ'],
  ['KLASSIK', 'CLASSIC', 'CLASSICA'],
  ['ZEITRENNEN', 'TIME TRIAL', 'A TEMPO'],
  ['ZEIT', 'TIME', 'TEMPO'],
  ['POLIZEI-FLUCHT', 'POLICE CHASE', 'FUGA DALLA POLIZIA'],
  ['POLIZEI', 'POLICE', 'POLIZIA'],
  ['GEGENVERKEHR', 'ONCOMING TRAFFIC', 'CONTROMANO'],
  ['GEGEN­VERKEHR', 'ONCOMING', 'CONTRO­MANO'],
  ['NEAR-MISS-JAGD', 'NEAR-MISS HUNT', 'CACCIA AI NEAR MISS'],
  ['5-KM-SPRINT', '5 KM SPRINT', 'SPRINT 5 KM'],
  ['TAGES-CHALLENGE', 'DAILY CHALLENGE', 'SFIDA DEL GIORNO'],
  ['TÄGLICH', 'DAILY', 'GIORNALIERA'],
  ['Endlos fahren, Rekord jagen', 'Drive endlessly, chase the record', 'Guida senza fine, insegui il record'],
  ['Checkpoints alle 1,5 km bringen Zeit', 'Checkpoints every 1.5 km give extra time', 'Checkpoint ogni 1,5 km danno tempo extra'],
  ['Start mit ★★★ – überlebe so lange du kannst', 'Start with ★★★ – survive as long as you can', 'Parti con ★★★ – sopravvivi il più a lungo possibile'],
  ['Viel Gegenverkehr, doppelte Punkte', 'Lots of oncoming traffic, double points', 'Molto traffico contromano, punti doppi'],
  ['Nur knappe Vorbeifahrten zählen – jede bringt Zeit, die Kette multipliziert', 'Only close calls count – each one adds time, the chain multiplies', 'Contano solo i sorpassi al limite – ognuno dà tempo, la catena moltiplica'],
  ['5 km so schnell wie möglich · Gold unter 1:20, Silber 1:35, Bronze 1:55', '5 km as fast as possible · Gold under 1:20, Silver 1:35, Bronze 1:55', '5 km il più veloce possibile · Oro sotto 1:20, Argento 1:35, Bronzo 1:55'],
  ['Tempo und Verkehr steigen immer weiter – keine Bremse, ein Leben', 'Speed and traffic keep rising – no brakes, one life', 'Velocità e traffico aumentano sempre – niente freni, una vita'],
  ['DEIN RENNEN', 'YOUR RACE', 'LA TUA GARA'],
  ['WELT', 'WORLD', 'MONDO'],
  ['AUTO', 'CAR', 'AUTO'],
  ['☀ TAG', '☀ DAY', '☀ GIORNO'],
  ['🌙 NACHT', '🌙 NIGHT', '🌙 NOTTE'],
  ['🌧 REGEN', '🌧 RAIN', '🌧 PIOGGIA'],
  ['⛈ STURM', '⛈ STORM', '⛈ TEMPESTA'],
  ['→ GLEICHE RICHTUNG', '→ SAME DIRECTION', '→ STESSA DIREZIONE'],
  ['⇄ GEGENVERKEHR', '⇄ ONCOMING', '⇄ CONTROMANO'],
  ['Tages-Challenge: Verkehr fährt immer in deine Richtung', 'Daily challenge: traffic always drives in your direction', 'Sfida del giorno: il traffico va sempre nella tua direzione'],
  ['Alle Autos kommen dir in allen Spuren entgegen · Punkte ×1,5', 'All cars come towards you in every lane · points ×1.5', 'Tutte le auto ti vengono incontro in ogni corsia · punti ×1,5'],
  ['Der Verkehr fährt in deine Richtung – überholen!', 'Traffic drives in your direction – overtake!', 'Il traffico va nella tua direzione – sorpassa!'],
  ['RENNEN STARTEN', 'START RACE', 'INIZIA GARA'],
  ['AUTOHAUS', 'DEALERSHIP', 'CONCESSIONARIA'],
  ['Autos kaufen', 'Buy cars', 'Compra auto'],
  ['WELTEN', 'WORLDS', 'MONDI'],
  ['5 Strecken', '5 tracks', '5 percorsi'],
  ['KARRIERE', 'CAREER', 'CARRIERA'],
  ['ERFOLGE', 'ACHIEVEMENTS', 'TRAGUARDI'],
  ['OPTIONEN', 'OPTIONS', 'OPZIONI'],
  ['WASD / PFEILE · TOUCH · HANDY-NEIGUNG', 'WASD / ARROWS · TOUCH · PHONE TILT', 'WASD / FRECCE · TOUCH · INCLINAZIONE'],
  // Einstellungen
  ['EINSTELLUNGEN', 'SETTINGS', 'IMPOSTAZIONI'],
  ['STEUERUNGSMETHODE', 'CONTROL METHOD', 'METODO DI CONTROLLO'],
  ['HANDY KIPPEN', 'TILT PHONE', 'INCLINA TELEFONO'],
  ['DRÜCKEN', 'TAP', 'PREMI'],
  ['Neige dein Handy nach links oder rechts.', 'Tilt your phone left or right.', 'Inclina il telefono a sinistra o a destra.'],
  ['Benutze die Links- und Rechtstasten zum Lenken.', 'Use the left and right buttons to steer.', 'Usa i tasti sinistra e destra per sterzare.'],
  ['NEIGUNG KALIBRIEREN', 'CALIBRATE TILT', 'CALIBRA INCLINAZIONE'],
  ['Neigungssteuerung nicht verfügbar', 'Tilt control not available', 'Controllo a inclinazione non disponibile'],
  ['GRAFIK', 'GRAPHICS', 'GRAFICA'],
  ['NIEDRIG', 'LOW', 'BASSA'],
  ['MITTEL', 'MEDIUM', 'MEDIA'],
  ['HOCH', 'HIGH', 'ALTA'],
  ['Automatisch – aktuell', 'Automatic – currently', 'Automatica – attuale'],
  ['Feste Stufe:', 'Fixed level:', 'Livello fisso:'],
  ['ohne Kantenglättung', 'without anti-aliasing', 'senza anti-aliasing'],
  ['Grafik automatisch auf', 'Graphics automatically lowered to', 'Grafica abbassata automaticamente a'],
  ['gesenkt', '', ''],
  ['MUSIK', 'MUSIC', 'MUSICA'],
  ['FPS-ANZEIGE', 'FPS DISPLAY', 'MOSTRA FPS'],
  ['RUHIGER MODUS', 'CALM MODE', 'MODALITÀ CALMA'],
  ['AN', 'ON', 'ON'],
  ['AUS', 'OFF', 'OFF'],
  ['Ruhiger Modus: keine Blitze und kein Blaulicht-Flackern, leiserer Ton, langsameres Tempo und sanftere Lenkung, weniger Verkehr und seltene, früh angekündigte Spurwechsel, immer eine freie Spur, Neon Tokyo gesperrt, Unfälle und Polizei beenden das Rennen nie, Zeit läuft halb so schnell, unendlich Credits (eigener Spielstand – dein normaler Spielstand bleibt erhalten).',
   'Calm mode: no lightning and no flashing police lights, quieter sound, slower speed and gentler steering, less traffic and rare lane changes announced early, always one free lane, Neon Tokyo locked, crashes and police never end the race, time runs at half speed, unlimited credits (separate save – your normal save is kept).',
   'Modalità calma: niente fulmini né lampeggianti, audio più basso, velocità ridotta e sterzo più dolce, meno traffico e cambi di corsia rari e annunciati in anticipo, sempre una corsia libera, Neon Tokyo bloccata, incidenti e polizia non terminano mai la gara, il tempo scorre a metà velocità, crediti infiniti (salvataggio separato – il tuo salvataggio normale resta).'],
  ['SPRACHE', 'LANGUAGE', 'LINGUA'],
  ['🎁 CODE EINLÖSEN', '🎁 REDEEM CODE', '🎁 RISCATTA CODICE'],
  ['EINLÖSEN', 'REDEEM', 'RISCATTA'],
  ['CODE EINGEBEN', 'ENTER CODE', 'INSERISCI CODICE'],
  ['Code eingeben und einlösen.', 'Enter a code and redeem it.', 'Inserisci un codice e riscattalo.'],
  ['❌ Ungültiger Code', '❌ Invalid code', '❌ Codice non valido'],
  ['⚠ Dieser Code wurde schon eingelöst', '⚠ This code has already been redeemed', '⚠ Questo codice è già stato riscattato'],
  ['CODE EINGELÖST', 'CODE REDEEMED', 'CODICE RISCATTATO'],
  // Garage / Autohaus / Tuning
  ['LACKIERUNG', 'PAINT', 'VERNICE'],
  ['FELGEN', 'RIMS', 'CERCHI'],
  ['FAHRZEUG-TUNING', 'VEHICLE TUNING', 'ELABORAZIONE'],
  ['← ZURÜCK', '← BACK', '← INDIETRO'],
  ['GEKAUFT – JETZT IN DEINER GARAGE', 'BOUGHT – NOW IN YOUR GARAGE', 'ACQUISTATA – ORA NEL TUO GARAGE'],
  ['AUSGEWÄHLT – BEREIT ZUM RENNEN', 'SELECTED – READY TO RACE', 'SELEZIONATA – PRONTA A CORRERE'],
  ['✓ AUSGEWÄHLT · ZURÜCK ZUM START', '✓ SELECTED · BACK TO START', '✓ SELEZIONATA · TORNA ALL\'INIZIO'],
  ['AUSGEWÄHLT', 'SELECTED', 'SELEZIONATA'],
  ['GEKAUFT', 'BOUGHT', 'ACQUISTATO'],
  ['VERBESSERT', 'UPGRADED', 'MIGLIORATO'],
  ['Nicht genug Credits', 'Not enough credits', 'Crediti insufficienti'],
  ['CR nötig', 'CR needed', 'CR necessari'],
  ['IN DEINER GARAGE', 'IN YOUR GARAGE', 'NEL TUO GARAGE'],
  ['✓ IN DEINER GARAGE', '✓ IN YOUR GARAGE', '✓ NEL TUO GARAGE'],
  ['ZU VERKAUFEN', 'FOR SALE', 'IN VENDITA'],
  ['DEIN AUTO', 'YOUR CAR', 'LA TUA AUTO'],
  ['NEUE AUTOS', 'NEW CARS', 'AUTO NUOVE'],
  ['DEINE AUTOS', 'YOUR CARS', 'LE TUE AUTO'],
  ['ALLE AUTOS', 'ALL CARS', 'TUTTE LE AUTO'],
  ['← KARUSSELL', '← CAROUSEL', '← CAROSELLO'],
  ['IN DER GARAGE ANSEHEN →', 'VIEW IN GARAGE →', 'VEDI NEL GARAGE →'],
  ['🔧 TUNEN', '🔧 TUNE', '🔧 ELABORA'],
  ['✓ DEIN RENNAUTO', '✓ YOUR RACE CAR', '✓ LA TUA AUTO DA CORSA'],
  ['🏁 DIESES AUTO FAHREN', '🏁 DRIVE THIS CAR', '🏁 GUIDA QUESTA AUTO'],
  ['VERWERFEN', 'DISCARD', 'ANNULLA'],
  ['SPEICHERN', 'SAVE', 'SALVA'],
  ['ZIEHEN ZUM DREHEN · MAUSRAD / ZWEI FINGER ZUM ZOOMEN', 'DRAG TO ROTATE · MOUSE WHEEL / TWO FINGERS TO ZOOM', 'TRASCINA PER RUOTARE · ROTELLA / DUE DITA PER ZOOM'],
  ['SERIE', 'STOCK', 'DI SERIE'],
  ['Hinweis: Design-Felgen sind geschlossen, Bremssättel sieht man dann kaum.', 'Note: design rims are closed, so brake calipers are hard to see.', 'Nota: i cerchi design sono chiusi, le pinze freno si vedono appena.'],
  ['LEISTUNGSTEILE', 'PERFORMANCE PARTS', 'COMPONENTI'],
  ['3 PLÄTZE', '3 SLOTS', '3 SLOT'],
  ['LADEN', 'LOAD', 'CARICA'],
  ['GELADEN', 'LOADED', 'CARICATO'],
  ['DATENBLATT', 'SPEC SHEET', 'SCHEDA TECNICA'],
  ['PREIS', 'PRICE', 'PREZZO'],
  ['Auto lädt noch …', 'Car is still loading …', 'Auto in caricamento …'],
  ['Ungespeicherte Tuning-Änderungen verwerfen?', 'Discard unsaved tuning changes?', 'Annullare le modifiche non salvate?'],
  ['Änderungen verworfen', 'Changes discarded', 'Modifiche annullate'],
  ['TUNING GESPEICHERT', 'TUNING SAVED', 'ELABORAZIONE SALVATA'],
  ['AKTIV', 'ACTIVE', 'ATTIVO'],
  ['STUFEN', 'LEVELS', 'LIVELLI'],
  ['STUFE', 'LEVEL', 'LIVELLO'],
  ['ÄNDERUNG', 'CHANGE', 'MODIFICA'],
  ['ÄNDERUNGEN', 'CHANGES', 'MODIFICHE'],
  ['KAUFEN', 'BUY', 'COMPRA'],
  ['Dieses Auto kann höchstens', 'This car can be lowered at most', 'Questa auto si può abbassare al massimo di'],
  ['cm tiefer (sonst schleift die Karosserie).', 'cm (otherwise the body scrapes).', 'cm (altrimenti la carrozzeria striscia).'],
  ['GRATIS', 'FREE', 'GRATIS'],
  ['KOSTENLOS', 'FREE', 'GRATIS'],
  ['KEINE', 'NONE', 'NESSUNO'],
  ['SCHEIBENTÖNUNG', 'WINDOW TINT', 'VETRI OSCURATI'],
  ['TÖNUNG', 'TINT', 'OSCURAMENTO'],
  ['OBERFLÄCHE', 'FINISH', 'FINITURA'],
  ['BREMSSÄTTEL', 'BRAKE CALIPERS', 'PINZE FRENO'],
  ['BESCHLEUNIGUNG', 'ACCELERATION', 'ACCELERAZIONE'],
  ['BREMSEN', 'BRAKES', 'FRENI'],
  ['KAROSSERIE', 'BODY', 'CARROZZERIA'],
  ['FAHRWERK', 'SUSPENSION', 'ASSETTO'],
  ['FELGEN-DESIGN', 'RIM DESIGN', 'DESIGN CERCHI'],
  ['FELGENFARBE', 'RIM COLOR', 'COLORE CERCHI'],
  ['FELGENGRÖSSE', 'RIM SIZE', 'MISURA CERCHI'],
  ['FRONTSPLITTER', 'FRONT SPLITTER', 'SPLITTER ANTERIORE'],
  ['HECKDIFFUSOR', 'REAR DIFFUSER', 'DIFFUSORE POSTERIORE'],
  ['DIFFUSOR', 'DIFFUSER', 'DIFFUSORE'],
  ['GETRIEBE', 'GEARBOX', 'CAMBIO'],
  ['LACKART', 'PAINT TYPE', 'TIPO VERNICE'],
  ['LACKFARBE', 'PAINT COLOR', 'COLORE VERNICE'],
  ['LACK', 'PAINT', 'VERNICE'],
  ['LEICHTBAU', 'LIGHTWEIGHT', 'ALLEGGERITA'],
  ['LEICHT', 'LIGHT', 'LEGGERO'],
  ['LEISTUNG', 'POWER', 'POTENZA'],
  ['LENKUNG', 'STEERING', 'STERZO'],
  ['LIPPE', 'LIP', 'LABBRO'],
  ['LUFTHUTZE', 'HOOD SCOOP', 'PRESA D\'ARIA'],
  ['MOTOR', 'ENGINE', 'MOTORE'],
  ['RENNSTREIFEN', 'RACING STRIPES', 'STRISCE RACING'],
  ['STREIFEN', 'STRIPES', 'STRISCE'],
  ['SEITENSCHWELLER', 'SIDE SKIRTS', 'MINIGONNE'],
  ['SCHWELLER', 'SKIRTS', 'MINIGONNE'],
  ['SPURBREITE', 'TRACK WIDTH', 'CARREGGIATA'],
  ['STURZ', 'CAMBER', 'CAMPANATURA'],
  ['TEMPO', 'SPEED', 'VELOCITÀ'],
  ['TIEFERLEGUNG', 'LOWERING', 'ASSETTO RIBASSATO'],
  ['UNTERBODEN-NEON', 'UNDERGLOW NEON', 'NEON SOTTOSCOCCA'],
  ['NITRO-TANK', 'NITRO TANK', 'SERBATOIO NITRO'],
  ['DOPPELT', 'DOUBLE', 'DOPPIO'],
  ['DUNKEL', 'DARK', 'SCURO'],
  ['GLANZ', 'GLOSS', 'LUCIDO'],
  ['MATT', 'MATTE', 'OPACO'],
  ['PERLMUTT', 'PEARL', 'PERLATO'],
  ['PERLWEISS', 'PEARL WHITE', 'BIANCO PERLA'],
  ['CHROM', 'CHROME', 'CROMO'],
  ['BLAU', 'BLUE', 'BLU'],
  ['GELB', 'YELLOW', 'GIALLO'],
  ['GRÜN', 'GREEN', 'VERDE'],
  ['GIFTGRÜN', 'TOXIC GREEN', 'VERDE ACIDO'],
  ['ROT', 'RED', 'ROSSO'],
  ['RACING ROT', 'RACING RED', 'ROSSO CORSA'],
  ['MIDNIGHT BLAU', 'MIDNIGHT BLUE', 'BLU NOTTE'],
  ['SCHWARZ', 'BLACK', 'NERO'],
  ['MATT SCHWARZ', 'MATTE BLACK', 'NERO OPACO'],
  ['SCHWARZ MATT', 'MATTE BLACK', 'NERO OPACO'],
  ['WEISS', 'WHITE', 'BIANCO'],
  ['VIOLETT', 'VIOLET', 'VIOLA'],
  ['BREIT MITTIG', 'WIDE CENTER', 'LARGA CENTRALE'],
  ['10-SPEICHEN', '10-SPOKE', '10 RAZZE'],
  ['5-SPEICHEN', '5-SPOKE', '5 RAZZE'],
  ['AERO-SCHEIBE', 'AERO DISC', 'DISCO AERO'],
  ['GT-FLÜGEL', 'GT WING', 'ALETTONE GT'],
  ['DRAG-FLÜGEL', 'DRAG WING', 'ALETTONE DRAG'],
  ['Höchstgeschwindigkeit', 'Top speed', 'Velocità massima'],
  ['Hält länger, lädt schneller', 'Lasts longer, recharges faster', 'Dura di più, si ricarica prima'],
  ['Beschleunigung + Lenkung', 'Acceleration + steering', 'Accelerazione + sterzo'],
  ['Stärkere Bremse', 'Stronger brakes', 'Freni più potenti'],
  ['Schnellere Spurwechsel', 'Faster lane changes', 'Cambi di corsia più rapidi'],
  ['Tempo mit Nitro', 'Speed with nitro', 'Velocità con nitro'],
  // Welten
  ['Fünf deutlich unterschiedliche Welten mit eigener Atmosphäre und Landmarken.', 'Five very different worlds, each with its own atmosphere and landmarks.', 'Cinque mondi molto diversi, ognuno con la sua atmosfera e i suoi luoghi.'],
  ['Amalfiküste · Villen · Klippen · Meer', 'Amalfi Coast · Villas · Cliffs · Sea', 'Costiera Amalfitana · Ville · Scogliere · Mare'],
  ['Megacity · Neon · Skyline · Tunnel', 'Megacity · Neon · Skyline · Tunnel', 'Megalopoli · Neon · Skyline · Galleria'],
  ['Wälder · Felswände · Bergtunnel', 'Forests · Rock walls · Mountain tunnels', 'Boschi · Pareti rocciose · Gallerie'],
  ['Canyons · Felsbögen · Sandwüste', 'Canyons · Rock arches · Sand desert', 'Canyon · Archi di roccia · Deserto'],
  ['Schneewälder · Felsmassive · Tunnel', 'Snowy forests · Massifs · Tunnels', 'Boschi innevati · Massicci · Gallerie'],
  ['🔒 IM RUHIGEN MODUS GESPERRT', '🔒 LOCKED IN CALM MODE', '🔒 BLOCCATA IN MODALITÀ CALMA'],
  ['🔒 NEON TOKYO IST IM RUHIGEN MODUS GESPERRT', '🔒 NEON TOKYO IS LOCKED IN CALM MODE', '🔒 NEON TOKYO È BLOCCATA IN MODALITÀ CALMA'],
  // Karriere / Tagesbonus
  ['TAGESBONUS', 'DAILY BONUS', 'BONUS GIORNALIERO'],
  ['BELOHNUNG ABHOLEN', 'CLAIM REWARD', 'RITIRA PREMIO'],
  ['TAGESMISSIONEN', 'DAILY MISSIONS', 'MISSIONI GIORNALIERE'],
  ['Missionen und Bonus erneuern sich täglich. Fortschritt wird lokal gespeichert.', 'Missions and bonus renew daily. Progress is saved locally.', 'Missioni e bonus si rinnovano ogni giorno. I progressi sono salvati sul dispositivo.'],
  ['Überhole 10 Fahrzeuge', 'Overtake 10 vehicles', 'Sorpassa 10 veicoli'],
  ['Springe über 3 Fahrzeuge', 'Jump over 3 vehicles', 'Salta sopra 3 veicoli'],
  ['IN ARBEIT', 'IN PROGRESS', 'IN CORSO'],
  ['Deine Tagesbelohnung wurde bereits abgeholt. Komm morgen wieder!', 'Your daily reward has already been claimed. Come back tomorrow!', 'Il premio di oggi è già stato ritirato. Torna domani!'],
  ['BEREITS ABGEHOLT', 'ALREADY CLAIMED', 'GIÀ RITIRATO'],
  ['BELOHNUNG ABGEHOLT ✓', 'REWARD CLAIMED ✓', 'PREMIO RITIRATO ✓'],
  ['Belohnung gutgeschrieben – Speicherung im Browser blockiert', 'Reward added – saving is blocked by the browser', 'Premio accreditato – il browser blocca il salvataggio'],
  ['Deine nächste Belohnung:', 'Your next reward:', 'Il tuo prossimo premio:'],
  ['Credits erhalten. Komm morgen wieder!', 'credits received. Come back tomorrow!', 'crediti ricevuti. Torna domani!'],
  ['GESCHAFFT! Du hast', 'DONE! You got', 'FATTO! Hai ricevuto'],
  ['Tag', 'Day', 'Giorno'],
  ['Schaffe 5 Near Misses', 'Get 5 near misses', 'Fai 5 near miss'],
  ['Fahre 5 km', 'Drive 5 km', 'Guida per 5 km'],
  ['Wählen & tunen', 'Choose & tune', 'Scegli & elabora'],
  ['Kantenglättung ändert sich erst nach Neustart.', 'Anti-aliasing changes after a restart.', 'L\'anti-aliasing cambia dopo il riavvio.'],
  ['Credits', 'credits', 'crediti'],
  ['Missionen & Bonus', 'Missions & bonus', 'Missioni & bonus'],
  ['Bestenliste', 'Leaderboard', 'Classifica'],
  ['Steuerung, Grafik & Codes', 'Controls, graphics & codes', 'Comandi, grafica & codici'],
  ['HEUTE', 'TODAY', 'OGGI'],
  ['Coins', 'coins', 'monete'],
  ['DISTANZ', 'DISTANCE', 'DISTANZA'],
  ['FAHNDUNG', 'WANTED', 'RICERCA'],
  ['ENTKOMMEN', 'ESCAPES', 'FUGHE'],
  ['TAGESZIEL', 'DAILY GOAL', 'OBIETTIVO DEL GIORNO'],
  ['NOCHMAL FAHREN', 'RACE AGAIN', 'CORRI ANCORA'],
  ['BESITZ', 'OWNED', 'POSSEDUTA'],
  // Rennen / HUD
  ['RUN-CHALLENGES', 'RUN CHALLENGES', 'SFIDE DELLA GARA'],
  ['🛡 GESCHÜTZT – WEITERFAHREN!', '🛡 PROTECTED – KEEP DRIVING!', '🛡 PROTETTO – CONTINUA A GUIDARE!'],
  ['🛡 POLIZEI ABGEHÄNGT – WEITERFAHREN!', '🛡 POLICE SHAKEN OFF – KEEP DRIVING!', '🛡 POLIZIA SEMINATA – CONTINUA A GUIDARE!'],
  ['⚠ INTERCEPTOR IM ANMARSCH!', '⚠ INTERCEPTOR INCOMING!', '⚠ INTERCEPTOR IN ARRIVO!'],
  ['⚠ RAMMANGRIFF – WECHSLE DIE SPUR!', '⚠ RAM ATTACK – CHANGE LANE!', '⚠ SPERONAMENTO – CAMBIA CORSIA!'],
  ['INTERCEPTOR AUSGEWICHEN', 'INTERCEPTOR DODGED', 'INTERCEPTOR EVITATO'],
  ['⚠ STRASSENSPERRE + NAGELBAND – SPRING!', '⚠ ROADBLOCK + SPIKE STRIP – JUMP!', '⚠ POSTO DI BLOCCO + CHIODI – SALTA!'],
  ['⚠ STRASSENSPERRE VORAUS – NIMM DIE LÜCKE!', '⚠ ROADBLOCK AHEAD – TAKE THE GAP!', '⚠ POSTO DI BLOCCO – PASSA NEL VARCO!'],
  ['💥 GERAMMT!', '💥 RAMMED!', '💥 SPERONATO!'],
  ['🚨 FAHNDUNGSSTUFE', '🚨 WANTED LEVEL', '🚨 LIVELLO RICERCA'],
  ['Zusammenstoß mit der Polizei', 'Collision with the police', 'Scontro con la polizia'],
  ['In die Straßensperre gekracht', 'Crashed into the roadblock', 'Schiantato contro il posto di blocco'],
  ['Reifen auf dem Nagelband zerstört', 'Tires destroyed on the spike strip', 'Gomme distrutte sui chiodi'],
  ['Von der Polizei gestellt', 'Caught by the police', 'Fermato dalla polizia'],
  ['Unfall', 'Crash', 'Incidente'],
  ['Zeit abgelaufen', 'Time is up', 'Tempo scaduto'],
  ['🏆 ERFOLG:', '🏆 ACHIEVEMENT:', '🏆 TRAGUARDO:'],
  ['TAGESZIEL:', 'DAILY GOAL:', 'OBIETTIVO DEL GIORNO:'],
  ['✓ TAGESZIEL ERREICHT (Belohnung heute schon abgeholt)', '✓ DAILY GOAL REACHED (reward already claimed today)', '✓ OBIETTIVO RAGGIUNTO (premio già ritirato oggi)'],
  ['KM BIS ZIEL', 'KM TO FINISH', 'KM AL TRAGUARDO'],
  ['ÜBERHOLT', 'OVERTAKEN', 'SORPASSI'],
  ['BESTE KETTE', 'BEST CHAIN', 'CATENA MIGLIORE'],
  ['beste Kette', 'best chain', 'catena migliore'],
  ['KETTE', 'CHAIN', 'CATENA'],
  ['ERREICHT.', 'REACHED.', 'RAGGIUNTO.'],
  ['PLATZ', 'RANK', 'POSTO'],
  ['DER BESTENLISTE', 'ON THE LEADERBOARD', 'IN CLASSIFICA'],
  ['BESTENLISTE', 'LEADERBOARD', 'CLASSIFICA'],
  ['noch keine Fahrt', 'no race yet', 'nessuna gara'],
  ['(HEUTE)', '(TODAY)', '(OGGI)'],
  ['Heute:', 'Today:', 'Oggi:'],
  ['Ziel:', 'Goal:', 'Obiettivo:'],
  ['Gesamt:', 'Total:', 'Totale:'],
  ['Rennen', 'races', 'gare'],
  ['✓ heute geschafft', '✓ done today', '✓ fatto oggi'],
  ['(Serie)', '(stock)', '(di serie)'],
  ['Punkte', 'points', 'punti'],
  ['km ohne Unfall', 'km without crashing', 'km senza incidenti'],
  ['SILBER', 'SILVER', 'ARGENTO'],
  ['GOLD', 'GOLD', 'ORO'],
  ['BRONZE', 'BRONZE', 'BRONZO'],
  // Erfolge
  ['Erste Fahrt', 'First drive', 'Primo giro'], ['Beende dein erstes Rennen', 'Finish your first race', 'Completa la tua prima gara'],
  ['Abgehängt', 'Shaken off', 'Seminati'], ['Entkomme zum ersten Mal der Polizei', 'Escape the police for the first time', 'Sfuggi alla polizia per la prima volta'],
  ['Meistgesucht', 'Most wanted', 'Il più ricercato'], ['Erreiche Fahndungsstufe ★★★★★', 'Reach wanted level ★★★★★', 'Raggiungi il livello di ricerca ★★★★★'],
  ['Torero', 'Torero', 'Torero'], ['Weiche einem Interceptor-Rammangriff aus', 'Dodge an interceptor ram attack', 'Evita uno speronamento dell\'interceptor'],
  ['Near-Miss-König', 'Near-miss king', 'Re dei near miss'], ['100 Near Misses insgesamt', '100 near misses in total', '100 near miss in totale'],
  ['Sammler', 'Collector', 'Collezionista'], ['100 Coins insgesamt', '100 coins in total', '100 monete in totale'],
  ['Langstrecke', 'Long distance', 'Lunga distanza'], ['50 km insgesamt', '50 km in total', '50 km in totale'],
  ['Schallmauer', 'Sound barrier', 'Muro del suono'], ['Fahre 400 km/h', 'Drive 400 km/h', 'Guida a 400 km/h'],
  ['Flieger', 'Flyer', 'Aviatore'], ['5 Air Passes in einem Rennen', '5 air passes in one race', '5 air pass in una gara'],
  ['Zeitjäger', 'Time hunter', 'Cacciatore di tempo'], ['10 Checkpoints in einem Zeitrennen', '10 checkpoints in one time trial', '10 checkpoint in una gara a tempo'],
  ['Unaufhaltsam', 'Unstoppable', 'Inarrestabile'], ['Überlebe 90 s in Polizei-Flucht', 'Survive 90 s in police chase', 'Sopravvivi 90 s nella fuga dalla polizia'],
  ['Geisterfahrer', 'Wrong-way driver', 'Contromano'], ['20.000 Punkte mit Gegenverkehr', '20,000 points with oncoming traffic', '20.000 punti con traffico contromano'],
  ['Challenge-Profi', 'Challenge pro', 'Esperto di sfide'], ['Alle 3 Challenges in einem Rennen', 'All 3 challenges in one race', 'Tutte e 3 le sfide in una gara'],
  ['Rekordjäger', 'Record hunter', 'Cacciatore di record'], ['50.000 Punkte in einem Rennen', '50,000 points in one race', '50.000 punti in una gara'],
  ['Kettenreaktion', 'Chain reaction', 'Reazione a catena'], ['Near-Miss-Kette ×10 in der Near-Miss-Jagd', 'Near-miss chain ×10 in the near-miss hunt', 'Catena di near miss ×10 nella caccia ai near miss'],
  ['Sprint-Gold', 'Sprint gold', 'Oro nello sprint'], ['Gold im 5-km-Sprint', 'Gold in the 5 km sprint', 'Oro nello sprint da 5 km'],
  ['Adrenalin', 'Adrenaline', 'Adrenalina'], ['Überlebe 120 s im Rush', 'Survive 120 s in Rush', 'Sopravvivi 120 s in Rush'],
  ['Tagessieger', 'Daily winner', 'Vincitore del giorno'], ['Schaffe eine Tages-Challenge', 'Complete a daily challenge', 'Completa una sfida del giorno'],
  // Willkommen + Credits
  ['WILLKOMMEN', 'WELCOME', 'BENVENUTO'],
  ['WIE MÖCHTEST DU FAHREN?', 'HOW DO YOU WANT TO DRIVE?', 'COME VUOI GUIDARE?'],
  ['Wenig Reize: keine Blitze, kein Blaulicht, weniger Zeitdruck, Unfälle beenden das Rennen nie. Gemacht für reizempfindliche Spieler, z. B. mit Autismus.', 'Low stimulation: no lightning, no flashing police lights, less time pressure, crashes never end the race. Made for players with sensory sensitivities, e.g. autism.', 'Pochi stimoli: niente fulmini, niente lampeggianti, meno pressione del tempo, gli incidenti non terminano mai la gara. Pensata per giocatori con sensibilità sensoriale, ad es. autismo.'],
  ['NORMALER MODUS', 'NORMAL MODE', 'MODALITÀ NORMALE'],
  ['Volles Tempo, Polizei-Verfolgungen, Wetter und alle Effekte.', 'Full speed, police chases, weather and all effects.', 'Velocità massima, inseguimenti della polizia, meteo e tutti gli effetti.'],
  ['Du kannst das jederzeit in den Optionen ändern.', 'You can change this anytime in the options.', 'Puoi cambiarlo in qualsiasi momento nelle opzioni.'],
  ['CREDITS & LIZENZEN', 'CREDITS & LICENSES', 'CREDITI E LICENZE'],
  ['SPIEL', 'GAME', 'GIOCO'],
  ['Idee, Programmierung, Welten, Fahrzeug-Lackierungen, Musik und Sounds: Vito Porcelli', 'Concept, programming, worlds, car liveries, music and sounds: Vito Porcelli', 'Idea, programmazione, mondi, livree delle auto, musica e suoni: Vito Porcelli'],
  ['3D-AUTOMODELLE', '3D CAR MODELS', 'MODELLI 3D DELLE AUTO'],
  ['KARTENDATEN', 'MAP DATA', 'DATI CARTOGRAFICI'],
  ['SOFTWARE & SCHRIFTEN', 'SOFTWARE & FONTS', 'SOFTWARE E FONT'],
];

// Texte mit Zahlen (ganze Textzeile)
const P = [
  [/^Überhole (\d+) Autos$/, ['Overtake $1 cars', 'Sorpassa $1 auto']],
  [/^Sammle (\d+) Coins$/, ['Collect $1 coins', 'Raccogli $1 monete']],
  [/^(\d+) Near Misses in 10 s$/, ['$1 near misses in 10 s', '$1 near miss in 10 s']],
  [/^(\d+)× über ein Auto springen$/, ['Jump over a car $1×', 'Salta sopra un\'auto $1×']],
  [/^(\d+) s mit Nitro-Tempo fahren$/, ['Drive $1 s at nitro speed', 'Guida $1 s a velocità nitro']],
  [/^(\d+) km ohne Bremsen$/, ['$1 km without braking', '$1 km senza frenare']],
  [/^Entkomme der Polizei mit (★+)$/, ['Escape the police with $1', 'Sfuggi alla polizia con $1']],
  [/^Weiche (\d+) Straßensperren? aus$/, ['Dodge $1 roadblock(s)', 'Evita $1 posti di blocco']],
  [/^Überlebe (\d+) s$/, ['Survive $1 s', 'Sopravvivi $1 s']],
  [/^([\d.]+) Punkte$/, ['$1 points', '$1 punti']],
  [/^(\d+) Near Misses$/, ['$1 near misses', '$1 near miss']],
  [/^(\d+) km ohne Unfall$/, ['$1 km without crashing', '$1 km senza incidenti']],
  [/^MAP: (.*)$/, ['MAP: $1', 'MAPPA: $1']],
  [/^AUTO: (.*)$/, ['CAR: $1', 'AUTO: $1']],
  [/^⏱ CHECKPOINT (\d+)\s+\+(\d+) s$/, ['⏱ CHECKPOINT $1  +$2 s', '⏱ CHECKPOINT $1  +$2 s']],
  [/^Auto (\d+)$/, ['Car $1', 'Auto $1']],
];

const LETTER = /[A-Za-zÄÖÜäöüß]/;
const IDX = { en: 0, it: 1 };
let lang = 'de';
const exact = new Map(T.map(r => [r[0], r]));
const phrases = T.filter(r => r[0].length >= 2).sort((a, b) => b[0].length - a[0].length);

function trCore(s) {
  const k = IDX[lang];
  const e = exact.get(s); if (e) return e[k + 1];
  // Zeichen vor dem Text (✓ ✗ 🏆 …) abtrennen, damit ganze Sätze und Zahlen-Muster trotzdem passen
  const pm = s.match(/^([^A-Za-zÄÖÜäöüß\d]+)([\s\S]+)$/), pre = pm ? pm[1] : '', body = pm ? pm[2] : s;
  if (pre) { const e2 = exact.get(body); if (e2) return pre + e2[k + 1]; }
  for (const [re, out] of P) if (re.test(body)) return pre + body.replace(re, out[k]);
  // Teil-Texte (z. B. „MUSIK: AN“, „ · IN DEINER GARAGE“): bekannte Wörter/Wendungen an Wortgrenzen ersetzen
  let res = '', i = 0;
  outer: while (i < s.length) {
    if (!LETTER.test(s[i]) || (i > 0 && LETTER.test(s[i - 1]))) { res += s[i++]; continue; }
    for (const r of phrases) {
      const de = r[0];
      if (s.startsWith(de, i) && !LETTER.test(s[i + de.length] || '')) { res += r[k + 1]; i += de.length; continue outer; }
    }
    res += s[i++];
  }
  return res.replace(/ {2,}/g, ' ');
}
export function t_(s) {
  if (lang === 'de' || typeof s !== 'string' || !LETTER.test(s)) return s;
  const m = s.match(/^(\s*)([\s\S]*?)(\s*)$/);
  return m[1] + trCore(m[2]) + m[3];
}

// ---- Bildschirm übersetzen
const src = new WeakMap();   // Textknoten -> { de: Originaltext, out: zuletzt gesetzter Text }
const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'CODE']);
function doText(n) {
  const p = n.parentNode; if (!p || SKIP.has(p.nodeName) || p.closest?.('[data-no-i18n]')) return;
  const cur = n.data; let rec = src.get(n);
  if (!rec || cur !== rec.out) { rec = { de: cur, out: cur }; src.set(n, rec); }
  if (!LETTER.test(rec.de)) return;
  const want = lang === 'de' ? rec.de : t_(rec.de);
  rec.out = want; if (cur !== want) n.data = want;
}
const ATTRS = ['placeholder', 'title', 'aria-label'];
const asrc = new WeakMap();
function doAttrs(el) {
  for (const a of ATTRS) {
    if (!el.hasAttribute?.(a)) continue;
    let rec = asrc.get(el); if (!rec) asrc.set(el, rec = {});
    const cur = el.getAttribute(a), r = rec[a];
    if (!r || cur !== r.out) rec[a] = { de: cur, out: cur };
    const want = lang === 'de' ? rec[a].de : t_(rec[a].de);
    rec[a].out = want; if (cur !== want) el.setAttribute(a, want);
  }
}
function walk(root) {
  if (root.nodeType === 3) return doText(root);
  if (root.nodeType !== 1 || SKIP.has(root.nodeName)) return;
  doAttrs(root);
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  for (let n = w.nextNode(); n; n = w.nextNode()) n.nodeType === 3 ? doText(n) : doAttrs(n);
}
let obs = null;
function observe() {
  obs = new MutationObserver(list => {
    for (const m of list) {
      if (m.type === 'characterData') doText(m.target);
      else if (m.type === 'attributes') doAttrs(m.target);
      else m.addedNodes.forEach(walk);
    }
  });
  obs.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
}

export const LANG_NAMES = { de: 'DEUTSCH', en: 'ENGLISH', it: 'ITALIANO' };
export function getLang() { return lang; }
export function setLang(l) {
  if (!LANG_NAMES[l]) return;
  lang = l; try { localStorage.setItem('trv_lang', JSON.stringify(l)); } catch { }
  document.documentElement.lang = l;
  walk(document.body);
  document.querySelectorAll('[data-lang]').forEach(b => b.classList.toggle('active', b.dataset.lang === l));
}
export function initI18n() {
  let l = null; try { l = JSON.parse(localStorage.getItem('trv_lang')); } catch { }
  if (!LANG_NAMES[l]) { const n = (navigator.language || 'de').slice(0, 2).toLowerCase(); l = n === 'it' ? 'it' : n === 'de' ? 'de' : 'en'; }
  // Bestätigungsfenster (z. B. „Änderungen verwerfen?“) ebenfalls übersetzen
  const c = window.confirm.bind(window); window.confirm = m => c(t_(m));
  observe(); setLang(l);
}
