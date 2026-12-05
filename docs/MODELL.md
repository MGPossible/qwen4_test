# Modelldokumentation: Diffusion & Osmose an Biomembranen

Diese Datei dokumentiert das Simulationsmodell vollständig: Systemgrenzen,
Gleichungen, jede benutzte Zahl mit ihrer Herkunftskategorie, das
numerische Verfahren, die Validierung und die Modellgrenzen.

Kategorien (siehe Skill-Vorgaben):

- **Theorie/Konstante** – aus anerkannter Fachliteratur oder institutioneller Referenz
- **Modellparameter** – begründete Annahme/Kalibrierung (mit Sensitivität)
- **Didaktischer Maßstab** – gewählte Geometrie/Größenordnung für den Unterricht
- **Illustrativ** – rein visuell, ohne physikalische Messbedeutung

---

## 1. System und Systemgrenzen

Zwei perfekt durchmischte Kompartimente mit konstantem Gesamtvolumen
V_ges = 2,00 mL, getrennt durch eine semipermeable Membran:

| Kompartiment | Inhalt | Zustandsgrößen |
|---|---|---|
| Zelle | Wasser + gelöster Stoff (Nicht-Elektrolyt) | V_z [m³], n_z [mol] |
| Außenmedium | Wasser + ggf. derselbe Stoff | V_a = V_ges − V_z, n_a [mol] |

- Der gelöste Stoff dissoziiert nicht (Osmolarität = Konzentration).
- Wasser ist die einzige Komponente ausschließlich über den Wasserfluss veränderlich
   (der gelöste Stoff passiert die Membran nur im permeablen Modus).
- Die Membran ist für Wasser immer durchlässig; für den gelösten Stoff
  wahlweise undurchlässig (P = 0) oder permeabel (P > 0).

## 2. Gleichungen

