import type { Metadata } from "next";
import { Personvern } from "@/components/personvern";

export const metadata: Metadata = { title: "Personvern og data" };

/** Personvern og data (3.4). Nås fra Innstillinger og fra sidemenyen på PC. */
export default function PersonvernSide() {
  return <Personvern />;
}
