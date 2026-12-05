/**
 * Zeitdiagramme als SVG (scharf bei jeder Skalierung).
 * - Marker per Maus, Touch und Tastatur bedienbar (Pfeiltasten, Home/Ende).
 * - Achsen beschriftet (Größe + Einheit), Legende mit Serienfarben UND -namen.
 * - Werte kommen direkt aus der Engine-Historie (derselbe Zustand wie die Messwerte).
 */
import { useMemo, useRef, useState } from 'react';
import { formatDE } from '../simulation/units';

export interface Serie {
  name: string;
  farbe: string;
  werte: number[];
  gestrichelt?: boolean;
}

interface Props {
  titel: string;
  einheit: string;
  zeit: number[];
  serien: Serie[];
  referenz?: { wert: number; label: string };
}

const VB_BREITE = 600;
const VB_HOEHE = 200;
const RAND = { links: 52, rechts: 14, oben: 26, unten: 30 };

function achsenskala(
  min: number,
  max: number
): { min: number; max: number; schritte: number[] } {
  if (!Number.isFinite(min) || !Number.isFinite(max) || max <= min) {
    max = min + 1;
  }
  const spanne = max - min;
  const grob = spanne / 4;
  const zehntel = Math.pow(10, Math.floor(Math.log10(grob)));
  const faktor = grob / zehntel;
  const nice =
    faktor >= 5 ? 5 * zehntel : faktor >= 2 ? 2 * zehntel : zehntel;
  const start = Math.floor(min / nice) * nice;
  const ende = Math.ceil(max / nice) * nice;
  const schritte: number[] = [];
  for (let v = start; v <= ende + nice / 2; v += nice) {
    schritte.push(Number(v.toFixed(10)));
  }
  return { min: start, max: ende, schritte };
}

