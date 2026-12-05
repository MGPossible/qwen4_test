/**
 * Reines Simulationsmodell: Diffusion und Osmose über eine semipermeable Membran.
 *
 * KEIN React, DOM oder Canvas in dieser Datei – nur Berechnung.
 * Die Visualisierung liest ausschließlich den hier erzeugten Zustand.
 *
 * ---------------------------------------------------------------------------
 * System:
 *   Ein starres Gesamtvolumen V_ges = 2,00 mL ist durch eine semipermeable
 *   Membran in zwei perfekt durchmischte Kompartimente geteilt:
 *     - "Zelle" (Volumen Vz), enthält Wasser + einen gelösten Stoff,
 *     - "Außenmedium" (Volumen Va), enthält Wasser + ggf. denselben Stoff.
 *   Der gelöste Stoff ist ein Nicht-Elektrolyt (keine Dissoziation).
 *
 * ---------------------------------------------------------------------------
 * Prozesse (Gleichungen):
 *   1. Osmose (Wasserfluss), van 't Hoff + zelluläres Osmosemodell:
 *        Jv = Lp·A·(Δπ − Δp)              [m³/s]
 *        π  = c·R·T                       [Pa]   (van 't Hoff)
 *        Δp = κ·max(0, (Vz−V0)/V0)        [Pa]   elastischer Membranwiderstand
 *      Jv > 0 bedeutet: Wasser strömt in die Zelle.
 *   2. Diffusion (Stofffluss), lineares Permeabilitätsmodell (Fick-Typ):
 *        Js = P·A·(c_a − c_z)             [mol/s]
 *      P = 0, wenn die Membran für den Stoff undurchlässig ist.
 *
 * ---------------------------------------------------------------------------
 * Zustandsgrößen (SI):
 *   Vz, Va [m³], nz, na [mol], t [s], lyse/kollabiert [Boolesche Grenzen]
 *
 * ---------------------------------------------------------------------------
 * Numerik:
 *   Fixer Zeitschritt dt (Engine), Mittelpunkt-Verfahren (RK2).
 *   Das System ist nicht steif (Zeitkonstanten ≫ dt); Stabilität wird in
 *   model.test.ts über Schrittweitenvergleiche geprüft.
 *
 * ---------------------------------------------------------------------------
 * Modellgrenzen (Auszug in docs/MODELL.md und UI):
 *   - Kompartimente sind perfekt durchmischt (keine räumlichen Gradienten).
 *   - Δp ist ein elastisches Analogon zu Turgor/Zellwand; echte tierische
 *     Zellen würden platzen (Lyse) statt elastisch zu bleiben.
 *   - Temperaturabhängigkeit von Permeabilität/Viskosität nicht modelliert
 *     (nur π = c·R·T skaliert mit T).
 *   - Keine Donnan-Gleichgewicht, kein aktiver Transport, keine Ladung.
 *   - Lyseschwelle und Schrumpfgrenze sind harte Modellgrenzen.
 */

import { R_GAS, celsiusToKelvin } from './units';

// ---------------------------------------------------------------------------
// Konstanten und Parameter (jede Zahl hier ist kategorisiert)
// ---------------------------------------------------------------------------

