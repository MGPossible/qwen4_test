/**
 * App: verbindet Engine (Physik), Canvas (Darstellung), Messwerte,
 * Diagramme und Steuerung. React rendert nur Snapshots (~5 Hz);
 * die Canvas-Schleife läuft unabhängig davon.
 */
import { useEffect, useRef, useState } from 'react';
import { SimulationsEngine } from './simulation/engine';
import { PRESETS, type ModelParams } from './simulation/model';
import { Visualization } from './ui/Visualization';
import { Controls } from './ui/Controls';
import { Readouts, type Snapshot } from './ui/Readouts';
import { TimeChart } from './ui/Charts';
import { InfoPanels } from './ui/InfoPanels';
import { FARBE } from './render/palette';
import type { Ebenen } from './render/scene';

const START_PRESET = PRESETS[0]; // Hypoton: zeigt das Phänomen sofort

export default function App() {
  const engineRef = useRef<SimulationsEngine | null>(null);
  if (engineRef.current === null) {
    engineRef.current = new SimulationsEngine(START_PRESET.params);
  }
  const engine = engineRef.current;

  const [params, setParams] = useState<ModelParams>({ ...engine.params });
  const [running, setRunning] = useState(false);
  const [zeitfaktor, setZeitfaktor] = useState(1);
  const [aktivPreset, setAktivPreset] = useState<string | null>(START_PRESET.id);
  const [resetToken, setResetToken] = useState(0);
  const [ebenen, setEbenen] = useState<Ebenen>({
    wasser: true,
    stoffe: true,
    pfeile: true,
    referenz: true
  });
  const [snap, setSnap] = useState<Snapshot>(() => engine.snapshot());

  // Messwert-Snapshots gedrosselt (5 Hz); die Zeichnung läuft im Canvas-Loop.
  useEffect(() => {
    const id = window.setInterval(() => {
      setSnap(engine.snapshot());
    }, 200);
    return () => window.clearInterval(id);
  }, [engine]);

  function aktualisiere(): void {
    setSnap(engine.snapshot());
  }

  function toggleRun(): void {
    const neu = !running;
    engine.setzeRunning(neu);
    setRunning(neu);
    aktualisiere();
  }

  function reset(): void {
    engine.zuruecksetzen(params);
    engine.setzeRunning(false);
    setRunning(false);
    setResetToken((t) => t + 1);
    aktualisiere();
  }

  function waehlePreset(id: string): void {
    const preset = PRESETS.find((p) => p.id === id);
    if (!preset) {
      return;
    }
    engine.zuruecksetzen(preset.params);
    engine.setzeRunning(false);
    setParams({ ...preset.params });
    setRunning(false);
    setAktivPreset(id);
    setResetToken((t) => t + 1);
    aktualisiere();
  }

  function onLebendeÄnderung(teil: Partial<ModelParams>): void {
    setParams((alt) => ({ ...alt, ...teil }));
    engine.setzeLebendeParameter(teil);
    aktualisiere();
  }

  function onStartbedingung(teil: Partial<ModelParams>): void {
    setParams((alt) => ({ ...alt, ...teil }));
    setAktivPreset(null); // Preset-Zustand verlässt den Originalwert
  }

  function onZeitfaktor(f: number): void {
    engine.setzeZeitfaktor(f);
    setZeitfaktor(f);
  }

  const hist = engine.history;

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <h1>Diffusion &amp; Osmose an Biomembranen</h1>
          <p>Interaktives Modell: Wasserfluss, Stoffdiffusion und Tonizität</p>
        </div>
        <div className="pills" aria-live="polite">
          <span className={`pill${running ? ' laeuft' : ''}`}>
            {running ? 'Läuft' : 'Pausiert'}
          </span>
          {snap.status === 'gleichgewicht' && (
            <span className="pill gleichgewicht">Gleichgewicht</span>
          )}
          {snap.lyse && (
            <span className="pill warn">Membran geplatzt (Lyse)</span>
          )}
          {snap.kollabiert && !snap.lyse && (
            <span className="pill warn">Schrumpfgrenze erreicht</span>
          )}
        </div>
        <div className="transport">
          <button
            type="button"
            className="btn primaer"
            onClick={toggleRun}
            aria-pressed={running}
          >
            {running ? '❚❚ Pause' : '▶ Start'}
          </button>
          <button type="button" className="btn" onClick={reset}>
            ↺ Zurücksetzen
          </button>
          <label className="zeitfaktor">
            <span className="einheit">Tempo</span>
            <select
              value={zeitfaktor}
              onChange={(e) => onZeitfaktor(Number(e.target.value))}
              aria-label="Simulationsgeschwindigkeit"
            >
              <option value={0.5}>0,5×</option>
              <option value={1}>1×</option>
              <option value={2}>2×</option>
              <option value={4}>4×</option>
              <option value={8}>8×</option>
            </select>
          </label>
        </div>
      </header>

      <main className="main">
        <div className="card viz-card">
          <Visualization
            engine={engine}
            ebenen={ebenen}
            resetToken={resetToken}
          />
        </div>
        <Controls
          params={params}
          onLebendeÄnderung={onLebendeÄnderung}
          onStartbedingung={onStartbedingung}
          onPreset={waehlePreset}
          aktivPreset={aktivPreset}
          ebenen={ebenen}
          onEbenen={(e) => setEbenen((alt) => ({ ...alt, ...e }))}
        />
      </main>

      <Readouts snap={snap} />

      <section className="charts" aria-label="Zeitdiagramme">
        <TimeChart
          titel="Zellvolumen"
          einheit="mL"
          zeit={hist.map((p) => p.t)}
          serien={[
            {
              name: 'Vzelle',
              farbe: FARBE.tuerkis,
              werte: hist.map((p) => p.vzML)
            }
          ]}
          referenz={{ wert: 1.0, label: 'V₀ = 1,00 mL' }}
        />
        <TimeChart
          titel="Konzentrationen des gelösten Stoffes"
          einheit="mmol/L"
          zeit={hist.map((p) => p.t)}
          serien={[
            {
              name: 'Zelle',
              farbe: FARBE.gold,
              werte: hist.map((p) => p.cz)
            },
            {
              name: 'Außenmedium',
              farbe: FARBE.violett,
              werte: hist.map((p) => p.ca),
              gestrichelt: true
            }
          ]}
        />
      </section>

      <InfoPanels />

      <footer>
        Statische Web-Simulation (React + Vite + Canvas/SVG). Modell: Zwei-Kompartiment-System
        mit van 't Hoff-Osmose, Fick-Typ-Diffusion und elastischer Membranspannung.
        Details und Quellen: docs/MODELL.md.
      </footer>
    </div>
  );
}