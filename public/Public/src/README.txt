HOCHZEITSSEITE REBECCA & EDUARD – CLOUDFLARE WORKERS + D1

WICHTIG:
- Noch NICHT öffentlich oder produktiv. Erst nach Einrichtung der D1-Datenbank und Admin-Secrets deployen.
- Das Foto ist als public/hochzeitsfoto.jpg vorgesehen. Bitte euer freigegebenes Originalfoto dort mit genau diesem Namen ablegen.
- Die Datenschutzseite muss vor Veröffentlichung mit euren echten Kontaktdaten und Angaben zur Datenverarbeitung ergänzt werden. Dieses Paket ist ein technischer Startpunkt, keine Rechtsberatung.

DATEIEN:
- public/index.html: öffentliche Einladung und RSVP-Formular
- public/admin.html: Admin-Oberfläche unter /admin
- src/index.js: Worker-API und geschützter Admin-Zugang
- schema.sql: Datenbanktabelle
- wrangler.toml: Cloudflare-Konfiguration

VORBEREITUNG:
1. In Cloudflare unter Storage & Databases > D1 SQL Database eine Datenbank anlegen, Name: hochzeit-rueckmeldungen.
2. Die Database ID in wrangler.toml bei database_id eintragen.
3. In der D1-Konsole den Inhalt von schema.sql ausführen.
4. Im Worker unter Settings > Variables and Secrets zwei Secrets anlegen:
   ADMIN_PASSWORD = ein starkes, nur euch bekanntes Passwort
   SESSION_SECRET = eine lange zufällige Zeichenfolge (mindestens 32 zufällige Zeichen)
5. Repository-Inhalte in GitHub hochladen und Commit auf main erstellen.
6. Erst danach in Cloudflare deployen. Bei einem Build/Deploy-Fehler nicht mehrfach blind deployen, sondern Fehlermeldung prüfen.

CLOUDFLARE:
- Projektart: Worker (nicht Pages), weil das Dashboard npx wrangler deploy als Deploy command zeigt.
- Build command: leer
- Deploy command: npx wrangler deploy
- Preview command: kann leer bleiben.
- Die Assets werden aus ./public ausgeliefert.

ADMIN:
- Nach erfolgreichem Deploy: https://DEINE-DOMAIN/admin
- Login mit ADMIN_PASSWORD.
- Gäste können nur Rückmeldungen absenden. Es gibt keine öffentliche Lesefunktion.