export const KONSTANTEN = {
  /**
   * Ausgangsvolumen jedes Kompartiments: 1,00 mL.
   * Status: didaktischer Maßstab (makroskopisches Osmose-Modell wie ein
   * Dialyseschlauch-Experiment, nicht eine echte Einzelzelle).
   */
  V0: 1.0e-6, // m³

  /** Gesamtvolumen (konstant): 2,00 mL. Status: didaktischer Maßstab. */
  Vtot: 2.0e-6, // m³

  /**
   * Wirksame Membranfläche: 10 cm².
   * Status: didaktischer Maßstab (Fläche eines zusammengerollten
   * Dialyseschlauchs); bei einer echten Zelle ~1e-10 m².
   */
  A: 1.0e-3, // m²

  /**
   * Hydraulische Leitfähigkeit der Membran für Wasser.
   * Status: Modellparameter (kalibriert, damit das Gleichgewicht in
   * ~1–2 Minuten Simulation sichtbar erreicht wird). Größenordnung
   * 1e-11 m/(Pa·s) entspricht der Größenordnung echter Zellmembranen;
   * poröse Labormembranen liegen noch darüber. Empfindlichkeit:
   * Gleichgewichtszeit ∝ 1/(Lp·A).
   */
  Lp: 1.2e-11, // m/(Pa·s)  →  Lp·A ≈ 1,2e-14 m³/(Pa·s)

  /**
   * Permeabilität für den gelösten Stoff, wenn die Membran dafür
   * "permeabel" eingestellt ist (Analogie: kleine polare Moleküle wie
   * Harnstoff/Glycerin durch Dialysenmembranen).
   * Status: Modellparameter (kalibriert auf Tauschzeit ~1 Minute).
   */
  P_stoff: 1.0e-5, // m/s

  /**
   * Elastischer Membranwiderstand κ: Δp = κ·max(0, Dehnung).
   * Status: Modellannahme (Analogon zum Turgor Druck einer pflanzlichen
   * Zellwand; begrenzt das Schwellgewicht auf ein endliches Volumen).
   * Kalibriert: bei 300 mmol/L ergibt sich eine Gleichgewichtsvolumen-
   * Ausdehnung von ca. +50 %.
   */
  kappa: 1.0e6, // Pa

  /**
   * Untere Schutzgrenze des Zellvolumens (max. Schrumpfung): 0,15 mL.
   * Status: Modellgrenze – verhindert mathematische Singularität
   * (Vz → 0 bei großen Außenkonzentrationen ohne Zellinhalt).
   */
  VzMin: 0.15e-6, // m³

  /**
   * Lyse-Schwelle: 1,60 × V0. Ab hier "platzt" die Membran (Modell).
   * Status: Modellgrenze (Analogon: Onkotische Hämolysis bei ca. 1,5×).
   */
  VzLyse: 1.6e-6 // m³
} as const;

/** Hydraulischer Leitwert Lp·A in m³/(Pa·s). */
export const LpA = KONSTANTEN.Lp * KONSTANTEN.A;

// ---------------------------------------------------------------------------
// Typen
// ---------------------------------------------------------------------------

export interface ModelParams {
  /** Startkonzentration im Zellinneren in mmol/L. Wirkt beim Zurücksetzen. */
  konzZelle: number;
  /** Startkonzentration im Außenmedium in mmol/L. Wirkt beim Zurücksetzen. */
  konzAussen: number;
  /** Temperatur in °C. Wirkt sofort (π = c·R·T). */
  temperaturC: number;
  /**
   * Membran für den gelösten Stoff permeabel? Wirkt sofort.
   * false = undurchlässig (z. B. Saccharose/Eiweiß),
   * true  = permeabel (z. B. Harnstoff/Glycerin).
   */
  permeabel: boolean;
}

export interface ModelState {
  /** Simulationszeit in s. */
  t: number;
  /** Volumen der Zelle in m³. */
  Vz: number;
  /** Volumen des Außenmediums in m³ (= Vtot − Vz). */
  Va: number;
  /** Stoffmenge des gelösten Stoffes in der Zelle in mol. */
  nz: number;
  /** Stoffmenge des gelösten Stoffes im Außenmedium in mol. */
  na: number;
  /** Lyse ausgelöst (Membran berstet): Festschalter. */
  lyse: boolean;
  /** Schrumpfgrenze erreicht (kein weiteren Wasserverlust): Festschalter. */
  kollabiert: boolean;
}

export type Status = 'laeuft' | 'gleichgewicht' | 'lyse';

