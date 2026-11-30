/**
 * Felles fokusflytting for avhuking og angre (2.2). Elementene finnes med
 * dataattributter, fordi ringen og snackbaren ikke eier skrivefeltet eller
 * den flytende knappen.
 */

/** Gir fokus til elementet og sier om det tok imot (skjulte elementer gjør ikke det). */
export function fokuser(element: HTMLElement | null | undefined): boolean {
  if (!element) return false;
  element.focus();
  return document.activeElement === element;
}

/** Skrivefeltet fra `lg`, ellers den flytende knappen «+ Ny oppgave». */
export function fokuserSkrivefeltEllerKnapp(): boolean {
  return (
    fokuser(document.querySelector<HTMLElement>("[data-skrivefelt]")) ||
    fokuser(document.querySelector<HTMLElement>("[data-ny-knapp]"))
  );
}

/** Lenken på kortet til oppgaven, når kortet står i lista og er synlig. */
export function fokuserKort(oppgaveId: string): boolean {
  return fokuser(document.querySelector<HTMLElement>(`a[data-oppgave-id="${CSS.escape(oppgaveId)}"]`));
}

/** Avkrysningsringene i lista (oppgaver og økter, 6.2), i rekkefølgen de står. */
export function ringer(): HTMLElement[] {
  return Array.from(document.querySelectorAll<HTMLElement>("button[data-ring-id], button[data-okt-ring]"));
}
