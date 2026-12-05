/**
 * Simulations-Engine: betreibt das reine Modell (model.ts) mit einem FIXEN
 * Zeitschritt und einem Zeitakkumulator. requestAnimationFrame bzw. die
 * Aufruffrequenz der UI beeinflussen das Ergebnis nicht.
 *
 * - advance(realDt) rechnet so viele fixes dt-Schritte, wie der
 *   Echtzeit-Unterschied × Zeitfaktor ergibt.
 * - Aufgelaufene Zeit nach Tab-Wechseln wird begrenzt (max. 0,25 s Echtzeit
 *   pro Aufruf), damit die Simulation nicht " davonhüpft".
 * - Die Messwert-Historie wird in Simulationsschritten aufgezeichnet und bei
 *   großer Länge dezimiert (Diagramm bleibt performant).
 */

import {
  createInitialState,
  schrittModell,
  ableiten,
  type ModelParams,
  type ModelState,
  type AbgeleiteteGroessen,
  DEFAULT_PARAMS
} from './model';

export interface HistoryPunkt {
  /** Simulationszeit in s */
  t: number;
  /** Zellvolumen in mL */
  vzML: number;
  /** Konzentration in der Zelle in mmol/L */
  cz: number;
  /** Konzentration im Außenmedium in mmol/L */
  ca: number;
}

const DT = 0.02; // fixer Simulationsschritt in s (nicht steifes System, RK2)
const MAX_ECHTZEIT_PRO_AUFRUF = 0.25; // s – Begrenzung nach Tab-Wechsel
const MAX_SCHRITE_PRO_AUFRUF = 4000;
const HISTORIE_INTERVALL = 0.5; // s Simulationsszeit pro Messpunkt
const HISTORIE_MAX = 1500;

export class SimulationsEngine {
  params: ModelParams;
  state: ModelState;
  running = false;
  /** Zeitfaktor: Simulationszeit pro Echtzeit (0,5 … 8). */
  zeitfaktor = 1;

  private akkumulator = 0;
  private naechsteMessung = 0;
  private messIntervall = HISTORIE_INTERVALL;
  /** Historie für die Diagramme (wird bei Dezimierung ersetzt). */
  history: HistoryPunkt[] = [];
  /** Zählt Änderungen der Historie (für React-Memoisierung). */
  historyVersion = 0;

  constructor(params: Partial<ModelParams> = {}) {
    this.params = { ...DEFAULT_PARAMS, ...params };
    this.state = createInitialState(this.params);
    this.messePunkt();
  }

  /** Setzt Zustand und Historie auf die Anfangsbedingungen zurück. */
  zuruecksetzen(params?: Partial<ModelParams>): void {
    if (params) {
      this.params = { ...this.params, ...params };
    }
    this.state = createInitialState(this.params);
    this.akkumulator = 0;
    this.naechsteMessung = 0;
    this.messIntervall = HISTORIE_INTERVALL;
    this.history = [];
    this.historyVersion++;
    this.messePunkt();
  }

  /**
   * Lebende Parameter (Temperatur, Permeabilität) sofort übernehmen.
   * Startkonzentrationen wirken bewusst erst beim Zurücksetzen, damit
   * Regler und Zahlenfeld nie einen laufenden Versuch verfälschen.
   */
  setzeLebendeParameter(p: Partial<ModelParams>): void {
    this.params = { ...this.params, ...p };
  }

  setzeRunning(r: boolean): void {
    this.running = r;
  }

  setzeZeitfaktor(f: number): void {
    this.zeitfaktor = Math.min(8, Math.max(0.25, f));
  }

  /**
   * Rechnet die Simulation um `realDt` Sekunden Echtzeit weiter.
   * Wird aus requestAnimationFrame aufgerufen; das Ergebnis ist unabhängig
   * von der Bildwiederholrate (fixer dt + Akkumulator).
   */
  weiter(finalRealDt: number): void {
    if (!this.running) {
      return;
    }
    const dt = Math.min(Math.max(finalRealDt, 0), MAX_ECHTZEIT_PRO_AUFRUF);
    this.akkumulator += dt * this.zeitfaktor;

    let schritte = 0;
    while (this.akkumulator >= DT && schritte < MAX_SCHRITE_PRO_AUFRUF) {
      this.state = schrittModell(this.state, this.params, DT);
      this.akkumulator -= DT;
      schritte++;
      if (this.state.t >= this.naechsteMessung) {
        this.messePunkt();
      }
    }
    if (schritte >= MAX_SCHRITE_PRO_AUFRUF) {
      // Extremfälle (z. B. extrem hohe Geschwindigkeit) abfedern.
      this.akkumulator = 0;
    }
  }

  private messePunkt(): void {
    if (this.history.length > HISTORIE_MAX) {
      // Dezimieren: jeden zweiten Punkt verwerfen, Intervall verdoppeln.
      this.history = this.history.filter((_, i) => i % 2 === 0);
      this.messIntervall *= 2;
    }
    this.naechsteMessung = this.state.t + this.messIntervall;
    this.history.push({
      t: this.state.t,
      vzML: this.state.Vz * 1e6,
      cz: this.state.nz / this.state.Vz,
      ca: this.state.na / this.state.Va
    });
    this.historyVersion++;
  }

  /** Erzwungener Messpunkt (z. B. für Tests: Historie == aktueller Zustand). */
  forceMessePunkt(): void {
    this.messePunkt();
  }

  /** Aktuelle abgeleitete Messgrößen (für Readouts/Diagramm-Marker). */
  abgeleiteteGroessen(): AbgeleiteteGroessen {
    return ableiten(this.state, this.params);
  }

  /** Snapshot der aktuellen Messwerte für Tests und Anzeigen. */
  snapshot() {
    return {
      t: this.state.t,
      Vz: this.state.Vz,
      Va: this.state.Va,
      nz: this.state.nz,
      na: this.state.na,
      lyse: this.state.lyse,
      kollabiert: this.state.kollabiert,
      ...this.abgeleiteteGroessen()
    };
  }
}