export interface AbgeleiteteGroessen {
  /** Konzentration Stoff in der Zelle, mol/m³ (= mmol/L). */
  cz: number;
  /** Konzentration Stoff im Außenmedium, mol/m³. */
  ca: number;
  /** Osmotischer Druck Zelle, Pa. */
  piZ: number;
  /** Osmotischer Druck Außen, Pa. */
  piA: number;
  /** Differenz osmotischer Drucke π_z − π_a, Pa. */
  dPi: number;
  /** Elastische Membranspannung Δp, Pa. */
  tension: number;
  /** Volumenfluss Wasser Jv, m³/s; > 0 = in die Zelle. */
  Jv: number;
  /** Stofffluss Js, mol/s; > 0 = in die Zelle. */
  Js: number;
  /** Relative Volumen-Dehnung ε = (Vz − V0)/V0. */
  dehnung: number;
  /** Aggregierter Status für die UI. */
  status: Status;
}

// ---------------------------------------------------------------------------
// Anfangszustand
// ---------------------------------------------------------------------------

export function createInitialState(p: ModelParams): ModelState {
  // 1 mmol/L ≡ 1 mol/m³, daher n = c · V direkt in SI.
  return {
    t: 0,
    Vz: KONSTANTEN.V0,
    Va: KONSTANTEN.Vtot - KONSTANTEN.V0,
    nz: p.konzZelle * KONSTANTEN.V0,
    na: p.konzAussen * (KONSTANTEN.Vtot - KONSTANTEN.V0),
    lyse: false,
    kollabiert: false
  };
}

// ---------------------------------------------------------------------------
// Ableitungen (Messgrößen) – reine Funktion aus Zustand + Parametern
// ---------------------------------------------------------------------------

const TOL_JV = 1e-12; // m³/s – Schwelle für "kein Netto-Wasserfluss"
const TOL_JS = 1e-9; // mol/s – Schwelle für "kein Netto-Stofffluss"

export function ableiten(state: ModelState, p: ModelParams): AbgeleiteteGroessen {
  const T = celsiusToKelvin(p.temperaturC);
  // Vz ist durch die Modellgrenzen immer > 0; Max() ist nur Numerik-Schutz.
  const cz = state.nz / Math.max(state.Vz, 1e-15);
  const ca = state.na / Math.max(state.Va, 1e-15);

  const piZ = cz * R_GAS * T;
  const piA = ca * R_GAS * T;
  const dPi = piZ - piA;

  const dehnung = (state.Vz - KONSTANTEN.V0) / KONSTANTEN.V0;
  const tension = KONSTANTEN.kappa * Math.max(0, dehnung);

  // Osmose + elastischer Widerstand (Turgor-Analogon).
  let Jv = LpA * (dPi - tension);
  // Diffusion des gelösten Stoffes; P = 0 bei undurchlässiger Membran.
  const P = p.permeabel ? KONSTANTEN.P_stoff : 0;
  let Js = P * KONSTANTEN.A * (ca - cz);

  // Modellgrenzen: nach Lyse ruht alles; an der Schrumpfgrenze fließt
  // kein Wasser mehr heraus (Wiedereintreten von Wasser bleibt möglich).
  if (state.lyse) {
    Jv = 0;
    Js = 0;
  } else if (state.kollabiert && Jv < 0) {
    Jv = 0;
  }

  const ruhe =
    Math.abs(Jv) < TOL_JV && Math.abs(Js) < TOL_JS && state.t > 2.0;

  let status: Status = 'laeuft';
  if (state.lyse) {
    status = 'lyse';
  } else if (ruhe) {
    status = 'gleichgewicht';
  }

  return { cz, ca, piZ, piA, dPi, tension, Jv, Js, dehnung, status };
}

// ---------------------------------------------------------------------------
// Zeitschritt (Mittelpunkt-Verfahren / RK2), mit harten Modellgrenzen
// ---------------------------------------------------------------------------

interface Ableitungen {
  dVz: number;
  dnz: number;
}

function fluxe(state: ModelState, p: ModelParams): Ableitungen {
  const d = ableiten(state, p);
  return { dVz: d.Jv, dnz: d.Js };
}