export function TimeChart({ titel, einheit, zeit, serien, referenz }: Props) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [markerIdx, setMarkerIdx] = useState<number | null>(null);

  const gesamt = useMemo(() => {
    let min = Infinity;
    let max = -Infinity;
    for (const s of serien) {
      for (const w of s.werte) {
        if (w < min) min = w;
        if (w > max) max = w;
      }
    }
    if (referenz) {
      if (referenz.wert < min) min = referenz.wert;
      if (referenz.wert > max) max = referenz.wert;
    }
    if (!Number.isFinite(min)) {
      min = 0;
      max = 1;
    }
    const pad = (max - min) * 0.08 || 0.5;
    // Konzentrationen (und alle nicht-negativen Größen) sollen die
    // y-Achse nicht unter 0 reichen lassen.
    const untere = min >= 0 ? 0 : min - pad;
    return achsenskala(untere, max + pad);
  }, [serien, referenz]);

  const tMax = useMemo(() => {
    const letzter = zeit.length > 0 ? zeit[zeit.length - 1] : 0;
    return Math.max(30, letzter * 1.03);
  }, [zeit]);

  const x = (t: number) =>
    RAND.links + (t / tMax) * (VB_BREITE - RAND.links - RAND.rechts);
  const y = (v: number) =>
    VB_HOEHE - RAND.unten -
    ((v - gesamt.min) / (gesamt.max - gesamt.min)) *
      (VB_HOEHE - RAND.oben - RAND.unten);

  const pfade = useMemo(() => {
    return serien.map((s) => {
      const n = s.werte.length;
      if (n === 0) {
        return '';
      }
      // Für die Zeichnung bei sehr vielen Punkten dezimieren.
      const schritt = Math.max(1, Math.floor(n / 700));
      let d = '';
      for (let i = 0; i < n; i += schritt) {
        const px = x(zeit[i]);
        const py = y(s.werte[i]);
        d += i === 0 ? `M${px.toFixed(1)},${py.toFixed(1)}` : `L${px.toFixed(1)},${py.toFixed(1)}`;
      }
      const letzter = n - 1;
      d += `L${x(zeit[letzter]).toFixed(1)},${y(s.werte[letzter]).toFixed(1)}`;
      return d;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serien, zeit, gesamt, tMax]);

  function markerVonPointer(clientX: number): void {
    const svg = svgRef.current;
    if (!svg || zeit.length === 0) {
      return;
    }
    const rect = svg.getBoundingClientRect();
    const vx = ((clientX - rect.left) / rect.width) * VB_BREITE;
    const t = ((vx - RAND.links) / (VB_BREITE - RAND.links - RAND.rechts)) * tMax;
    // Nächstliege gemessene Index suchen (Historie ist gleichmäßig, aber dezimiert).
    let idx = 0;
    let beste = Infinity;
    for (let i = 0; i < zeit.length; i++) {
      const diff = Math.abs(zeit[i] - t);
      if (diff < beste) {
        beste = diff;
        idx = i;
      }
    }
    setMarkerIdx(idx);
  }

  function markerVerschiebe(delta: number): void {
    if (zeit.length === 0) {
      return;
    }
    setMarkerIdx((alt) => {
      const basis = alt ?? zeit.length - 1;
      return Math.min(zeit.length - 1, Math.max(0, basis + delta));
    });
  }

  const markerT = markerIdx !== null ? zeit[markerIdx] : null;

  return (
    <figure className="card chart" aria-label={titel}>
      <figcaption>
        {titel} <span className="einheit">[{einheit}]</span>
      </figcaption>
      <svg
        ref={svgRef}
        className="chart-svg"
        viewBox={`0 0 ${VB_BREITE} ${VB_HOEHE}`}
        role="application"
        tabIndex={0}
        aria-label={`${titel}. Marker mit Pfeiltasten verschieben, Home/Ende für Anfang/Ende.`}
        onPointerMove={(e) => markerVonPointer(e.clientX)}
        onPointerLeave={() => setMarkerIdx(null)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') {
            markerVerschiebe(e.shiftKey ? -10 : -1);
            e.preventDefault();
          } else if (e.key === 'ArrowRight') {
            markerVerschiebe(e.shiftKey ? 10 : 1);
            e.preventDefault();
          } else if (e.key === 'Home') {
            setMarkerIdx(0);
            e.preventDefault();
          } else if (e.key === 'End') {
            setMarkerIdx(zeit.length - 1);
            e.preventDefault();
          }
        }}
      >
        {/* Gitter + y-Achse */}
        {gesamt.schritte.map((v) => (
          <g key={v}>
            <line
              x1={RAND.links}
              x2={VB_BREITE - RAND.rechts}
              y1={y(v)}
              y2={y(v)}
              stroke="#223543"
              strokeWidth={1}
            />
            <text
              x={RAND.links - 6}
              y={y(v) + 3.5}
              textAnchor="end"
              fontSize={10.5}
              fill="#9fb0bd"
            >
              {formatDE(v, Math.abs(v) >= 100 ? 0 : 1)}
            </text>
          </g>
        ))}
        {/* x-Achse */}
        {[0, 0.25, 0.5, 0.75, 1].map((f) => (
          <text
            key={f}
            x={RAND.links + f * (VB_BREITE - RAND.links - RAND.rechts)}
            y={VB_HOEHE - 10}
            textAnchor="middle"
            fontSize={10.5}
            fill="#9fb0bd"
          >
            {formatDE(f * tMax, 0)}
          </text>
        ))}
        <text
          x={VB_BREITE - RAND.rechts}
          y={VB_HOEHE - 10}
          textAnchor="end"
          fontSize={10.5}
          fill="#9fb0bd"
        >
          s
        </text>

        {/* Referenzlinie */}
        {referenz && (
          <g>
            <line
              x1={RAND.links}
              x2={VB_BREITE - RAND.rechts}
              y1={y(referenz.wert)}
              y2={y(referenz.wert)}
              stroke="#efc16f"
              strokeWidth={1.3}
              strokeDasharray="6 5"
            />
            <text
              x={VB_BREITE - RAND.rechts}
              y={y(referenz.wert) - 5}
              textAnchor="end"
              fontSize={10.5}
              fill="#efc16f"
            >
              {referenz.label}
            </text>
          </g>
        )}

        {/* Serien */}
        {serien.map((s, i) => (
          <path
            key={s.name}
            d={pfade[i]}
            fill="none"
            stroke={s.farbe}
            strokeWidth={2}
            strokeDasharray={s.gestrichelt ? '6 4' : undefined}
          />
        ))}

        {/* Marker */}
        {markerIdx !== null && markerT !== null && (
          <g>
            <line
              x1={x(markerT)}
              x2={x(markerT)}
              y1={RAND.oben - 6}
              y2={VB_HOEHE - RAND.unten}
              stroke="#e8eef2"
              strokeWidth={1}
              strokeDasharray="3 3"
              opacity={0.7}
            />
            {serien.map((s) => (
              <circle
                key={s.name}
                cx={x(markerT)}
                cy={y(s.werte[markerIdx])}
                r={3.4}
                fill={s.farbe}
                stroke="#0c151c"
                strokeWidth={1.2}
              />
            ))}
            <g
              transform={`translate(${Math.min(
                Math.max(x(markerT), RAND.links + 60),
                VB_BREITE - RAND.rechts - 120
              )}, ${RAND.oben - 14})`}
            >
              <rect
                x={-56}
                y={-13}
                width={112}
                height={17}
                rx={4}
                fill="#172832"
                stroke="#223543"
              />
              <text
                textAnchor="middle"
                y={0}
                fontSize={10.5}
                fill="#e8eef2"
                fontFamily="Consolas, Menlo, monospace"
              >
                {serien
                  .map((s) => `${formatDE(s.werte[markerIdx], 1)}`)
                  .join(' / ')}{' '}
                t={formatDE(markerT, 0)} s
              </text>
            </g>
          </g>
        )}
      </svg>
      <div className="legende">
        {serien.map((s) => (
          <span key={s.name} className="legende-eintrag">
            <span
              className={`legende-strich${s.gestrichelt ? ' gestrichelt' : ''}`}
              style={{ background: s.farbe }}
              aria-hidden="true"
            />
            {s.name} [{einheit}]
          </span>
        ))}
        {referenz && (
          <span className="legende-eintrag">
            <span
              className="legende-strich gestrichelt"
              style={{ background: '#efc16f' }}
              aria-hidden="true"
            />
            {referenz.label}
          </span>
        )}
      </div>
    </figure>
  );
}