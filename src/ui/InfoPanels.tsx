/**
 * Didaktische Abschnitte: Phänomen, Modell, Gleichungen, Aufgaben,
 * Modellgrenzen, Quellen. Kurz gehalten – die Simulation bleibt im Zentrum.
 */

function Gleichung({
  formel,
  erklaerung
}: {
  formel: string;
  erklaerung: string;
}) {
  return (
    <li className="gleichung">
      <code>{formel}</code>
      <span>{erklaerung}</span>
    </li>
  );
}

export function InfoPanels() {
  return (
    <section className="infos" aria-label="Didaktische Informationen">
      <details className="card info" open>
        <summary>Phänomen: Diffusion und Osmose</summary>
        <p>
          <strong>Diffusion</strong> ist die gerichtete Ausbreitung von
          Teilchen durch zufällige Bewegung: Stoffe wandern netto von hohen zu
          niedrigen Konzentrationen, bis sich alles ausgeglichen hat.
        </p>
        <p>
          <strong>Osmose</strong> ist die Diffusion von <em>Wasser</em> durch
          eine semipermeable Membran: Wasser strömt netto dorthin, wo
          gelöste Teilchen konzentrierter sind. Eine Lösung mit höheren
          Konzentration als die Zelle wirkt <em>hyperton</em> (Zelle
          schrumpft), gleiche Konzentration heißt <em>isotonisch</em> (kein
          Nettofluss), niedrigere Konzentration <em>hypoton</em> (Zelle
          schwellet).
        </p>
        <p>
          Entscheidend ist die <strong>Permeabilität</strong>: Kleine polare
          Moleküle wie Harnstoff können viele Membranen passieren und sind
          deshalb auf Dauer kaum osmotisch wirksam; große oder unpolare
          Stoffe bleiben ausgeschlossen und erzeugen den osmotischen Druck.
        </p>
      </details>

      <details className="card info">
        <summary>So funktioniert das Modell</summary>
        <p>
          Zwei perfekt durchmischte Kompartimente (je 1,00 mL – makroskopischer
          Maßstab wie ein Dialyseschlauch-Experiment) werden durch eine
          semipermeable Membran getrennt. Das Modell rechnet mit{' '}
          <strong>fixen Zeitschritten</strong> (0,02 s) und einem
          Mittelpunkt-Verfahren (RK2); die Bildwiederholrate des Browsers
          beeinflusst das Ergebnis nicht. Der Zeitfaktor (0,25×–8×) beschleunigt
          bzw. bremst nur die Simulation.
        </p>
        <p>
          <strong>Modellstufen:</strong>{' '}
          <span className="badge badge-theorie">Theorie</span> Gleichungen wie
          π = c·R·T sind etablierte Naturgesetze.{' '}
          <span className="badge badge-modell">Modellparameter</span> Lp, P und
          κ sind begründete, kalibrierte Annahmen (siehe docs/MODELL.md).{' '}
          <span className="badge badge-illustrativ">Illustrativ</span> Teilchen
          im Bild sind ein Maßstabsmodell; ihre Häufigkeit, die Membran zu
          passieren, folgt den berechneten Flüssen.
        </p>
      </details>

      <details className="card info">
        <summary>Gleichungen und Symbole</summary>
        <ul className="gleichungen">
          <Gleichung
            formel="π = c · R · T"
            erklaerung="van 't Hoff: osmotischer Druck π [Pa] aus Konzentration c [mol/m³], Gaskonstante R = 8,314 J/(mol·K), Temperatur T [K]."
          />
          <Gleichung
            formel="Jv = Lp · A · (Δπ − Δp)"
            erklaerung="Wasservolumenfluss Jv [m³/s] durch die Membran; Lp [m/(Pa·s)] hydraulische Leitfähigkeit, A [m²] Membranfläche, Δπ Differenz osmotischer Drucke, Δp elastische Membranspannung (Turgor-Analogon)."
          />
          <Gleichung
            formel="Δp = κ · max(0, (V − V₀)/V₀)"
            erklaerung="elastischer Gegendruck ab Dehnung; κ [Pa] Modellparameter. Bei Schrumpfung (V < V₀) gilt Δp = 0."
          />
          <Gleichung
            formel="Js = P · A · (c_a − c_z)"
            erklaerung="Stofffluss Js [mol/s] (Fick-Typ, membrandintegriert); P [m/s] Permeabilität – 0 bei undurchlässiger Membran. Hintergrund: J = −D·(dc/dx)."
          />
        </ul>
        <p className="hinweis">
          Intern wird durchgängig SI gerechnet (m³, mol, Pa, K); die Anzeige
          rechnet nur um (mL, mmol/L, kPa, °C).
        </p>
      </details>

      <details className="card info">
        <summary>Experimentieraufgaben</summary>
        <ol className="aufgaben">
          <li>
            <strong>Isotonie prüfen:</strong> Stellen Sie beide Seiten auf
            300 mmol/L und starten Sie. Warum bleibt das Volumen unverändert,
            obwohl Wassermoleküle weiterwandern?
          </li>
          <li>
            <strong>Schwellen vorher sagen:</strong> Starten Sie „Hypoton“.
            Schätzen Sie zuerst, wie stark die Zelle schwellet, und
            vergleichen Sie mit Diagramm und Referenzkreis V₀. Welcher
            Zusammenhang gilt im Gleichgewicht zwischen Δπ und Membranspannung?
          </li>
          <li>
            <strong>Zwei Phasen:</strong> Fahren Sie mit dem Preset „Permeabler
            Stoff“ fort. Beschreiben Sie den Verlauf von Volumen und
            Konzentrationen. Warum klingt die Osmose ab, und welche reale
            Substanz verhält sich so?
          </li>
          <li>
            <strong>Temperatur-Test:</strong> Erhöhen Sie bei laufendem
            hypotonem Experiment die Temperatur von 25 °C auf 45 °C.
            Überprüfen Sie mit π = c·R·T, um wie viel der osmotische
            Druck sofort springen muss (Verhältnis der absoluten Temperaturen).
          </li>
        </ol>
      </details>

      <details className="card info">
        <summary>Modellgrenzen (wichtig für die Interpretation)</summary>
        <ul className="grenzen">
          <li>
            Kompartimente sind <strong>perfekt durchmischt</strong> – es gibt
            keine räumlichen Konzentrationsgradienten innerhalb von Zelle oder
            Außenmedium.
          </li>
          <li>
            Die elastische Membranspannung Δp ist ein <strong>Analogon</strong>{' '}
            zum Turgor-Druck einer pflanzlichen Zellwand. Echte tierische Zellen
            würden bei starker Aufquellung bersten; die Lyse ist hier eine harte
            Modellgrenze (1,6 × V₀).
          </li>
          <li>
            Die Temperatur wirkt nur über π = c·R·T; eine{' '}
            <strong>Temperaturabhängigkeit von Permeabilität und Viskosität</strong>{' '}
            ist nicht modelliert.
          </li>
          <li>
            Der gelöste Stoff ist ein <strong>Nicht-Elektrolyt</strong>{' '}
            (keine Dissoziation): Osmolarität = Konzentration. Keine Ladungen,
            kein Donnan-Gleichgewicht, kein aktiver Transport.
          </li>
          <li>
            <strong>Teilchen im Bild sind illustrativ</strong> (Maßstabsmodell):
            ihre Anzahl ist keine reale Molekülzahl; Flusspfeile und
            Membranwechselwirkungen sind an die berechneten Flüsse gekoppelt,
            aber nicht als Einmoleküle gerechnet.
          </li>
          <li>
            Das System ist <strong>makroskopisch</strong> (1 mL Kompartimente,
            10 cm² Membranfläche) und für sichtbare Zeitskalen kalibriert –
            nicht als Maßstab für eine Einzelzelle gedacht.
          </li>
          <li>
            Schrumpfgrenze (0,15 mL) und Lyse sind <strong>numerische
            Schutzgrenzen</strong> des Modells, keine gemessenen Zellgrenzen.
          </li>
        </ul>
      </details>

      <details className="card info">
        <summary>Quellen</summary>
        <ul className="quellen">
          <li>
            Gaskonstante R = 8,314462618 J/(mol·K): CODATA-Empfehlungen 2018
            (National Institute of Standards and Technology).
          </li>
          <li>
            Plasmaosmolalität 275–300 mOsm/kg (Referenzbereich Erwachsener):{' '}
            <a
              href="https://flexikon.doccheck.com/de/Plasmaosmolalit%C3%A4t"
              rel="noreferrer"
            >
              DocCheck Flexikon: Plasmaosmolalität
            </a>
            .
          </li>
          <li>
            Membranpermeabilität: lipiddoppelschichtdurchlässig für kleine
            ungeladene Moleküle (H₂O, Harnstoff, Ethanol), kaum für Ionen und
            größere polare Moleküle:{' '}
            <a
              href="https://link.springer.com/chapter/10.1007/978-3-662-46430-4_26"
              rel="noreferrer"
            >
              Springer: Stoffaustausch durch Membranen
            </a>
            .
          </li>
          <li>
            Fick'sche Diffusionsgesetze: A. Fick, „Über Diffusion“, Annalen der
            Physik und Chemie 94 (1855) 59–76 (klassisches Gesetz).
          </li>
          <li>
            van 't Hoff'sche Osmosegesetze (π = c·R·T): J. H. van 't Hoff,
            „Etudes de dynamique chimique“ (1884) bzw. Arbeiten zur osmotischen
            Drucktheorie (klassisches Gesetz).
          </li>
          <li>
            Molare Masse Wasser 18,015 g/mol: Standard-Atomgewichte (CIAAW/IUPAC).
          </li>
        </ul>
        <p className="hinweis">
          Alle Modellparameter (Lp, P, κ, Geometrie) sind in docs/MODELL.md mit
          Kategorie, Begründung und Sensitivität dokumentiert.
        </p>
      </details>
    </section>
  );
}