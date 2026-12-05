/**
 * Steuerpanel: Presets, Startbedingungen, lebende Bedingungen, Darstellungsebenen.
 * Slider und Zahlenfeld steuern dieselbe Zustandsvariable und bleiben synchron.
 * Deutscheeingabe mit Komma wird akzeptiert (parseClamped).
 */
import { useEffect, useState } from 'react';
import { PRESETS, type ModelParams } from '../simulation/model';
import { formatDE, parseClamped } from '../simulation/units';
import type { Ebenen } from '../render/scene';

interface Props {
  params: ModelParams;
  /** Lebende Änderung (Temperatur, Permeabilität) – sofort wirksam. */
  onLebendeÄnderung: (p: Partial<ModelParams>) => void;
  /** Änderung einer Startkonzentration – wirkt beim Zurücksetzen. */
  onStartbedingung: (p: Partial<ModelParams>) => void;
  onPreset: (id: string) => void;
  aktivPreset: string | null;
  ebenen: Ebenen;
  onEbenen: (e: Partial<Ebenen>) => void;
}

interface ReglerProps {
  id: string;
  label: string;
  einheit: string;
  min: number;
  max: number;
  step: number;
  wert: number;
  onÄnderung: (wert: number) => void;
  hinweis?: string;
}

function Regler({
  id,
  label,
  einheit,
  min,
  max,
  step,
  wert,
  onÄnderung,
  hinweis
}: ReglerProps) {
  const [text, setText] = useState(anzeige(wert));
  const [imEdit, setImEdit] = useState(false);

  useEffect(() => {
    if (!imEdit) {
      setText(anzeige(wert));
    }
  }, [wert, imEdit]);

  function uebernehmen(): void {
    const v = parseClamped(text, min, max);
    if (v === null) {
      setText(anzeige(wert)); // ungültige Eingabe → alter Wert bleibt sichtbar
      return;
    }
    setText(anzeige(v));
    onÄnderung(v);
  }

  return (
    <div className="regler">
      <div className="regler-kopf">
        <label htmlFor={id}>{label}</label>
        <span className="regler-wert">
          <input
            id={`${id}-zahl`}
            type="text"
            inputMode="decimal"
            value={text}
            aria-label={`${label} in ${einheit}`}
            onFocus={() => setImEdit(true)}
            onChange={(e) => setText(e.target.value)}
            onBlur={() => {
              setImEdit(false);
              uebernehmen();
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                uebernehmen();
                (e.target as HTMLInputElement).blur();
              }
            }}
          />
          <span className="einheit">{einheit}</span>
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={wert}
        onChange={(e) => {
          const v = Number(e.target.value);
          setText(anzeige(v));
          onÄnderung(v);
        }}
      />
      {hinweis && <p className="hinweis">{hinweis}</p>}
    </div>
  );
}

function anzeige(wert: number): string {
  return formatDE(wert, Number.isInteger(wert) ? 0 : 1);
}

export function Controls({
  params,
  onLebendeÄnderung,
  onStartbedingung,
  onPreset,
  aktivPreset,
  ebenen,
  onEbenen
}: Props) {
  const aktivesPresetObjekt = PRESETS.find((p) => p.id === aktivPreset);

  return (
    <aside className="card controls" aria-label="Simulation steuern">
      <section className="gruppe">
        <h2>Versuchsaufbau (Preset)</h2>
        {PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            className={`btn preset-btn${aktivPreset === p.id ? ' aktiv' : ''}`}
            aria-pressed={aktivPreset === p.id}
            onClick={() => onPreset(p.id)}
          >
            {p.label}
          </button>
        ))}
        {aktivesPresetObjekt && (
          <p className="hinweis">{aktivesPresetObjekt.beschreibung}</p>
        )}
      </section>

      <section className="gruppe">
        <h2>Startkonzentrationen</h2>
        <Regler
          id="konz-zelle"
          label="Im Zellinneren"
          einheit="mmol/L"
          min={0}
          max={600}
          step={5}
          wert={params.konzZelle}
          onÄnderung={(v) => onStartbedingung({ konzZelle: v })}
        />
        <Regler
          id="konz-aussen"
          label="Im Außenmedium"
          einheit="mmol/L"
          min={0}
          max={600}
          step={5}
          wert={params.konzAussen}
          onÄnderung={(v) => onStartbedingung({ konzAussen: v })}
        />
        <p className="hinweis">
          Änderung der Startkonzentrationen wirkt beim nächsten{' '}
          <strong>Zurücksetzen</strong> (damit ein laufender Versuch nicht
          unvermittelt umgebaut wird).
        </p>
      </section>

      <section className="gruppe">
        <h2>Bedingungen (sofort wirksam)</h2>
        <Regler
          id="temperatur"
          label="Temperatur"
          einheit="°C"
          min={5}
          max={45}
          step={1}
          wert={params.temperaturC}
          onÄnderung={(v) => onLebendeÄnderung({ temperaturC: v })}
          hinweis="Erhöht den osmotischen Druck (π = c·R·T) und beschleunigt die Teilchenbewegung."
        />
        <label className="schalter">
          <input
            type="checkbox"
            checked={params.permeabel}
            onChange={(e) =>
              onLebendeÄnderung({ permeabel: e.target.checked })
            }
          />
          <span>
            Membran für gelösten Stoff <strong>permeabel</strong>
            <br />
            <span className="hinweis">
              undurchlässig ≈ Saccharose/Eiweiß · permeabel ≈ Harnstoff/Glycerin
            </span>
          </span>
        </label>
      </section>

      <section className="gruppe">
        <h2>Darstellungsebenen</h2>
        <label className="schalter">
          <input
            type="checkbox"
            checked={ebenen.wasser}
            onChange={(e) => onEbenen({ wasser: e.target.checked })}
          />
          Wasserteilchen
        </label>
        <label className="schalter">
          <input
            type="checkbox"
            checked={ebenen.stoffe}
            onChange={(e) => onEbenen({ stoffe: e.target.checked })}
          />
          Gelöste Stoffe (gold = Zelle, violett = Außenmedium)
        </label>
        <label className="schalter">
          <input
            type="checkbox"
            checked={ebenen.pfeile}
            onChange={(e) => onEbenen({ pfeile: e.target.checked })}
          />
          Flusspfeile (Nettofluss)
        </label>
        <label className="schalter">
          <input
            type="checkbox"
            checked={ebenen.referenz}
            onChange={(e) => onEbenen({ referenz: e.target.checked })}
          />
          Referenzkreis V₀ (Startvolumen)
        </label>
      </section>
    </aside>
  );
}