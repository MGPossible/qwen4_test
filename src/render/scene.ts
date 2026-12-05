/**
 * Canvas-2D-Darstellung des Mikroskopfelds:
 *   - Zellmembran (Lipid-doppelschicht, schematisch) als Ring,
 *   - Wasserteilchen und gelöste Stoffe als Punktwolken (Brownsche Bewegung),
 *   - Flusspfeile für den Netto-Wasser-/Stofffluss,
 *   - Referenzkreis für das Startvolumen V0.
 *
 * WICHTIG (Modellstufe): Teilchenzahl und Teilchenwege sind ein
 * Maßstabsmodell (illustrativ). Die QUANTITATIVEN Flüsse kommen ausschließlich
 * aus dem Ose-Modell (simulation/model.ts); die Szene liest nur diesen Zustand.
 * Die Häufigkeit, mit der Teilchen die Membran passieren, ist an die berechneten
 * Flüsse gekoppelt, damit Animation und Messwerte konsistent bleiben.
 */

import { FARBE, mische } from './palette';
import {
  KONSTANTEN,
  type ModelState,
  type AbgeleiteteGroessen,
  type ModelParams
} from '../simulation/model';
import { celsiusToKelvin } from '../simulation/units';

export interface Ebenen {
  wasser: boolean;
  stoffe: boolean;
  pfeile: boolean;
  referenz: boolean;
}

interface Teilchen {
  x: number;
  y: number;
  vx: number;
  vy: number;
  art: 'wasser' | 'stoff';
}

const ZAHL_WASSER = 300;
const ZAHL_STOFF_MAX = 48;
const STOFF_PRO_MOLARITAET = 24; // Teilchen pro 300 mmol/L – Maßstabsfaktor

export class MembranSzene {
  private ctx: CanvasRenderingContext2D;
  private teilchen: Teilchen[] = [];
  private breite = 0;
  private hoehe = 0;
  private dpr = 1;

