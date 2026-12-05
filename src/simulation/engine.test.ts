/**
 * Engine-Tests: deterministisches Verhalten, Zeitfaktor-Unabhängigkeit,
 * Tab-Wechsel-Begrenzung, Historie und Reset.
 */

import { describe, it, expect } from 'vitest';
import { SimulationsEngine } from './engine';
import { createInitialState, KONSTANTEN, type ModelParams } from './model';

const PARAMS: ModelParams = {
  konzZelle: 300,
  konzAussen: 0,
  temperaturC: 25,
  permeabel: false
};

describe('SimulationsEngine', () => {
  it('Startzustand entspricht createInitialState exakt', () => {
    const engine = new SimulationsEngine(PARAMS);
    expect(engine.state).toEqual(createInitialState(PARAMS));
    expect(engine.history.length).toBe(1);
    expect(engine.history[0].t).toBe(0);
  });

  it('Pause: weiter() verändert nichts', () => {
    const engine = new SimulationsEngine(PARAMS);
    engine.weiter(0.5);
    expect(engine.state.t).toBe(0);
  });

  it('Ergebnis ist unabhängig vom Zeitfaktor (fixer dt)', () => {
    const langsam = new SimulationsEngine(PARAMS);
    langsam.setzeRunning(true);
    langsam.setzeZeitfaktor(1);
    for (let i = 0; i < 20; i++) {
      langsam.weiter(0.05); // 20 × 0,05 s Echtzeit = 1,0 s Simulation
    }

    const schnell = new SimulationsEngine(PARAMS);
    schnell.setzeRunning(true);
    schnell.setzeZeitfaktor(4);
    for (let i = 0; i < 5; i++) {
      schnell.weiter(0.05); // 5 × 0,05 s × 4 = 1,0 s Simulation
    }

    expect(schnell.state.t).toBeCloseTo(langsam.state.t, 9);
    expect(schnell.state.Vz).toBeCloseTo(langsam.state.Vz, 15);
    expect(schnell.state.nz).toBeCloseTo(langsam.state.nz, 15);
  });

  it('lange Echtzeit-Lücken (Tab-Wechsel) werden begrenzt', () => {
    const engine = new SimulationsEngine(PARAMS);
    engine.setzeRunning(true);
    engine.setzeZeitfaktor(1);
    engine.weiter(60); // 60 s "Echtzeit"
    expect(engine.state.t).toBeLessThanOrEqual(0.25 + 1e-9);
  });

  it('Historie wächst und wird bei Reset exakt auf den Anfangszustand gesetzt', () => {
    const engine = new SimulationsEngine(PARAMS);
    engine.setzeRunning(true);
    for (let i = 0; i < 50; i++) {
      engine.weiter(0.1);
    }
    expect(engine.state.t).toBeGreaterThan(1);
    expect(engine.history.length).toBeGreaterThan(2);

    engine.zuruecksetzen();
    expect(engine.state).toEqual(createInitialState(engine.params));
    expect(engine.history.length).toBe(1);
    expect(engine.history[0].t).toBe(0);
    expect(engine.history[0].vzML).toBeCloseTo(1.0, 12);
  });

  it('Messwerte in der Historie passen zu den abgeleiteten Größen', () => {
    const engine = new SimulationsEngine(PARAMS);
    engine.setzeRunning(true);
    for (let i = 0; i < 100; i++) {
      engine.weiter(0.1);
    }
    const d = engine.abgeleiteteGroessen();
    engine.forceMessePunkt(); // stellt sicher: letzter Punkt == aktueller Zustand
    const letzte = engine.history[engine.history.length - 1];
    expect(letzte.vzML).toBeCloseTo(engine.state.Vz * 1e6, 9);
    expect(letzte.cz).toBeCloseTo(d.cz, 9);
    expect(letzte.ca).toBeCloseTo(d.ca, 9);
  });

  it('extreme lyse-Konfiguration läuft stabil durch', () => {
    const engine = new SimulationsEngine({ ...PARAMS, konzZelle: 600 });
    engine.setzeRunning(true);
    engine.setzeZeitfaktor(8);
    for (let i = 0; i < 400; i++) {
      engine.weiter(0.25); // 400 × 0,25 s × 8 = 800 s Simulation
    }
    expect(engine.state.lyse).toBe(true);
    expect(engine.state.Vz).toBeLessThanOrEqual(KONSTANTEN.VzLyse + 1e-15);
    expect(Number.isFinite(engine.state.Vz)).toBe(true);
  });
});