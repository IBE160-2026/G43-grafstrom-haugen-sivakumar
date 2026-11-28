import type { Metadata } from "next";
import { Arkivliste } from "@/components/arkivliste";
import { ARKIV_FORKLARING } from "@/kjerne/arkiv";

export const metadata: Metadata = { title: "Arkiv" };

/**
 * Arkiv (FR-29–32, UX-DR16). Overskriften og forklaringen står i glødsonen;
 * lista ligger under, på opak flate. Overskriften kan få fokus når den siste
 * raden er gjenopprettet.
 */
export default function Arkiv() {
  return (
    <>
      <h1 tabIndex={-1} data-arkiv-overskrift className="text-greeting focus-visible:outline-none">
        Arkiv
      </h1>
      <p className="mt-1 text-text-on-glow">{ARKIV_FORKLARING}</p>
      <Arkivliste />
    </>
  );
}