  constructor(private canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas-2D-Kontext nicht verfügbar');
    }
    this.ctx = ctx;
  }

  /** Skaliert die Zeichenfläche nach CSS-Größe und devicePixelRatio. */
  resize(): void {
    const cw = this.canvas.clientWidth;
    const ch = this.canvas.clientHeight;
    if (cw === 0 || ch === 0) {
      return;
    }
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    const ZielW = Math.round(cw * this.dpr);
    const ZielH = Math.round(ch * this.dpr);
    if (this.canvas.width !== ZielW || this.canvas.height !== ZielH) {
      this.canvas.width = ZielW;
      this.canvas.height = ZielH;
    }
    this.breite = cw;
    this.hoehe = ch;
  }

  /** Erzeugt Teilchenverteilung passend zum aktuellen Zustand (nach Reset). */
  zuruecksetzen(state: ModelState, params: ModelParams): void {
    this.teilchen = [];
    const geo = this.geometrie();
    if (!geo) {
      return;
    }
    const { cx, cy, rf, r } = geo;

    // Wasser: gleichmäßig im Feld (Anteil innen folgt statistisch der Fläche).
    for (let i = 0; i < ZAHL_WASSER; i++) {
      const p = this.zufallPunktImFeld(cx, cy, rf, r);
      this.teilchen.push({ ...p, vx: 0, vy: 0, art: 'wasser' });
    }

    // Gelöste Stoffe: Anzahl ∝ Stoffmenge (Maßstabsmodell, geklemmt).
    const nZelle = Math.round(
      Math.min(ZAHL_STOFF_MAX, (state.nz / (300 * KONSTANTEN.V0)) * STOFF_PRO_MOLARITAET)
    );
    const nAussen = Math.round(
      Math.min(ZAHL_STOFF_MAX, (state.na / (300 * KONSTANTEN.V0)) * STOFF_PRO_MOLARITAET)
    );
    for (let i = 0; i < nZelle; i++) {
      const p = this.zufallPunktImRing(cx, cy, 0, r * 0.92);
      this.teilchen.push({ ...p, vx: 0, vy: 0, art: 'stoff' });
    }
    for (let i = 0; i < nAussen; i++) {
      const p = this.zufallPunktImRing(cx, cy, r * 1.12, rf * 0.96);
      this.teilchen.push({ ...p, vx: 0, vy: 0, art: 'stoff' });
    }
    void params; // Temperatur wirkt nur über die Bewegungsgradstärke
  }

  private geometrie(): { cx: number; cy: number; rf: number; r: number } | null {
    if (this.breite === 0 || this.hoehe === 0) {
      return null;
    }
    const cx = this.breite / 2;
    const cy = this.hoehe / 2;
    const rf = 0.46 * Math.min(this.breite, this.hoehe);
    const r0 = 0.55 * rf;
    const r = r0 * Math.cbrt(state_Vz(this.letzterZustand) / KONSTANTEN.V0);
    return { cx, cy, rf, r: Math.max(6, r) };
  }

  private letzterZustand: ModelState | null = null;

  /**
   * Ein Frame zeichnen.
   * @param dtEcht Echtzeit seit letztem Frame (nur für Bildrate-unabhängige
   *        Brownsche Bewegung; die Physik kommt aus der Engine).
   */
  zeichnen(
    state: ModelState,
    abgeleitet: AbgeleiteteGroessen,
    params: ModelParams,
    ebenen: Ebenen,
    dtEcht: number,
    reduzierteBewegung: boolean
  ): void {
    this.letzterZustand = state;
    this.resize();
    const geo = this.geometrie();
    if (!geo) {
      return;
    }
    const { ctx } = this;
    const { cx, cy, rf, r } = geo;

    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.breite, this.hoehe);

    // --- Feld (Mikroskopblick) ---
    ctx.beginPath();
    ctx.arc(cx, cy, rf, 0, Math.PI * 2);
    ctx.fillStyle = FARBE.feldBg;
    ctx.fill();

    const vignette = ctx.createRadialGradient(cx, cy, rf * 0.55, cx, cy, rf);
    vignette.addColorStop(0, 'rgba(0,0,0,0)');
    vignette.addColorStop(1, 'rgba(0,0,0,0.38)');
    ctx.fillStyle = vignette;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, rf, 0, Math.PI * 2);
    ctx.strokeStyle = FARBE.kontur;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Zellinneres leicht erwärmt tönen (subtil, kein Farbcodes-Ersatz für Labels).
    if (r > 8) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(239, 193, 111, 0.05)';
      ctx.fill();
    }

    // --- Referenzkreis V0 ---
    if (ebenen.referenz) {
      const r0 = 0.55 * rf;
      ctx.save();
      ctx.beginPath();
      ctx.setLineDash([5, 6]);
      ctx.arc(cx, cy, r0, 0, Math.PI * 2);
      ctx.strokeStyle = FARBE.gold;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = FARBE.gold;
      ctx.font = '11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('V₀ (Startvolumen)', cx, cy - r0 - 6);
    }

    // --- Teilchen aktualisieren (nur bei voller Bewegung) ---
    if (!reduzierteBewegung) {
      this.aktualisiereTeilchen(state, abgeleitet, params, dtEcht, cx, cy, rf, r);
    }

    // --- Teilchen zeichnen ---
    if (ebenen.wasser) {
      ctx.fillStyle = FARBE.wasser;
      for (const t of this.teilchen) {
        if (t.art !== 'wasser') continue;
        ctx.beginPath();
        ctx.arc(t.x, t.y, 1.7, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (ebenen.stoffe) {
      for (const t of this.teilchen) {
        if (t.art !== 'stoff') continue;
        const innen = Math.hypot(t.x - cx, t.y - cy) < r;
        ctx.beginPath();
        ctx.arc(t.x, t.y, 2.6, 0, Math.PI * 2);
        ctx.fillStyle = innen ? FARBE.gold : FARBE.violett;
        ctx.fill();
      }
    }

    // --- Membran (Lipid-doppelschicht, schematisch) ---
    this.zeichneMembran(ctx, cx, cy, r, abgeleitet, state);

    // --- Flusspfeile ---
    if (ebenen.pfeile && !state.lyse) {
      this.zeichnePfeile(ctx, cx, cy, r, abgeleitet, params);
    }

    // --- Beschriftungen ---
    ctx.textAlign = 'center';
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillStyle = FARBE.text;
    ctx.fillText('Zelle', cx, cy - Math.max(r, 26) + 18);
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillStyle = FARBE.textDim;
    ctx.fillText('Außenmedium', cx, cy + rf - 12);

    ctx.textAlign = 'left';
    ctx.font = '10px system-ui, sans-serif';
    ctx.fillStyle = FARBE.textDim;
    ctx.fillText('Teilchenzahl: Maßstabsmodell (illustrativ)', 10, this.hoehe - 10);
  }

  // -------------------------------------------------------------------------

  private zeichneMembran(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    r: number,
    abgeleitet: AbgeleiteteGroessen,
    state: ModelState
  ): void {
    const spannungFaktor = Math.min(1, abgeleitet.tension / 5e5);
    const grund = state.lyse ? FARBE.violett : FARBE.membran;
    const farbe = state.lyse
      ? FARBE.violett
      : mische(FARBE.tuerkis, FARBE.gold, spannungFaktor);
    void grund;

    ctx.save();
    if (state.lyse) {
      // Berstung: unterbrochener Ring.
      ctx.setLineDash([9, 13]);
      ctx.strokeStyle = FARBE.violett;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = FARBE.violett;
      ctx.font = '600 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Membran geplatzt (Lyse)', cx, cy + r + 18);
      return;
    }

    // Doppelschicht: zwei Kreise mit Köpfchen (schematisch).
    if (spannungFaktor > 0.05) {
      ctx.shadowColor = FARBE.gold;
      ctx.shadowBlur = 10 * spannungFaktor;
    }
    ctx.strokeStyle = farbe;
    ctx.lineWidth = 1.8;
    for (const dr of [-2.5, 2.5]) {
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(3, r + dr), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.shadowBlur = 0;

    ctx.fillStyle = farbe;
    const schritte = 44;
    for (let i = 0; i < schritte; i++) {
      const a = (i / schritte) * Math.PI * 2;
      for (const dr of [-2.5, 2.5]) {
        ctx.beginPath();
        ctx.arc(
          cx + Math.cos(a) * Math.max(3, r + dr),
          cy + Math.sin(a) * Math.max(3, r + dr),
          1.5,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
    }
    ctx.restore();
  }

  private zeichnePfeile(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    r: number,
    abgeleitet: AbgeleiteteGroessen,
    params: ModelParams
  ): void {
    // Wasserflusspfeile (durchgehende Linie, Türkis).
    if (Math.abs(abgeleitet.Jv) > 1e-12) {
      const richtung = abgeleitet.Jv > 0 ? 1 : -1; // 1 = in die Zelle
      const laenge = 7 + 17 * Math.min(1, Math.abs(abgeleitet.Jv) / 1e-8);
      ctx.strokeStyle = FARBE.tuerkis;
      ctx.fillStyle = FARBE.tuerkis;
      ctx.lineWidth = 2.4;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
        const ux = Math.cos(a);
        const uy = Math.sin(a);
        const innen = r + 7;
        const aussen = r + 7 + laenge;
        const x1 = cx + ux * (richtung > 0 ? aussen : innen - laenge);
        const y1 = cy + uy * (richtung > 0 ? aussen : innen - laenge);
        const x2 = cx + ux * (richtung > 0 ? innen : innen - laenge);
        const y2 = cy + uy * (richtung > 0 ? innen : innen - laenge);
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        // Pfeilkopf
        const k = 5;
        ctx.beginPath();
        ctx.moveTo(x2, y2);
        ctx.lineTo(x2 - ux * k - uy * k * 0.6, y2 - uy * k + ux * k * 0.6);
        ctx.lineTo(x2 - ux * k + uy * k * 0.6, y2 - uy * k - ux * k * 0.6);
        ctx.closePath();
        ctx.fill();
      }
      ctx.font = '600 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        richtung > 0 ? 'H₂O →' : '← H₂O',
        cx,
        cy - r - 14
      );
    }

    // Stoffflusspfeile (gestrichelt, Violett), nur bei permeabler Membran.
    // Richtung wie bei Wasser: Pfeil zeigt in Fließrichtung der Teilchen.
    if (params.permeabel && Math.abs(abgeleitet.Js) > 1e-9) {
      const richtung = abgeleitet.Js > 0 ? 1 : -1; // 1 = in die Zelle
      const laenge = 7 + 15 * Math.min(1, Math.abs(abgeleitet.Js) / 3e-6);
      ctx.strokeStyle = FARBE.violett;
      ctx.fillStyle = FARBE.violett;
      ctx.lineWidth = 1.8;
      ctx.setLineDash([4, 4]);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const ux = Math.cos(a);
        const uy = Math.sin(a);
        const startRad = richtung > 0 ? r + 9 + laenge : r - 9 - laenge;
        const endeRad = richtung > 0 ? r + 9 : r - 9;
        const x1 = cx + ux * startRad;
        const y1 = cy + uy * startRad;
        const x2 = cx + ux * endeRad;
        const y2 = cy + uy * endeRad;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        // Pfeilkopf
        ctx.setLineDash([]);
        const k = 4.5;
        ctx.beginPath();
        ctx.moveTo(x2, y2);
        ctx.lineTo(x2 - ux * k - uy * k * 0.6, y2 - uy * k + ux * k * 0.6);
        ctx.lineTo(x2 - ux * k + uy * k * 0.6, y2 - uy * k - ux * k * 0.6);
        ctx.closePath();
        ctx.fill();
        ctx.setLineDash([4, 4]);
      }
      ctx.setLineDash([]);
      ctx.font = '600 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        richtung > 0 ? 'gelöster Stoff → in die Zelle' : 'gelöster Stoff ← aus der Zelle',
        cx,
        cy + r + 32
      );
    }
  }

  private aktualisiereTeilchen(
    state: ModelState,
    abgeleitet: AbgeleiteteGroessen,
    params: ModelParams,
    dtEcht: number,
    cx: number,
    cy: number,
    rf: number,
    r: number
  ): void {
    const dt = Math.min(Math.max(dtEcht, 0), 0.05);
    if (dt <= 0) {
      return;
    }
    const T = celsiusToKelvin(params.temperaturC);
    const speedBasis = 26 * Math.sqrt(T / 298.15); // px/s, ∝ √T (illustrativ)

    for (const t of this.teilchen) {
      // Brownseudo: zufällige Stöße, dann Dämpfung.
      t.vx += (Math.random() - 0.5) * 130 * dt;
      t.vy += (Math.random() - 0.5) * 130 * dt;
      t.vx *= 1 - 1.2 * dt;
      t.vy *= 1 - 1.2 * dt;
      const speed = Math.hypot(t.vx, t.vy);
      const maxSpeed = speedBasis * 1.5;
      if (speed > maxSpeed) {
        t.vx = (t.vx / speed) * maxSpeed;
        t.vy = (t.vy / speed) * maxSpeed;
      }
      t.x += t.vx * dt;
      t.y += t.vy * dt;

      // Feldrand: reflektieren.
      const dx = t.x - cx;
      const dy = t.y - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > rf - 4) {
        const nx = dx / dist;
        const ny = dy / dist;
        const vn = t.vx * nx + t.vy * ny;
        if (vn > 0) {
          t.vx -= 2 * vn * nx;
          t.vy -= 2 * vn * ny;
        }
        t.x = cx + nx * (rf - 4.5);
        t.y = cy + ny * (rf - 4.5);
      }

      // Membran: undurchlässig → abprallen (beide Teilchenarten).
      if (!state.lyse) {
        const undurchlaessigStoff = t.art === 'stoff' && !params.permeabel;
        if (undurchlaessigStoff || t.art === 'wasser') {
          const dist2 = Math.hypot(t.x - cx, t.y - cy);
          if (Math.abs(dist2 - r) < 3) {
            const innen = dist2 < r;
            const ziel = innen ? r - 3.4 : r + 3.4;
            const nx = (t.x - cx) / Math.max(dist2, 1e-6);
            const ny = (t.y - cy) / Math.max(dist2, 1e-6);
            t.x = cx + nx * ziel;
            t.y = cy + ny * ziel;
            const vn = t.vx * nx + t.vy * ny;
            if ((innen && vn < 0) || (!innen && vn > 0)) {
              t.vx -= 2 * vn * nx;
              t.vy -= 2 * vn * ny;
            }
          }
        }
      }
    }

    // Fluxgekoppelte Membran-Wechsel-Ereignisse (illustrative Häufigkeit,
    // Richtung und Stärke folgen dem berechneten Fluss).
    if (!state.lyse) {
      this.membranwechselwirkungen(abgeleitet, dt, cx, cy, rf, r);
    }
  }

  private membranwechselwirkungen(
    abgeleitet: AbgeleiteteGroessen,
    dt: number,
    cx: number,
    cy: number,
    rf: number,
    r: number
  ): void {
    const wasserWasser = this.teilchen.filter((t) => t.art === 'wasser');
    const stoffe = this.teilchen.filter((t) => t.art === 'stoff');

    const verschiebe = (liste: Teilchen[], vonInnen: boolean) => {
      const kandidaten = liste.filter((t) => {
        const d = Math.hypot(t.x - cx, t.y - cy);
        return vonInnen ? d < r : d >= r;
      });
      if (kandidaten.length === 0) {
        return;
      }
      const t = kandidaten[Math.floor(Math.random() * kandidaten.length)];
      const ziel = vonInnen
        ? this.zufallPunktImRing(cx, cy, r + 4, rf * 0.95)
        : this.zufallPunktImRing(cx, cy, 4, r - 4);
      t.x = ziel.x;
      t.y = ziel.y;
      t.vx = 0;
      t.vy = 0;
    };

    // Wasser: Rate ∝ |Jv| (Skalierung kalibriert auf sichtbare, nicht überladene Animation).
    const rateW = Math.min(22, Math.abs(abgeleitet.Jv) / 4e-10);
    let pW = rateW * dt;
    while (pW > 0) {
      if (Math.random() < Math.min(1, pW)) {
        verschiebe(wasserWasser, abgeleitet.Jv < 0); // Jv>0: außen→innen
      }
      pW -= 1;
    }

    // Stoff (nur permeabel): Rate ∝ |Js|.
    if (Math.abs(abgeleitet.Js) > 1e-9) {
      const rateS = Math.min(14, Math.abs(abgeleitet.Js) / 2.2e-7);
      let pS = rateS * dt;
      while (pS > 0) {
        if (Math.random() < Math.min(1, pS)) {
          verschiebe(stoffe, abgeleitet.Js < 0); // Js>0: außen→innen
        }
        pS -= 1;
      }
    }
  }

  private zufallPunktImFeld(
    cx: number,
    cy: number,
    rf: number,
    r: number
  ): { x: number; y: number } {
    // Gleichflächig im Feld, aber nicht exakt auf der Membran.
    for (let i = 0; i < 8; i++) {
      const a = Math.random() * Math.PI * 2;
      const rad = Math.sqrt(Math.random()) * (rf - 6);
      const x = cx + Math.cos(a) * rad;
      const y = cy + Math.sin(a) * rad;
      if (Math.abs(rad - r) > 4) {
        return { x, y };
      }
    }
    return { x: cx + (rf - 8), y: cy };
  }

  private zufallPunktImRing(
    cx: number,
    cy: number,
    rMin: number,
    rMax: number
  ): { x: number; y: number } {
    if (rMax <= rMin) {
      return { x: cx, y: cy };
    }
    const a = Math.random() * Math.PI * 2;
    const rad = Math.sqrt(
      rMin * rMin + Math.random() * (rMax * rMax - rMin * rMin)
    );
    return { x: cx + Math.cos(a) * rad, y: cy + Math.sin(a) * rad };
  }
}

/** Hilfsfunktion: letztes Known-Volumen für die Geometrie (Setzer unten). */
function state_Vz(s: ModelState | null): number {
  return s ? s.Vz : KONSTANTEN.V0;
}