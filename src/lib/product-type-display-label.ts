/**
 * Etiquetas de `TypeProduct.nameTypeProduct` mostradas en UI.
 * Incluye renombres históricos por si la BD aún tiene textos largos o guiones distintos.
 */
const LEGACY_TO_DISPLAY: Record<string, string> = {
  "Caja (Manual / Valvulina) – Transmisión manual": "Caja (Manual/Valvulina)",
  "Caja (Manual / Valvulina) - Transmisión manual": "Caja (Manual/Valvulina)",
  "Caja (Manual / Valvulina)": "Caja (Manual/Valvulina)",
  "Transmisión (Automática / ATF) – Transmisión automática": "Transmisión (Automatica/7ATF)",
  "Transmisión (Automática / ATF) - Transmisión automática": "Transmisión (Automatica/7ATF)",
  "Transmisión (Automática / ATF)": "Transmisión (Automatica/7ATF)",
};

export function displayLabelForTypeProductName(storedName: string): string {
  return LEGACY_TO_DISPLAY[storedName] ?? storedName;
}