**Osmotischer Druck (van 't Hoff; Theorie/Konstante):**

```text
π = c · R · T        [Pa],  c [mol/m³], R = 8,314462618 J/(mol·K), T [K]
```

**Wasservolumenfluss (zelluläres Osmosemodell; Theorie + Modellparameter):**

```text
Jv = Lp · A · (Δπ − Δp)        [m³/s],  Jv > 0 = in die Zelle
Δπ = π_zelle − π_außen
Δp = κ · max(0, (V_z − V₀)/V₀)  elastischer Gegendruck (Turgor-Analogon)
```

**Stofffluss (Fick-Typ, membrandintegriert; Theorie + Modellparameter):**

```text
Js = P · A · (c_a − c_z)        [mol/s],  Js > 0 = in die Zelle
P = 0 (undurchlässig) bzw. P_stoff (permeabel)
```

Hintergrund: Das Ficksche Gesetz J = −D·(dc/dx) wird für eine dünne Membran
als Proportionalität zum Konzentrationsunterschied zusammengefasst
(P = Permeabilitätskoeffizient). Das ist die in der Schul- und
Zellphysiologielehre übliche Makroskopisierung.

**Zustandsdifferentialgleichungen:**

```text
dV_z/dt = Jv
dn_z/dt = Js,  dn_a/dt = −Js,  V_a = V_ges − V_z
```

Damit sind Wassererhaltung (V_z + V_a = const) und Stoffererhaltung
(n_z + n_a = const) strukturell exakt erhalten.

## 3. Parameter- und Quellentabelle

| Größe | Wert | Einheit | Herkunft | Status |
|---|---|---|---|---|
| Gaskonstante R | 8,314462618 | J/(mol·K) | CODATA-Empfehlungen 2018 (NIST) | Theorie/Konstante |
| Molare Masse Wasser | 18,015 | g/mol | Standard-Atomgewichte (CIAAW/IUPAC) | Theorie/Konstante |
| Dichte Wasser (25 °C) | 997 | kg/m³ | Referenzwert (Lehrbuch) | Theorie/Konstante |
| Molares Volumen Wasser | ≈ 1,807·10⁻⁵ | m³/mol | aus den beiden Zeilen oben | Theorie abgeleitet |
| Physiologischer Osmolaritätsbereich | ≈ 275–300 | mOsm/kg | Laboreferenz (DocCheck Flexikon: Plasmaosmolalität) | Referenzbereich |
| V₀ = 1,00 mL, V_ges = 2,00 mL | 1,0·10⁻⁶ / 2,0·10⁻⁶ | m³ | gewählte Geometrie (Dialyseschlauch-maßstab) | Didaktischer Maßstab |
| Membranfläche A | 10 | cm² | gewählte Geometrie | Didaktischer Maßstab |
| Hydraulische Leitfähigkeit Lp | 1,2·10⁻¹¹ | m/(Pa·s) | Kalibrierung: Gleichgewicht in ~1–2 min sichtbar; Größenordnung echter Zellmembranen (10⁻¹¹–10⁻¹²) | Modellparameter |
| Permeabilität P_stoff | 1,0·10⁻⁵ | m/s | Kalibrierung: Tauschzeit ~1 min; Größenordnung kleiner polare Moleküle durch Dialysenmembranen | Modellparameter |
| Elastischer Widerstand κ | 1,0·10⁶ | Pa | Kalibrierung: ε_eq ≈ +50 % bei 300 mmol/L; Analogon Zellwand-Turgor | Modellparameter (Annahme) |
| Lyse-Schwelle 1,6·V₀ | 1,6·10⁻⁶ | m³ | Analogon onkotische Hämolysis (~1,5× Volumen) | Modellgrenze |
| Schrumpfgrenze 0,15·V₀ | 1,5·10⁻⁷ | m³ | numerische Schutzgrenze gegen V → 0 | Modellgrenze |
| Startkonzentrationen 300 / 600 mmol/L | — | mmol/L |presetsnahe Schulwerte; 300 ≈ physiologischer Bereich | Modellparameter/Didaktik |
| Temperaturbereich 5–45 °C | — | °C | classroomüblich, flüssiges Wasser | Didaktischer Maßstab |
| Teilchenzahlen im Canvas (300 Wasser, ≤ 48 Stoff) | — | Stück | Darstellungsmodel | Illustrativ |
| Brownsche Geschwindigkeit ∝ √T | — | px/s | rein visuelle Bewegung | Illustrativ |

**Sensitivität der Modellparameter:**

- Lp·A: bestimmt nur die Gleichgewichtserreichungszeit (τ ≈ V₀/(Lp·A·κ)),
  nicht das Endvolumen. Der Endzustand ist unabhängig von Lp.
- P_stoff: bestimmt nur die Diffusionsgeschwindigkeit; das Langzeitend
  (c_zelle = c_außen) ist unabhängig von P.
- κ: bestimmt das Gleichgewichtsvolumen (ε(1+ε) = R·T·c₀/κ bei hypotonem
  Start). κ ist die physikalisch unsicherste Größe und bewusst als
  Modellannahme ausgewiesen.

## 4. Numerisches Verfahren

- Fixer Zeitschritt **dt = 0,02 s** (Simulationszeit), Mittelpunkt-Verfahren
  (RK2) – das System ist nicht steif (Zeitschritt ≪ lokale Zeitkonstanten;
  lokale Zeitkonstanten ~40–90 s; RK2-Fehler je Schritt vernachlässigbar).
- **Zeitakkumulator** in der Engine: `requestAnimationFrame` liefert nur
  Echtzeit; pro Frame werden so viele fixe Schritte nachgerechnet, wie dem
  Zeitfaktor (0,25×–8×) entsprechen. Nach Tab-Wechseln wird die aufgelaufene
  Echtzeit auf 0,25 s begrenzt.
- Ergebnis ist damit unabhängig von Bildwiederholrate und Zeitfaktor
  (per Test geprüft: `engine.test.ts`).
- Harte Schutzregeln: Lyse (V ≥ 1,6·V₀ → alle Flüsse 0), Schrumpfgrenze
  (V ≤ 0,15·V₀ → kein Wasserfluss mehr heraus), NaN-Überwachung im Schritt.

## 5. Validierung (ausgeführt mit `npm test`, 22 Tests)

| Test | Erwartung | Begründung |
|---|---|---|
| Isotoner Start (300/300) | Jv = 0, V bleibt V₀ | analytischer Referenzfall |
| Hypoton | V monoton wachsend, unter Lyse-Schwelle | monotone Osmose-Dynamik |
| Hyperton | V monoton fallend, c_z → c_a | Gleichgewicht ohne Stofffluss |
| Elastisches Gleichgewicht | R·T·Δc = κ·ε (1 %-Toleranz) + analytische ε-Formel | van 't Hoff + Feder |
| Permeabler Stoff | c_zelle → c_außen, Flüsse → 0 | Diffusionsangleich |
| Undurchlässige Membran | Js = 0 exakt | Definition P = 0 |
| Wassererhaltung | V_z + V_a = V_ges (1e-15) | strukturell exakt |
| Stoffererhaltung | n_z + n_a = const (1e-15) | strukturell exakt |
| Temperatur | Δπ(45 °C)/Δπ(5 °C) = T_ratio | π = c·R·T |
| Schrittweitenunabhängigkeit | dt 0,02 vs 0,005: < 0,5 % Abweichung | RK2-Konvergenz |
| Lyse (600 mmol/L in Wasser) | lyse-Flag, V = Schwelle, keine NaNs | Modellgrenze |
| Schrumpfgrenze (leere Zelle, 600 außen) | V = Minimum, keine negativen n | Schutzgrenze |
| Extremparameter-Kombinationen | alle Zustände endlich | Numerik-Schutz |
| Engine: Zeitfaktor 1 vs 4 | identischer Zustand nach gleicher Simulationszeit | deterministisch |
| Engine: Tab-Wechsel (60 s Lücke) | Simulationszeit ≤ 0,25 s | Begrenzung |
| Engine: Reset | Zustand exakt wie Anfang, Historie 1 Punkt | Determinismus |

## 6. Modellgrenzen (im UI unter Details „Modellgrenzen")

1. Perfekt durchmischte Kompartimente – keine räumlichen Gradienten,
   keine Strömungen, keine Schichtung.
2. Δp ist ein elastisches Analogon (Turgor). Tierische Zellen ohne Zellwand
   würden bei starker Aufquellung lyseren; die Lyse ist hier eine harte
   Schwelle, kein mechanisches Bruchmodell.
3. Temperatur wirkt nur über π = c·R·T. Die Temperaturabhängigkeit von
   Permeabilität, Viskosität und Diffusionskoeffizient ist nicht modelliert
   (die Teilchenbewegung im Bild skaliert visualisierend mit √T).
4. Nicht-Elektrolyt: keine Dissoziation (NaCl hätte den Faktor 2), keine
   Ladung, kein Donnan-Gleichgewicht, kein aktiver Transport, keine
   Kanalprotein-Regulation.
5. Keine Hydrostatik/Höhenunterschiede, keine Kräfte außer der elastischen
   Membranspannung.
6. Makroskopischer Maßstab (1 mL, 10 cm²): Zeitkonstanten sind für
   Sichtbarkeit kalibriert und nicht auf Einzelzellenvolumina übertragbar.
7. Canvas-Teilchen sind illustrativ (Maßstabsmodell); ihre Membranwechsel-
   häufigkeit folgt den berechneten Flüssen, ist aber keine Molekulardynamik.
8. Schrumpfgrenze und Lyse sind numerische Schutzgrenzen, keine
   gemessenen Zellgrenzen.

## 7. Quellen

- CODATA 2018 Recommended Values (National Institute of Standards and
  Technology): Gaskonstante R.
- CIAAW/IUPAC Standard-Atomgewichte: Molare Massen.
- DocCheck Flexikon, „Plasmaosmolalität": Referenzbereich 275–300 mOsm/kg
  (Erwachsene), https://flexikon.doccheck.com/de/Plasmaosmolalität.
- Springer (978-3-662-46430-4), Kap. 26 „Stoffaustausch durch Membranen":
  Permeabilität lipiddoppelschichtfür kleine ungeladene Moleküle
  (H₂O, Harnstoff, Ethanol), kaum für Ionen/größere polare Moleküle,
  https://link.springer.com/chapter/10.1007/978-3-662-46430-4_26.
- A. Fick, „Über Diffusion", Ann. Phys. Chem. 94 (1855) 59–76.
- J. H. van 't Hoff, „Etudes de dynamique chimique" (1884) – osmotische
  Drucktheorie.