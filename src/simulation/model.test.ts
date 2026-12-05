/**
 * Fachliche Modelltests (Vitest).
 *
 * Jede Erwartung ist fachlich begründet:
 *   - isotoner Startzustand  → kein Antrieb, V bleibt V0 (Analyse),
 *   - hypoton/hyperton       → monotone Richtung (Analyse),
 *   - elastisches Gleichgewicht → van 't Hoff + Feder: RT·Δc = κ·ε,
 *   - permeabler Stoff       → Konzentrationsangleich (2. Hauptsatz/ Diffusion),
 *   - Erhaltungssätze        → Wasser (V_total) und Stoff (n_ges) konstant,
 *   - Schrittweitenunabhängigkeit → RK2-Konvergenz,
 *   - Grenzfälle             → Lyse, Schrumpfgrenze, keine NaNs.
 */

import { describe, it, expect } from 'vitest';
import {
  KONSTANTEN,
  createInitialState,
  schrittModell,
  ableiten,
  type ModelParams,
  type ModelState
} from './model';
import { R_GAS, celsiusToKelvin } from './units';

const BASIS: ModelParams = {
  konzZelle: 300,
  konzAussen: 0,
  temperaturC: 25,
  permeabel: false
};

function laufen(
  start: ModelState,
  p: ModelParams,
  sekunden: number,
  dt = 0.02
): ModelState {
  let s = start;
  const schritte = Math.round(sekunden / dt);
  for (let i = 0; i < schritte; i++) {
    s = schrittModell(s, p, dt);
  }
  return s;
}

describe('Anfangszustand', () => {
  it('setzt Volumina, Stoffmengen und Grenzen korrekt', () => {
    const s = createInitialState(BASIS);
    expect(s.Vz).toBeCloseTo(KONSTANTEN.V0, 15);
    expect(s.Va).toBeCloseTo(KONSTANTEN.V0, 15);
    expect(s.nz).toBeCloseTo(300 * KONSTANTEN.V0, 15); // 300 mmol/L · 1 mL
    expect(s.na).toBeCloseTo(0, 15);
    expect(s.lyse).toBe(false);
    expect(s.kollabiert).toBe(false);
    expect(s.t).toBe(0);
  });
});

describe('Isotoner Referenzfall (analytisch)', () => {
  it('kein Nettofluss: Volumen bleibt exakt bei V0', () => {
    const p: ModelParams = { ...BASIS, konzZelle: 300, konzAussen: 300 };
    const s0 = createInitialState(p);
    const d0 = ableiten(s0, p);
    expect(d0.Jv).toBeCloseTo(0, 15);
    expect(d0.dPi).toBeCloseTo(0, 9);

    const s1 = laufen(s0, p, 120);
    expect(s1.Vz).toBeCloseTo(KONSTANTEN.V0, 12);
    expect(ableiten(s1, p).status).toBe('gleichgewicht');
  });
});

describe('Hypotoner Fall (Zelle in Wasser)', () => {
  it('Volumen wächst monoton und bleibt unterhalb der Lyse-Schwelle', () => {
    const s0 = createInitialState(BASIS);
    let s = s0;
    let monoton = true;
    for (let i = 0; i < 20000; i++) {
      const prev = s.Vz;
      s = schrittModell(s, BASIS, 0.02);
      if (s.Vz < prev - 1e-15) {
        monoton = false;
        break;
      }
    }
    expect(monoton).toBe(true);
    expect(s.lyse).toBe(false);
    expect(s.Vz).toBeLessThan(KONSTANTEN.VzLyse);
    expect(s.Vz).toBeGreaterThan(KONSTANTEN.V0);
  });

  it("elastisches Gleichgewicht erfüllt RT·Δc = κ·ε (van 't Hoff + Feder)", () => {
    // Nach langer Zeit: Jv → 0, also π_z − π_a = κ·ε.
    const s = laufen(createInitialState(BASIS), BASIS, 900);
    const d = ableiten(s, BASIS);
    const linkeSeite = d.piZ - d.piA;
    const rechteSeite = KONSTANTEN.kappa * Math.max(0, d.dehnung);
    expect(Math.abs(linkeSeite - rechteSeite)).toBeLessThan(
      0.01 * rechteSeite
    );
    expect(Math.abs(d.Jv)).toBeLessThan(1e-12);
    expect(d.status).toBe('gleichgewicht');
    // Analytische Kontrolle: ε(1+ε) = RT·n_z/(κ·V0)
    const T = celsiusToKelvin(25);
    const epsErwartet =
      (-1 + Math.sqrt(1 + (4 * R_GAS * T * 300 * KONSTANTEN.V0) / (KONSTANTEN.kappa * KONSTANTEN.V0))) / 2;
    expect(Math.abs(d.dehnung - epsErwartet)).toBeLessThan(0.01);
  });
});

describe('Hypertonischer Fall (konzentriertes Außenmedium)', () => {
  it('Volumen schrumpft monoton', () => {
    const p: ModelParams = { ...BASIS, konzZelle: 300, konzAussen: 600 };
    let s = createInitialState(p);
    let monoton = true;
    for (let i = 0; i < 20000; i++) {
      const prev = s.Vz;
      s = schrittModell(s, p, 0.02);
      if (s.Vz > prev + 1e-15) {
        monoton = false;
        break;
      }
    }
    expect(monoton).toBe(true);
    expect(s.Vz).toBeLessThan(KONSTANTEN.V0);
    // Gleichgewicht: Konzentrationen anglesich (undurchlässiger Stoff).
    const d = ableiten(s, p);
    expect(Math.abs(d.cz - d.ca)).toBeLessThan(1); // mmol/L
  });
});

