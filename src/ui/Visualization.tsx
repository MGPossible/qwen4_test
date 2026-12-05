/**
 * Bindet die Canvas-Szene an die Engine:
 * - requestAnimationFrame treibt NUR die Darstellung und den Echtzeit-Vorschub;
 * - die Physik rechnet in der Engine mit fixem Zeitschritt;
 * - ResizeObserver skaliert die Zeichenfläche (inkl. devicePixelRatio);
 * - prefers-reduced-motion wird beachtet (Teilchen ruhen, Pfeile zeigen weiter).
 */
import { useEffect, useRef } from 'react';
import { MembranSzene, type Ebenen } from '../render/scene';
import type { SimulationsEngine } from '../simulation/engine';

interface Props {
  engine: SimulationsEngine;
  ebenen: Ebenen;
  /** Wird bei Reset/Preset erhöht → Teilchenverteilung neu initialisieren. */
  resetToken: number;
}

export function Visualization({ engine, ebenen, resetToken }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const szeneRef = useRef<MembranSzene | null>(null);
  const ebenenRef = useRef<Ebenen>(ebenen);
  ebenenRef.current = ebenen;
  const reduzierteBewegungRef = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) {
      return;
    }
    const szene = new MembranSzene(canvas);
    szeneRef.current = szene;
    szene.resize();
    szene.zuruecksetzen(engine.state, engine.params);

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    reduzierteBewegungRef.current = mq.matches;
    const onMq = (e: MediaQueryListEvent) => {
      reduzierteBewegungRef.current = e.matches;
    };
    mq.addEventListener('change', onMq);

    const ro = new ResizeObserver(() => {
      szene.resize();
    });
    ro.observe(wrap);

    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dtEcht = Math.min(Math.max((now - last) / 1000, 0), 0.1);
      last = now;
      engine.weiter(dtEcht);
      szene.zeichnen(
        engine.state,
        engine.abgeleiteteGroessen(),
        engine.params,
        ebenenRef.current,
        dtEcht,
        reduzierteBewegungRef.current
      );
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      mq.removeEventListener('change', onMq);
      szeneRef.current = null;
    };
  }, [engine]);

  useEffect(() => {
    if (resetToken > 0) {
      szeneRef.current?.zuruecksetzen(engine.state, engine.params);
    }
  }, [resetToken, engine]);

  return (
    <div className="viz-wrap" ref={wrapRef}>
      <canvas
        ref={canvasRef}
        className="viz-canvas"
        role="img"
        aria-label="Simulierte Ansicht: eine Zelle mit semipermeabler Membran im Außenmedium. Alle Größen zusätzlich als Messwerte und Diagramme unterhalb."
      />
    </div>
  );
}