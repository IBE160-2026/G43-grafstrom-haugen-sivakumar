import { LåsIkon } from "@/components/ikoner";
import { visTid } from "@/kjerne/hendelser";
import type { Hendelse } from "@/kjerne/skjema";

/**
 * Hendelsesraden (`event-row`, FR-48) øverst i «I dag»: kortflate med kant i
 * `border-subtle`, uten avkrysningsring. Klokkeslettet står først, med
 * «(+1 dag)» når hendelsen slutter neste dag, så tittelen. Med 🔒 vises
 * låsikonet med skjermlesertekst, som på oppgavekortet. Raden er ikke
 * klikkbar ennå; detaljen på `?hendelse=<id>` kommer i 5.5.
 */
export function Hendelsesrad({ hendelse }: { hendelse: Hendelse }) {
  return (
    <div
      data-hendelse-id={hendelse.id}
      className="flex items-baseline gap-3 rounded-lg border border-border-subtle bg-surface-raised p-3"
    >
      <span className="shrink-0 text-meta text-text-muted">{visTid(hendelse)}</span>
      <p className="min-w-0 flex-1 text-task-title break-words">
        {hendelse.tittel}
        {hendelse.skjulTittelForKi && (
          <>
            {" "}
            <LåsIkon className="inline size-3.5 align-[-1px] text-text-muted" />
            <span className="sr-only">Skjult for KI</span>
          </>
        )}
      </p>
    </div>
  );
}