describe('Erhaltungssätze', () => {
  it('Gesamtvolumen bleibt konstant (Wasser conservation)', () => {
    const p: ModelParams = { ...BASIS, konzZelle: 450, konzAussen: 150, permeabel: true };
    let s = createInitialState(p);
    for (let i = 0; i < 10000; i++) {
      s = schrittModell(s, p, 0.02);
      expect(s.Vz + s.Va).toBeCloseTo(KONSTANTEN.Vtot, 15);
    }
  });

  it('Gesamtstoffmenge bleibt konstant (Stoff conservation)', () => {
    const p: ModelParams = { ...BASIS, konzZelle: 300, konzAussen: 600, permeabel: true };
    const s0 = createInitialState(p);
    const n0 = s0.nz + s0.na;
    let s = s0;
    for (let i = 0; i < 10000; i++) {
      s = schrittModell(s, p, 0.02);
      expect(s.nz + s.na).toBeCloseTo(n0, 15);
      expect(s.nz).toBeGreaterThanOrEqual(0);
      expect(s.na).toBeGreaterThanOrEqual(0);
    }
  });
});

describe('Permeabler gelöster Stoff (Diffusion)', () => {
  it('Konzentrationen gleichen sich an, Osmose klingt ab', () => {
    const p: ModelParams = { ...BASIS, permeabel: true };
    const s = laufen(createInitialState(p), p, 3000);
    const d = ableiten(s, p);
    expect(Math.abs(d.cz - d.ca)).toBeLessThan(1); // mmol/L
    expect(Math.abs(d.Jv)).toBeLessThan(1e-12);
    expect(Math.abs(d.Js)).toBeLessThan(1e-9);
  });

  it('undurchlässige Membran: Stofffluss exakt null', () => {
    const d = ableiten(createInitialState(BASIS), BASIS);
    // Hinweis: 0 · (negativer Differenz) kann als -0 auftreten; Wert ist null.
    expect(d.Js === 0).toBe(true);
  });
});

describe('Temperatur', () => {
  it('osmotischer Druck skaliert mit absoluter Temperatur (π = cRT)', () => {
    const s = createInitialState(BASIS);
    const kalt = ableiten(s, { ...BASIS, temperaturC: 5 });
    const warm = ableiten(s, { ...BASIS, temperaturC: 45 });
    const erwartetesVerhältnis =
      celsiusToKelvin(45) / celsiusToKelvin(5);
    expect(warm.dPi / kalt.dPi).toBeCloseTo(erwartetesVerhältnis, 9);
  });
});

describe('Grenzfälle und Numerik', () => {
  it('Lyse: sehr konzentriertes Zellinnere in Wasser platzt die Membran (Modellgrenze)', () => {
    const p: ModelParams = { ...BASIS, konzZelle: 600 };
    const s = laufen(createInitialState(p), p, 600);
    expect(s.lyse).toBe(true);
    expect(s.Vz).toBeCloseTo(KONSTANTEN.VzLyse, 12);
    // Nach Lyse ruht alles.
    const d = ableiten(s, p);
    expect(d.Jv).toBe(0);
    expect(d.Js).toBe(0);
    expect(d.status).toBe('lyse');
  });

  it('Schrumpfgrenze: leere Zelle in konzentrierter Lösung kollabiert nicht ins Negative', () => {
    const p: ModelParams = { ...BASIS, konzZelle: 0, konzAussen: 600 };
    const s = laufen(createInitialState(p), p, 600);
    expect(s.kollabiert).toBe(true);
    expect(s.Vz).toBeCloseTo(KONSTANTEN.VzMin, 12);
    expect(s.nz).toBe(0);
    expect(Number.isFinite(s.na)).toBe(true);
  });

  it('Schrittweitenunabhängigkeit: dt=0,02 vs. dt=0,005 (RK2)', () => {
    const sGrob = laufen(createInitialState(BASIS), BASIS, 400, 0.02);
    const sFein = laufen(createInitialState(BASIS), BASIS, 400, 0.005);
    const relDiff = Math.abs(sGrob.Vz - sFein.Vz) / sFein.Vz;
    expect(relDiff).toBeLessThan(0.005); // < 0,5 %
  });

  it('keine NaN/Infinity bei Extremparametern', () => {
    const extremes: ModelParams[] = [
      { konzZelle: 0, konzAussen: 0, temperaturC: 5, permeabel: true },
      { konzZelle: 600, konzAussen: 600, temperaturC: 45, permeabel: false },
      { konzZelle: 600, konzAussen: 0, temperaturC: 45, permeabel: true },
      { konzZelle: 0, konzAussen: 600, temperaturC: 5, permeabel: false }
    ];
    for (const p of extremes) {
      let s = createInitialState(p);
      for (let i = 0; i < 5000; i++) {
        s = schrittModell(s, p, 0.02);
        for (const wert of [s.t, s.Vz, s.Va, s.nz, s.na]) {
          expect(Number.isFinite(wert)).toBe(true);
        }
      }
    }
  });

  it('ungültiger Zeitschritt verändert den Zustand nicht', () => {
    const s = createInitialState(BASIS);
    expect(schrittModell(s, BASIS, 0)).toBe(s);
    expect(schrittModell(s, BASIS, -1)).toBe(s);
    expect(schrittModell(s, BASIS, NaN)).toBe(s);
  });
});