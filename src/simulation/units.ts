/**
 * Zentrale Einheiten und Umrechnungsfaktoren.
 *
 * Intern wird durchgängig SI gerechnet:
 *   - Volumen: m³
 *   - Stoffmenge: mol
 *   - Konzentration: mol/m³  (1 mmol/L ≡ 1 mol/m³ – numerisch identisch)
 *   - Druck: Pa
 *   - Temperatur: K (UI zeigt °C)
 *
 * Umgerechnet wird ausschließlich hier; UI-Komponenten formatieren nur noch
 * (siehe formatDE) und ändern keine Berechnungswerte.
 */

/** Gaskonstante R, CODATA 2018. Quelle/Referenz: CODATA-Empfehlung (Theorie/Konstante). */
export const R_GAS = 8.314462618; // J/(mol·K)

/** Molare Masse Wasser, Standard-Atomgewichte (Theorie/Konstante). */
export const MOLARMASSWASSER_G_PRO_MOL = 18.015;

/** Dichte Wasser bei ca. 25 °C (Theorie/Konstante, gerundet). */
export const DICHTWASSER_KG_PRO_M3 = 997.0;

/** Molares Volumen Wasser ≈ 18,07 cm³/mol bei 25 °C (aus den beiden Werten oben). */
export const MOLVOLUMWASSER_M3_PRO_MOL =
  MOLARMASSWASSER_G_PRO_MOL / 1000 / DICHTWASSER_KG_PRO_M3; // ≈ 1,807e-5 m³/mol

export function celsiusToKelvin(c: number): number {
  return c + 273.15;
}

export function kelvinToCelsius(k: number): number {
  return k - 273.15;
}

/** m³ → mL */
export function m3ToMl(v: number): number {
  return v * 1e6;
}

/** m³ → µL */
export function m3ToUl(v: number): number {
  return v * 1e9;
}

/** m³/s → µL/min */
export function m3sToUlmIn(v: number): number {
  return v * 1e9 * 60;
}

/** mol/s → mmol/min */
export function molSToMmolMin(v: number): number {
  return v * 1e3 * 60;
}

/** Pa → kPa */
export function paTokpa(p: number): number {
  return p / 1e3;
}

/**
 * Deutsche Zahlformatierung (Komma als Dezimaltrennzeichen).
 * Wird ausschließlich bei der Ausgabe verwendet, nie in der Berechnung.
 */
export function formatDE(value: number, digits: number): string {
  if (!Number.isFinite(value)) {
    return '–';
  }
  // -0 und Werte, die auf die angezeigten Nachkommastellen zu 0 runden,
  // sollen nie als "-0,000" erscheinen.
  const schwelle = Math.pow(10, -digits) / 2;
  if (Math.abs(value) < schwelle) {
    value = 0;
  }
  return new Intl.NumberFormat('de-DE', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits
  }).format(value);
}

/**
 * Liest eine Benutzereingabe (Komma oder Punkt) und begrenzt sie auf
 * [min, max]. Rückgabe: number | null (null = ungültige Eingabe).
 */
export function parseClamped(input: string, min: number, max: number): number | null {
  const normalized = input.trim().replace(',', '.');
  if (normalized === '') {
    return null;
  }
  const value = Number(normalized);
  if (!Number.isFinite(value)) {
    return null;
  }
  return Math.min(max, Math.max(min, value));
}