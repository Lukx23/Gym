# Hantel & Teller – Einrichtung

Einmalig, ca. 20 Minuten. Alles ist kostenlos, du brauchst keine Kreditkarte.

## 1. Firebase (console.firebase.google.com → Projekt „Gym-Tracking“)

**Anmeldung**
1. Links **Sicherheit → Authentication → Jetzt starten**.
2. Reiter **Anmeldemethode**: **Google** aktivieren (Support-E-Mail wählen → Speichern).
3. Dann **E-Mail-Adresse/Passwort** aktivieren (nur den ersten Schalter) → Speichern.
4. Reiter **Einstellungen → Autorisierte Domains → Domain hinzufügen**: `DEINNAME.github.io`
   (DEINNAME = dein GitHub-Benutzername, kleingeschrieben).

**Datenbank**
1. Links **Datenbanken und Speicher → Firestore → Datenbank erstellen**.
2. Standort **europe-west3 (Frankfurt)**, **Produktionsmodus** → Erstellen.
3. Reiter **Regeln**: alles löschen, den Inhalt der Datei `firestore.rules` einfügen → **Veröffentlichen**.

## 2. GitHub

1. Auf github.com oben rechts **+ → New repository**.
   Name: `gym`, **Public**, sonst nichts anhaken → **Create repository**.
2. Den Code lädt Claude hoch (Git muss installiert sein).
3. Im Repository **Settings → Pages**: Source **Deploy from a branch**, Branch **main**, Ordner **/ (root)** → Save.
   Nach 1–2 Minuten ist die App unter `https://DEINNAME.github.io/gym/` erreichbar.

## 3. Push-Erinnerungen (geheimer Schlüssel – nur du!)

1. Firebase: Zahnrad **Einstellungen → Projekteinstellungen → Dienstkonten → Neuen privaten Schlüssel generieren**.
   Es wird eine `.json`-Datei heruntergeladen. **Nicht weitergeben, nicht in den Chat kopieren.**
2. GitHub-Repository: **Settings → Secrets and variables → Actions → New repository secret**.
   Name: `FIREBASE_SERVICE_ACCOUNT`, Wert: den kompletten Inhalt der `.json`-Datei → Add secret.
3. Danach die `.json`-Datei vom PC löschen.
4. Test: Reiter **Actions → Erinnerungen → Run workflow**. Grüner Haken = läuft.

## 4. Aufs Handy

- **iPhone:** Adresse in **Safari** öffnen → **Teilen** → **Zum Home-Bildschirm**. App vom Homescreen öffnen,
  mit E-Mail anmelden, dann oben rechts die **Glocke** → **Benachrichtigungen erlauben**.
- **Android:** Adresse in **Chrome** öffnen → Menü **⋮ → App installieren**. Anmelden, Glocke → erlauben.
- **PC:** Adresse in Chrome/Edge öffnen und gleich anmelden. Fertig.

## Was wo liegt

| Datei | Zweck |
|---|---|
| `index.html`, `app.css`, `app.js` | die App |
| `config.js` | öffentliche Firebase-Werte |
| `sw.js` | Offline-Modus und Push-Empfang |
| `firestore.rules` | Datenschutz: jede Person sieht nur ihre eigenen Daten |
| `.github/workflows/reminders.yml` | schickt alle 15 Minuten fällige Erinnerungen |
| `hantel-und-teller.html` | alte Claude-Version (wird nicht hochgeladen) |
