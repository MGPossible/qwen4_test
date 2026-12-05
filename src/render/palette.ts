/**
 * Stabile semantische Farbzordnung (Design-System):
 *   Türkis  = Wasser / primärer Mess- und Interaktionsakzent
 *   Gold    = Zellinhaltsstoffe, Schwellen, Referenz (V0)
 *   Violett = Außenmedium-Stoff, Sonderzustand (Lyse)
 * Farben sind nie der einzige Informationsträger (zusätzlich Form/Label/Linienform).
 */
export const FARBE = {
  seitenBg: '#0c151c',
  feldBg: '#0e1a23',
  panel: '#111f28',
  erhoebt: '#172832',
  kontur: '#223543',
  text: '#e8eef2',
  textDim: '#9fb0bd',
  tuerkis: '#67d4cb',
  gold: '#efc16f',
  violett: '#9b8cff',
  wasser: '#a9dfe9',
  membran: '#9fc3d1',
  membranGesperrt: '#c98f8f'
} as const;

/** Linearer Farbmischungsfaktor 0..1 zwischen zwei Hex-Farben (für Spannungsfärbung). */
export function mische(a: string, b: string, f: number): string {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const fr = Math.min(1, Math.max(0, f));
  const r = Math.round((((pa >> 16) & 255) * (1 - fr)) + (((pb >> 16) & 255) * fr));
  const g = Math.round((((pa >> 8) & 255) * (1 - fr)) + (((pb >> 8) & 255) * fr));
  const bl = Math.round(((pa & 255) * (1 - fr)) + ((pb & 255) * fr));
  return `rgb(${r},${g},${bl})`;
}