/**
 * Ein fixer Zeitschritt dt. Rein und deterministisch; keine Seiteneffekte.
 * Rückgabe ist ein NEUER Zustand (unkaputtbar für die UI-Historie).
 */
export function schrittModell(
  s: ModelState,
  p: ModelParams,
  dt: number
): ModelState {
  if (!(dt > 0) || !Number.isFinite(dt)) {
    return s;
  }

  // RK2-Mittelpunkt:
  const k1 = fluxe(s, p);
  const mitten: ModelState = {
    ...s,
    Vz: s.Vz + (k1.dVz * dt) / 2,
    nz: s.nz + (k1.dnz * dt) / 2,
    t: s.t + dt / 2
  };
  mitten.Va = KONSTANTEN.Vtot - mitten.Vz;
  const k2 = fluxe(mitten, p);

  let Vz = s.Vz + k2.dVz * dt;
  let nz = s.nz + k2.dnz * dt;

  // Harte Modellgrenzen (dokumentiert): Lyse und Schrumpfgrenze.
  let lyse = s.lyse || Vz >= KONSTANTEN.VzLyse;
  if (lyse) {
    Vz = Math.min(Vz, KONSTANTEN.VzLyse);
  }
  let kollabiert = s.kollabiert || Vz <= KONSTANTEN.VzMin;
  if (kollabiert) {
    Vz = Math.max(Vz, KONSTANTEN.VzMin);
  }

  // Numerik-Schutz: nie NaN/Infinity in den Zustand schreiben.
  if (!Number.isFinite(Vz) || !Number.isFinite(nz)) {
    return s;
  }

  return {
    t: s.t + dt,
    Vz,
    Va: KONSTANTEN.Vtot - Vz,
    nz,
    na: (s.nz + s.na) - nz, // Stoff-Gesamterhaltung explizit
    lyse,
    kollabiert
  };
}

// ---------------------------------------------------------------------------
// Presets (schulversuchsnah, setzen alle Eingaben synchron)
// ---------------------------------------------------------------------------

export interface Preset {
  id: string;
  label: string;
  beschreibung: string;
  params: ModelParams;
}

export const DEFAULT_PARAMS: ModelParams = {
  konzZelle: 300,
  konzAussen: 0,
  temperaturC: 25,
  permeabel: false
};

export const PRESETS: Preset[] = [
  {
    id: 'hypoton',
    label: 'Hypoton: Zelle in Wasser',
    beschreibung:
      'Zelle 300 mmol/L, außen reines Wasser. Die Zelle schwellet, bis die elastische Membranspannung den osmotischen Druck ausgleicht.',
    params: { konzZelle: 300, konzAussen: 0, temperaturC: 25, permeabel: false }
  },
  {
    id: 'isoton',
    label: 'Isoton: 300 mmol/L beide Seiten',
    beschreibung:
      'Gleich hohe Konzentration auf beiden Seiten – ca. physiologischer Bereich (Plasma ≈ 280–300 mOsm/L). Kein Netto-Fluss.',
    params: { konzZelle: 300, konzAussen: 300, temperaturC: 25, permeabel: false }
  },
  {
    id: 'hyperton',
    label: 'Hyperton: 600 mmol/L außen',
    beschreibung:
      'Das Außenmedium ist konzentrierter als das Zellinnere. Wasser strömt heraus, die Zelle schrumpft.',
    params: { konzZelle: 300, konzAussen: 600, temperaturC: 25, permeabel: false }
  },
  {
    id: 'permeabel',
    label: 'Permeabler Stoff (z. B. Harnstoff)',
    beschreibung:
      'Gleicher Start wie “Hypoton”, aber der gelöste Stoff kann die Membran passieren. Erster Schwellstoß, danach klingt die Osmose ab, weil der Konzentrationsunterschied verschwindet.',
    params: { konzZelle: 300, konzAussen: 0, temperaturC: 25, permeabel: true }
  }
];