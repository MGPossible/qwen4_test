/**
 * Messwertkarten. Alle Werte stammen aus demselben Engine-Snapshot wie
 * Diagramm und Statusanzeige (keine parallelen Formeln).
 * Formatierung ausschließlich über formatDE / units.ts.
 */
import { KONSTANTEN } from '../simulation/model';
import {
  formatDE,
  m3ToMl,
  m3sToUlmIn,
  molSToMmolMin,
  paTokpa
} from '../simulation/units';

export interface Snapshot {
  t: number;
  Vz: number;
  cz: number;
  ca: number;
  dPi: number;
  tension: number;
  Jv: number;
  Js: number;
  dehnung: number;
  status: 'laeuft' | 'gleichgewicht' | 'lyse';
  lyse: boolean;
  kollabiert: boolean;
}

interface Props {
  snap: Snapshot;
}

function richtungText(wert: number, positiveBedeutung: string, negativBedeutung: string): string {
  if (Math.abs(wert) < 1e-13) {
    return '— kein Nettofluss';
  }
  return wert > 0 ? `→ ${positiveBedeutung}` : `← ${negativBedeutung}`;
}

export function Readouts({ snap }: Props) {
  const volumenMl = m3ToMl(snap.Vz);
  const volumenProzent = (snap.Vz / KONSTANTEN.V0) * 100;

  return (
    <section className="readouts" aria-label="Messwerte">
      <div className="messwert">
        <div className="name">Zeit (Simulation)</div>
        <div className="wert">{formatDE(snap.t, 1)}&nbsp;s</div>
        <div className="einzel">Simulationszeit – Tempo oben einstellbar</div>
      </div>
      <div className="messwert">
        <div className="name">Zellvolumen</div>
        <div className="wert">{formatDE(volumenMl, 3)}&nbsp;mL</div>
        <div className="einzel">{formatDE(volumenProzent, 0)} % des Startvolumens V₀</div>
      </div>
      <div className="messwert">
        <div className="name">Osmolarität Zelle</div>
        <div className="wert">{formatDE(snap.cz, 0)}&nbsp;mmol/L</div>
        <div className="einzel">= {formatDE(snap.cz, 0)}&nbsp;mOsm/L (Nicht-Elektrolyt)</div>
      </div>
      <div className="messwert">
        <div className="name">Osmolarität Außen</div>
        <div className="wert">{formatDE(snap.ca, 0)}&nbsp;mmol/L</div>
        <div className="einzel">= {formatDE(snap.ca, 0)}&nbsp;mOsm/L (Nicht-Elektrolyt)</div>
      </div>
      <div className="messwert">
        <div className="name">Δπ (osmot. Druckdiff.)</div>
        <div className="wert">{formatDE(paTokpa(snap.dPi), 1)}&nbsp;kPa</div>
        <div className="einzel">π = c·R·T, Differenz Zelle − Außen</div>
      </div>
      <div className="messwert">
        <div className="name">Membranspannung Δp</div>
        <div className="wert">{formatDE(paTokpa(snap.tension), 1)}&nbsp;kPa</div>
        <div className="einzel">elastischer Gegendruck (Turgor-Analogon)</div>
      </div>
      <div className="messwert">
        <div className="name">Wasserfluss J<sub>v</sub></div>
        <div className="wert">{formatDE(m3sToUlmIn(snap.Jv), 1)}&nbsp;µL/min</div>
        <div className="einzel">{richtungText(snap.Jv, 'in die Zelle', 'aus der Zelle')}</div>
      </div>
      <div className="messwert">
        <div className="name">Stofffluss J<sub>s</sub></div>
        <div className="wert">{formatDE(molSToMmolMin(snap.Js), 3)}&nbsp;mmol/min</div>
        <div className="einzel">
          {richtungText(snap.Js, 'in die Zelle', 'aus der Zelle')}
        </div>
      </div>
    </section>
  );
}