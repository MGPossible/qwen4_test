# Diffusion & Osmose an Biomembranen

Interaktive Web-Simulation für den Biologie-/Chemie-Unterricht (Sekundarstufe II):
Lernende untersuchen, wie eine semipermeable Membran Wasser durch Osmose und
gelöste Stoffe durch Diffusion transportiert – und wie sich Zellvolumen,
Konzentrationen und treibende Kräfte (osmotischer Druck, Membranspannung)
über die Zeit entwickeln. Vier Schulversuch-Presets (hypoton, isoton,
hyperton, permeabler Stoff) plus frei einstellbare Startkonzentrationen,
Temperatur und Membran-Permeabilität.

**Direkt ausprobieren (lokal):** Projektordner mit Node.js öffnen und
`npm install` und danach `npm run dev` (siehe Abschnitt „Lokale Entwicklung").

## Veröffentlichung auf GitHub Pages – ohne Terminal

1. **Repository anlegen:** Öffne [github.com](https://github.com), wähle
   „New repository", gib einen Namen ein (z. B. `diffusion-osmose`) und wähle
   – sofern keine andere Sichtbarkeitsvorgabe besteht – „Public".
2. **Dateien hochladen:** Wähle „Add file → Upload files" und ziehe alle
   Projektdateien und -Ordner hinein. Lege `.github/workflows/deploy.yml`
   bei Bedarf separat über „Add file → Create new file" an: Als Dateinamen
   exakt `.github/workflows/deploy.yml` eingeben, den vollständigen Dateiinhalt
   einfügen und „Commit changes" anklicken.
3. **GitHub Pages aktivieren:** Öffne „Settings → Pages → Build and
   deployment → Source" und wähle „GitHub Actions".
4. **Veröffentlichung starten:** Öffne „Actions". Warte, bis der Workflow
   erfolgreich abgeschlossen ist. Falls kein Lauf gestartet wurde, wähle
   „Actions → Deploy → Run workflow".
5. **Simulation öffnen:** Die Adresse findest du unter „Settings → Pages".
   Sie hat häufig die Form `https://BENUTZERNAME.github.io/REPOSITORYNAME/`.

## Bedienung

- **Start/Pause:** oben rechts; **Zurücksetzen:** setzt Volumen, Konzentrationen
  und Diagramme auf den eingestellten Startzustand zurück.
- **Tempo:** 0,5× bis 8× Simulationsgeschwindigkeit (beeinflusst nur die
  Darstellungszeit, nicht das Modell).
- **Presets:** Hypoton / Isoton / Hyperton / Permeabler Stoff – setzen alle
  Startbedingungen synchron und erklären den Versuchsaufbau.
- **Startkonzentrationen** (Zelle, Außenmedium): wirksam ab dem nächsten
  Zurücksetzen, damit ein laufender Versuch nicht unvermittelt umgebaut wird.
- **Temperatur** und **Membran-Permeabilität**: sofort wirksam.
- **Darstellungsebenen:** Wasserteilchen, gelöste Stoffe, Flusspfeile und
  Referenzkreis V₀ einzeln ein-/ausschaltbar.
- **Messwerte:** Zeit, Zellvolumen (mL und % V₀), Osmolaritäten,
  osmotische Druckdifferenz Δπ, Membranspannung Δp, Wasser- und Stofffluss
  (mit Fließrichtung als Text – nicht nur Farbe).
- **Diagramme:** Zellvolumen und Konzentrationen über der Zeit; der Marker
  lässt sich mit Maus, Touch oder Tastatur (Pfeiltasten, Home/Ende) verschieben.

### Experimentieraufgaben (Vorschläge)

1. Isotonie prüfen: beide Seiten 300 mmol/L – warum bleibt das Volumen
   unverändert, obwohl Wassermoleküle weiterwandern?
2. Schwellen vorhersagen (hypotoner Start) und mit Diagramm + Referenzkreis
   vergleichen; Zusammenhang zwischen Δπ und Membranspannung im Gleichgewicht
   bestimmen.
3. Preset „Permeabler Stoff": zwei Phasen beschreiben; warum klingt die
   Osmose ab?
4. Temperatursprung 25 °C → 45 °C und Sprung des osmotischen Drucks mit
   π = c·R·T kontrollieren.

## Wissenschaftliche Grundlagen

Zwei-Kompartiment-Modell (perfekt durchmischt) mit zwei Transportprozessen:

- **Osmose:** Jv = Lp·A·(Δπ − Δp) mit van 't Hoff π = c·R·T und elastischem
  Gegendruck Δp = κ·max(0, (V−V₀)/V₀) (Turgor-Analogon).
- **Diffusion:** Js = P·A·(c_a − c_z) (Fick-Typ, membrandintegriert);
  P = 0 bei undurchlässiger Membran.

Ausführliche Herleitung, alle Parameter mit Kategorie (Theorie/Konstante,
Modellparameter, didaktischer Maßstab, illustrativ), Sensitivität und
Validierung: **[docs/MODELL.md](docs/MODELL.md)**.

## Modellannahmen und Grenzen (Kurzfassung)

- Kompartimente perfekt durchmischt (keine räumlichen Gradienten).
- Elastische Membranspannung ist ein Analogon zum Turgor; echte tierische
  Zellen würden bei starker Aufquellung lyseren (Lyse = harte Modellgrenze
  bei 1,6 × V₀, Schrumpfgrenze bei 0,15 mL).
- Temperatur wirkt nur über π = c·R·T (keine T-Abhängigkeit von
  Permeabilität/Viskosität).
- Nicht-Elektrolyt (keine Dissoziation, keine Ladung, kein Donnan, kein
  aktiver Transport).
- Teilchen im Bild sind ein illustratives Maßstabsmodell; Flüsse und
  diagrammwerte stammen ausschließlich aus dem rechnerischen Modell.
- System ist makroskopisch (1 mL, 10 cm² Membran) und für sichtbare
  Zeitskalen kalibriert.

## Technologien

TypeScript, React 18, Vite 5, CSS (kein UI-Framework), Canvas 2D
(Experimentierfeld), SVG (Diagramme), Vitest (Modelltests). Keine
Laufzeit-CDNs, keine externen APIs, keine Tracking-Dienste.

## Projektstruktur

```text
├── .github/workflows/deploy.yml   GitHub-Pages-Deployment
├── index.html                     Vite-Einstiegspunkt
├── package.json
├── tsconfig.json
├── vite.config.ts                 base './' für Unterpfad-Deployment
├── docs/MODELL.md                 Modell-, Quellen- und Validierungsdoku
└── src/
    ├── main.tsx, App.tsx, styles.css
    ├── simulation/                reine Berechnung (kein UI)
    │   ├── model.ts               Zustand, Gleichungen, Presets
    │   ├── engine.ts              fixer Zeitschritt, Historie
    │   ├── units.ts               SI-Konstanten, Umrechnung, Formatierung
    │   ├── model.test.ts          fachliche Modelltests
    │   └── engine.test.ts         Engine-Tests
    ├── render/                    Canvas-Zeichnung (liest nur Zustand)
    │   ├── scene.ts
    │   └── palette.ts
    └── ui/                        Controls, Readouts, Charts, InfoPanels
```

## Fehlerhilfe

| Meldung / Problem | Ursache | Lösung |
|---|---|---|
| Seite zeigt 404 | Pages-Quelle nicht auf „GitHub Actions" | Settings → Pages öffnen und Source ändern |
| Workflow startet nicht | `deploy.yml` liegt nicht exakt unter `.github/workflows/` oder Branch stimmt nicht | Dateipfad/Branch prüfen und Workflow manuell starten |
| Build-Schritt ist rot | Fehler im Build oder bei Abhängigkeiten | Actions-Log öffnen und Fehlermeldung an die KI/Entwicklung weitergeben |
| Typprüfung oder Tests sind gelb | Ein nicht blockierender Prüfschritt meldet eine Warnung | Log öffnen; Warnung nicht als bestanden behandeln |
| 403 / „Resource not accessible by integration" | Pages-Einstellungen oder Berechtigungen passen nicht | Pages-Quelle, Workflow-Berechtigungen und Repository-Sichtbarkeit prüfen |
| Weiße Seite | Asset-Pfad, JavaScript-Fehler oder Cache | Browserkonsole prüfen und mit Strg+F5 neu laden |

## Wissenschaftliche Dokumentation und Quellen

- Modell, Gleichungen, Parameterherkunft: `docs/MODELL.md`
- Validierung: 22 automatisierte Tests (`npm test`), u. a. isotroker
  Analytik-Referenzfall, Erhaltungssätze, van 't-Hoff-Gleichgewichtsbeziehung,
  Schrittweitenunabhängigkeit, Lyse-/Schrumpfgrenzen.
- Gaskonstante R: CODATA-Empfehlungen 2018 (NIST).
- Plasmaosmolalität 275–300 mOsm/kg:
  [DocCheck Flexikon: Plasmaosmolalität](https://flexikon.doccheck.com/de/Plasmaosmolalit%C3%A4t).
- Membranpermeabilität (Harnstoff u. a.):
  [Springer: Stoffaustausch durch Membranen](https://link.springer.com/chapter/10.1007/978-3-662-46430-4_26).
- Fick (1855) und van 't Hoff (1884): klassische Gesetze der Diffusion
  bzw. osmotischen Drucktheorie.

## Lokale Entwicklung (optional)

Nur für Personen mit Node.js und npm:

```bash
npm install
npm run dev        # Entwicklungsserver
npm run typecheck  # TypeScript-Prüfung
npm test           # Modelltests (Vitest)
npm run build      # Produktionsbuild nach dist/
npm run preview    # Build lokal testen
```