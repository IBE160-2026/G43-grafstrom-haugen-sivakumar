import { useStore } from "zustand";
import { createStore, type StoreApi } from "zustand/vanilla";
import { GJELDENDE_SAMTYKKEVERSJON } from "@/kjerne/samtykke";
import {
  dokumentSkjema,
  hendelseSkjema,
  nyttDokument,
  oppgaveSkjema,
  øktSkjema,
  type Dokument,
  type Innstillinger,
  type Samtykke,
  type Økt,
} from "@/kjerne/skjema";
import { ryddArkiv } from "@/kjerne/arkiv";
import { importert } from "@/kjerne/import";
import { TOMT_FILTER, type Filter } from "@/kjerne/filter";
import {
  endretOppgave,
  likeUtkast,
  nyOppgave,
  sjekkUtkast,
  utenOppgaver,
  utkastFra,
  type Utkast,
} from "@/kjerne/oppgave";
import { endreSerie, foldUt, slettSerie, validerGjentakelse, validerHendelse, type Omfang } from "@/kjerne/hendelser";
import { endretØkt, nyØkt, validerØkt, type Øktutkast } from "@/kjerne/okt-utkast";
import { hendelsesfelter, nyHendelse, uendretHendelse, type Hendelsesskjemautkast } from "@/kjerne/hendelsesutkast";
import { erFastEtikett } from "@/kjerne/prosjekter";
import type { Forespørsel, KiSvar } from "@/kjerne/ki-kontrakt";
import {
  mottaKiSvar,
  utenPasserteØktforslag,
  utenVentendeKall,
  utenØktforslagVedFristendring,
  ønskerVedLagring,
} from "@/kjerne/ki-trigger";
import {
  besvarFelt,
  godtaAlle,
  godtaFelt,
  godtaØktforslag as godtattØktforslag,
  utenForslagForEndredeFelt,
} from "@/kjerne/ki-forslag";
import { nyTidKall, nyTidSvar, type NyTid } from "@/kjerne/ny-tid";
import type { Feltnavn } from "@/kjerne/reserve";
import { spørKi as standardSpørKi } from "@/lib/ki/klient";
import { tidsstempel } from "@/lib/klokke";
import { lagring as standardLagring, type Lagring, type LesResultat } from "@/lib/storage";

export type Status = "laster" | "klar" | "for-ny" | "ugyldig";

/** Snackbaren «Flyttet til Arkiv · Angre» (2.2). Ny `id` for hver avhuking. */
export type Snackbar = { id: string; oppgaveId: string };

/**
 * *Foreslå ny tid* på én økt (6.9, beslutning 2): kallet venter, KI har
 * foreslått en tid, eller KI svarte ikke. Bare i minnet.
 */
export type NyTidVisning =
  | { type: "venter"; kallId: string }
  | { type: "forslag"; tid: NyTid }
  | { type: "ingen" };

export type Tilstand = {
  status: Status;
  /** Dokumentet i minnet. `null` før innlasting og på feilsiden. */
  dokument: Dokument | null;
  /** Rådataene som ikke kunne leses (`for-ny`/`ugyldig`), for nedlasting. */
  rå: string | null;
  /** Settes av `lib/klokke.ts` ved oppstart og hvert minutt. Lagres ikke. */
  nå: Date | null;
  /** Viser lagringsbanneret. */
  lagringFeilet: boolean;
  /** Lesingen feilet: ingenting skrives resten av økta. */
  skrivingSperret: boolean;
  /**
   * Det som vises, delt av Oppgaver og Kalender (AD-17). Lagres aldri og
   * nullstilles ved omlasting. `søk` er teksten i søkefeltet (2.6). `utkast` er
   * skjemaet «Ny oppgave» som ikke er lagret ennå (1.6), eller `null`, og
   * `hendelsesutkast` det samme for «Ny hendelse» (5.3). Begge står til
   * Lagre eller *Forkast*, så hver modus beholder feltene sine ved bytte.
   * `åpnetFraListe` er satt når et kort i lista åpnet detaljen (1.7), så
   * lukking kan gå tilbake i historikken i stedet for å legge til en ny `/`.
   * `snackbar` er «Flyttet til Arkiv · Angre» etter siste avhuking (2.2), og
   * `avhukes` er id-ene til kort som animeres før `fullfør`, så ringen står
   * fylt også når kortet monteres på nytt.
   */
  visning: {
    filter: Filter;
    søk: string;
    utkast: Utkast | null;
    hendelsesutkast: Hendelsesskjemautkast | null;
    åpnetFraListe: boolean;
    snackbar: Snackbar | null;
    avhukes: string[];
    /** «Importen er fullført.» på steg 1 i oppsettet (3.7). Lagres aldri. */
    importert: boolean;
    /** *Foreslå ny tid* per øktId (6.9, beslutning 2). Lagres aldri. */
    nyTid: Readonly<Record<string, NyTidVisning>>;
  };

  lastInn(): void;
  settNå(nå: Date): void;
  /** Leser dokumentet på nytt etter at en annen fane har skrevet. */
  lastPåNytt(): void;
  /**
   * Sletter alt i nettleseren og starter med et nytt dokument (FR-40). Også
   * visningen settes tilbake (3.6). Gjør ingenting ved sperret skriving.
   */
  slettAlleData(): void;
  /** Lagrer fornavnet trimmet. Tomt (eller bare mellomrom) gir `profil: null`. */
  settFornavn(fornavn: string): void;
  /** Bytter mellom lys, mørk og «følg systemet». */
  settModus(modus: Innstillinger["modus"]): void;
  /** Bytter fargetema (2.8). */
  settTema(tema: Innstillinger["tema"]): void;
  /** «Send aldri notater til KI» (FR-39, 3.4): lagres i `innstillinger`. */
  settSendAldriNotater(verdi: boolean): void;
  /** «Send hendelsestitler til KI» (FR-39, 5.3): lagres i `innstillinger`. */
  settSendHendelsestitler(verdi: boolean): void;
  /** Fjerner prosjektnavnet fra alle oppgaver som har akkurat det navnet (2.7). */
  slettProsjekt(navn: string): void;
  /** Lagrer KI-valget med tidspunkt fra `nå` og gjeldende tekstversjon (3.3). */
  settSamtykke(svar: NonNullable<Samtykke>["svar"]): void;
  /** Endrer valgene som er med i `endring`, og beholder resten (2.5). */
  settFilter(endring: Partial<Filter>): void;
  /** Fjerner etikett og alle valg fra filterarket (2.5). */
  nullstillFilter(): void;
  /** Setter søketeksten slik den står i feltet (2.6). Lagres aldri. */
  settSøk(søk: string): void;
  /** Setter eller tømmer utkastet til en ny oppgave (1.6). Lagres aldri. */
  settUtkast(utkast: Utkast | null): void;
  /**
   * Lagrer en ny oppgave fra utkastet og tømmer `visning.utkast` (1.6). Gir
   * `id`, eller `null` ved tom tekst, sperret skriving, før innlasting og
   * uten `nå`. Da endres ingenting.
   */
  opprettOppgave(utkast: Utkast): string | null;
  /** Setter eller tømmer utkastet til en ny hendelse (5.3). Lagres aldri. */
  settHendelsesutkast(utkast: Hendelsesskjemautkast | null): void;
  /**
   * Lagrer en ny hendelse med trimmet tittel (FR-44, 5.3) og tømmer begge
   * utkastene. Med Gjenta ≠ Ingen (FR-46, 5.7) foldes serien ut til én rad
   * per gang (`foldUt`) med `createdAt` = `nå`. Gir id-en til (første
   * forekomst av) hendelsen, eller `null` ved ugyldig utkast eller
   * gjentakelse, sperret skriving, før innlasting og uten `nå`. Hver rad
   * sjekkes med `hendelseSkjema`, og alt lagres, eller ingenting.
   */
  opprettHendelse(utkast: Hendelsesskjemautkast): string | null;
  /**
   * Lagrer feltene fra «Endre hendelse» på hendelsen `id` (FR-64, 5.5) med
   * trimmet tittel, etter reglene i `endreSerie` (FR-47, 5.7): en
   * enkelthendelse beholder `id`, `createdAt`, `seriesId` og `gjentakelse`.
   * I en serie løsner `"denne"` raden fra serien, og `"senere"` endrer
   * tittel, tid og 🔒 på radene fra og med datoen. En berørt serie som står
   * igjen med bare én rad, løsnes (`seriesId` og `gjentakelse` blir `null`).
   * Gir `false` ved ukjent id, ugyldig utkast, ny dato med `"senere"`,
   * sperret skriving og før innlasting, og `true` uten å skrive når
   * ingenting er endret (tittelen trimmes på begge sider). Alle radene
   * sjekkes med `hendelseSkjema` før lagring. Rører ikke
   * `visning.hendelsesutkast`.
   */
  endreHendelse(id: string, utkast: Hendelsesskjemautkast, omfang?: Omfang): boolean;
  /**
   * Sletter hendelsen `id` (FR-64, 5.5), eller med `"senere"` også de senere
   * forekomstene i serien (FR-47, 5.7, `slettSerie`). Gir `false` (og endrer
   * ingenting) ved ukjent id, sperret skriving og før innlasting. Står serien
   * igjen med bare én rad, løsnes den (`seriesId` og `gjentakelse` blir
   * `null`). Kan ikke angres.
   */
  slettHendelse(id: string, omfang?: Omfang): boolean;
  /**
   * Legger til en økt studenten har valgt selv (FR-51, 6.1) på den aktive
   * oppgaven `oppgaveId`, med `kilde: "manuell"`. Ingen grenser fra FR-49 og
   * ingen KI-kall. Gir `false` (og endrer ingenting) ved ukjent eller
   * fullført oppgave, ugyldig utkast, sperret skriving, før innlasting og
   * uten `nå`.
   */
  leggTilØkt(oppgaveId: string, utkast: Øktutkast): boolean;
  /**
   * *Endre tid* på økta `id` (FR-64, 6.2): bare `dato`, `start` og `slutt`
   * endres; `id`, `kilde`, `avhuket` og `createdAt` beholdes. Samme
   * validering som `leggTilØkt`, ingen grenser og ingen KI-kall. Gir `false`
   * (og endrer ingenting) ved ukjent økt, fullført eller manglende oppgave,
   * ugyldig utkast, sperret skriving og før innlasting, og `true` uten å
   * skrive når ingenting er endret. Når den gir `true`, forsvinner forslaget
   * eller meldingen fra *Foreslå ny tid* på økta (6.9).
   */
  endreØktTid(id: string, utkast: Øktutkast): boolean;
  /**
   * *Foreslå ny tid* på økta `id` (6.9, FR-53): sender `{ type: "nyTid",
   * øktId, varighet, utdrag }` gjennom `spørKi` (kallgrensen gjelder) og
   * setter `visning.nyTid[id]` til `venter`. Svaret blir `forslag` eller
   * `ingen`, eller forkastes stille (`nyTidSvar`). Kallet rører ikke
   * oppgaven: ikke `ventendeKall`, ikke `forslag` og ikke `mottaKiSvar`. Et
   * forslag eller en melding som står, erstattes. Gir `false` (og sender
   * ikke) når et kall alt venter på økta, når knappen ikke vises
   * (`visForeslåNyTid`), ved sperret skriving, før innlasting og uten `nå`.
   */
  foreslåNyTid(id: string): boolean;
  /**
   * *Godta* på forslaget fra *Foreslå ny tid* (6.9): `endreØktTid` med den
   * foreslåtte tiden, så id, `kilde` og `avhuket` beholdes. Gir `false` når
   * økta ikke har et forslag, eller `endreØktTid` gir `false`.
   */
  godtaNyTid(id: string): boolean;
  /**
   * Glemmer *Foreslå ny tid* på økta `id`, eller på alle økter uten `id`
   * (6.9, beslutning 2). Et svar som kommer senere, forkastes.
   */
  glemNyTid(id?: string): void;
  /**
   * Sletter økta `id` (FR-64, 6.2). n/N regnes på nytt av kjernen. Gir
   * `false` (og endrer ingenting) ved ukjent økt, fullført oppgave, sperret
   * skriving og før innlasting. Kan ikke angres.
   */
  slettØkt(id: string): boolean;
  /**
   * Ringen på øktkortet (FR-56, 6.2), som en bryter: setter `avhuket` til
   * `nå` når økta ikke er huket av, ellers tilbake til `null`. Oppgaven
   * fullføres ikke. Gir `false` (og endrer ingenting) ved ukjent økt,
   * fullført oppgave, sperret skriving, før innlasting og uten `nå`.
   */
  hukAvØkt(id: string): boolean;
  /** Setter om detaljen ble åpnet fra et kort i lista (1.7). Lagres aldri. */
  settÅpnetFraListe(åpnet: boolean): void;
  /**
   * Lagrer feltene fra Endre-skjemaet på oppgaven `id` (FR-6, 1.7). Gir
   * `false` ved ukjent id, ugyldig utkast, sperret skriving og før
   * innlasting, og `true` uten å skrive når ingenting er endret. Rører ikke
   * `visning.utkast`. Felt hun har endret (etikett, prioritet, sammendrag)
   * mister KI-forslaget sitt (bugfiks 2026-12-01), og endret eller fjernet
   * frist forkaster ubesvarte øktforslag (6.5).
   */
  endreOppgave(id: string, utkast: Utkast): boolean;
  /**
   * Godtar KI-forslaget til `felt` på oppgaven `id` (FR-9/FR-11, 4.6):
   * verdien settes og forslaget fjernes. Gir `false` (og endrer ingenting)
   * ved ukjent id, felt uten forslag, sperret skriving og før innlasting.
   * Starter ingen KI-kall.
   */
  godtaForslag(id: string, felt: Feltnavn): boolean;
  /**
   * *Godta alle* (4.6, 6.6): som `godtaForslag` for alle feltforslagene, og
   * som `godtaØktforslag` for alle øktforslagene som ikke har startet, i én
   * skriving. Uten `nå` godtas bare feltene.
   */
  godtaAlleForslag(id: string): boolean;
  /**
   * Godtar øktforslaget `forslagId` på oppgaven `oppgaveId` (FR-50, 6.6): en
   * økt med `kilde: "ki"` legges i `økter` og forslaget fjernes, i én
   * skriving. Med `utkast` (*Endre*, beslutning 1) får økta tiden derfra.
   * Gir `false` (og endrer ingenting) ved ukjent oppgave eller forslag,
   * fullført oppgave, forslag som har startet, ugyldig utkast, sperret
   * skriving, før innlasting og uten `nå`. Starter ingen KI-kall.
   */
  godtaØktforslag(oppgaveId: string, forslagId: string, utkast?: Øktutkast): boolean;
  /**
   * Fjerner KI-forslaget til `felt` uten å sette verdien (4.6, beslutning 1:
   * *Endre* lagret). Gir `false` som `godtaForslag`. Starter ingen KI-kall.
   */
  besvarForslag(id: string, felt: Feltnavn): boolean;
  /**
   * Starter animasjonen før avhuking (2.2): legger `id` i `visning.avhukes`.
   * Gir `false` (og endrer ingenting) ved ukjent eller allerede fullført
   * oppgave, sperret skriving, før innlasting og når den alt animeres.
   */
  startAvhuking(id: string): boolean;
  /**
   * Huker av oppgaven (FR-7, 2.2): setter `fullført` til `tidsstempel()` og
   * viser en ny snackbar. Gir `false` ved ukjent eller allerede fullført
   * oppgave, sperret skriving og før innlasting. Fjerner alltid `id` fra
   * `visning.avhukes`. Bare `fullført` endres, aldri øktene (AD-4/AD-12).
   */
  fullfør(id: string): boolean;
  /**
   * Gjenåpner en fullført oppgave (FR-32, 2.2; Arkiv i 2.3): `fullført: null`.
   * Lukker snackbaren når den gjelder samme oppgave. Gir `false` når
   * oppgaven ikke er fullført, ved ukjent id, sperret skriving og før innlasting.
   */
  gjenopprett(id: string): boolean;
  /**
   * Sletter oppgaven og øktene med samme `oppgaveId` i samme kommando
   * (FR-33/34, AD-4, 2.4). Lukker snackbaren når den gjelder samme oppgave,
   * og fjerner `id` fra `visning.avhukes`. Gir `false` (og endrer ingenting)
   * ved ukjent id, sperret skriving og før innlasting. Kan ikke angres.
   */
  slettOppgave(id: string): boolean;
  /** Fjerner snackbaren. Lagres aldri. */
  lukkSnackbar(): void;
  /**
   * Rydder Arkiv (FR-30, AD-5, 2.3): sletter oppgaver som har vært fullført i
   * minst 7 × 24 timer, sammen med øktene deres, og forkaster øktforslag som
   * har startet (6.5). Kjøres ved oppstart og hver time av
   * `startVedlikehold`. Skriver bare når noe ble fjernet, og gjør
   * ingenting med sperret skriving eller før innlasting.
   */
  vedlikehold(nå: Date): void;
  /**
   * Erstatter alle data med en importert fil (FR-43, AD-3, 3.7). Fila går
   * gjennom `importert` (samme `migrer` som lageret); ved feil endres
   * ingenting. Ved suksess er `samtykke` `null`, så appen går til oppsettet,
   * og visningen settes tilbake med `importert: true`. Starter ingen KI-kall.
   */
  importer(rå: string): "ok" | "feil" | "sperret";
  /** Fjerner «Importen er fullført.» (når hun går videre fra steg 1). */
  lukkImportmelding(): void;
};

export type Butikk = StoreApi<Tilstand>;

/** Visningen ved start, og etter «Slett alle data» (3.6). Alltid et nytt objekt. */
function startvisning(): Tilstand["visning"] {
  return {
    filter: TOMT_FILTER,
    søk: "",
    utkast: null,
    hendelsesutkast: null,
    åpnetFraListe: false,
    snackbar: null,
    avhukes: [],
    importert: false,
    nyTid: {},
  };
}

/**
 * Lager butikken. Lagring skjer bare i abonnementet nederst (AD-2), og først
 * når innlastingen er ferdig (AD-10). `spørKi` kan byttes ut i testene.
 */
export function lagButikk({
  lagring,
  spørKi = standardSpørKi,
}: {
  lagring: Lagring;
  spørKi?: (forespørsel: Forespørsel) => Promise<KiSvar>;
}): Butikk {
  /** Dokumentet som nettopp er lest. Det skrives ikke tilbake. */
  let sistLest: Dokument | null = null;

  const butikk = createStore<Tilstand>()((set, get) => {
    /**
     * `oppstart` er sann bare fra `lastInn`: da settes `ventendeKall` til `null`
     * (AD-13). `lastPåNytt` lar det stå, siden kallet kan tilhøre en annen fane.
     * Nullstillingen skrives ikke før neste endring.
     */
    function anvend(resultat: LesResultat, oppstart = false) {
      switch (resultat.type) {
        case "ok": {
          const dokument = oppstart ? utenVentendeKall(resultat.dokument) : resultat.dokument;
          sistLest = dokument;
          set({
            status: "klar",
            dokument,
            rå: null,
            lagringFeilet:
              get().skrivingSperret || get().lagringFeilet || resultat.lagringFeilet,
          });
          return;
        }
        case "lesefeil": {
          const { status, dokument } = get();
          const nytt = status === "klar" && dokument ? dokument : nyttDokument();
          sistLest = nytt;
          set({
            status: "klar",
            dokument: nytt,
            rå: null,
            lagringFeilet: true,
            skrivingSperret: true,
          });
          return;
        }
        case "for-ny":
        case "ugyldig":
          set({ status: resultat.type, dokument: null, rå: resultat.rå });
          return;
      }
    }

    /**
     * Dokumentet en kommando kan endre, eller `null` når den ikke skal gjøre
     * noe: før innlasting, på feilsiden og når skrivingen er sperret.
     */
    function redigerbart(): Dokument | null {
      const { status, dokument, skrivingSperret } = get();
      if (status !== "klar" || dokument === null || skrivingSperret) return null;
      return dokument;
    }

    /** Økta `id` når den finnes og oppgaven dens er aktiv (6.2), ellers `null`. */
    function redigerbarØkt(dokument: Dokument, id: string): Økt | null {
      const økt = dokument.økter.find((ø) => ø.id === id);
      if (!økt) return null;
      const oppgave = dokument.oppgaver.find((o) => o.id === økt.oppgaveId);
      return oppgave && oppgave.fullført === null ? økt : null;
    }

    /**
     * Sender forespørselen etter at lagringen er gjort, og leverer svaret til
     * `mottaKiSvar` (AD-13). Lagringen venter aldri på svaret (FR-2).
     */
    function sendKall(oppgaveId: string, kallId: string, forespørsel: Forespørsel) {
      void spørKi(forespørsel).then((svar) => {
        const dokument = redigerbart();
        if (!dokument) return;
        const nytt = mottaKiSvar(dokument, oppgaveId, kallId, forespørsel, svar, () => crypto.randomUUID());
        if (nytt !== dokument) set({ dokument: nytt });
      });
    }

    /** `visning.nyTid` med økta `id` satt til `verdi`, eller fjernet med `null` (6.9). */
    function settNyTid(id: string, verdi: NyTidVisning | null) {
      const { visning } = get();
      if (verdi === null && !(id in visning.nyTid)) return;
      const nyTid = { ...visning.nyTid };
      if (verdi === null) delete nyTid[id];
      else nyTid[id] = verdi;
      set({ visning: { ...visning, nyTid } });
    }

    /** Kjører et svar på KI-forslag fra `kjerne/ki-forslag.ts`. `false` når ingenting endres. */
    function svarPåForslag(svar: (dokument: Dokument) => Dokument): boolean {
      const dokument = redigerbart();
      if (!dokument) return false;
      const nytt = svar(dokument);
      if (nytt === dokument) return false;
      set({ dokument: nytt });
      return true;
    }

    return {
      status: "laster",
      dokument: null,
      rå: null,
      nå: null,
      lagringFeilet: false,
      skrivingSperret: false,
      visning: startvisning(),

      lastInn() {
        // Kjører bare én gang, også når StrictMode kjører effekten to ganger.
        if (get().status !== "laster") return;
        anvend(lagring.les(), true);
      },

      settNå(nå) {
        set({ nå });
      },

      lastPåNytt() {
        const { status, skrivingSperret } = get();
        // Før innlasting finnes ingenting å laste på nytt, og med sperret
        // skriving kan lageret ikke leses.
        if (status === "laster" || skrivingSperret) return;
        anvend(lagring.les());
      },

      slettAlleData() {
        if (get().skrivingSperret) return;
        if (!lagring.slettAlt().ok) {
          set({ lagringFeilet: true });
          return;
        }
        // Det nye dokumentet skrives av abonnementet.
        // Også det som bare ligger i minnet forsvinner: hele visningen settes tilbake (3.6).
        set({ status: "klar", dokument: nyttDokument(), rå: null, visning: startvisning() });
      },

      settFornavn(fornavn) {
        const dokument = redigerbart();
        if (!dokument) return;
        const trimmet = fornavn.trim();
        if ((dokument.profil?.fornavn ?? "") === trimmet) return;
        set({ dokument: { ...dokument, profil: trimmet === "" ? null : { fornavn: trimmet } } });
      },

      settModus(modus) {
        const dokument = redigerbart();
        if (!dokument || dokument.innstillinger.modus === modus) return;
        set({ dokument: { ...dokument, innstillinger: { ...dokument.innstillinger, modus } } });
      },

      settTema(tema) {
        const dokument = redigerbart();
        if (!dokument || dokument.innstillinger.tema === tema) return;
        set({ dokument: { ...dokument, innstillinger: { ...dokument.innstillinger, tema } } });
      },

      settSendAldriNotater(verdi) {
        const dokument = redigerbart();
        if (!dokument || dokument.innstillinger.sendAldriNotater === verdi) return;
        set({
          dokument: { ...dokument, innstillinger: { ...dokument.innstillinger, sendAldriNotater: verdi } },
        });
      },

      settSendHendelsestitler(verdi) {
        const dokument = redigerbart();
        if (!dokument || dokument.innstillinger.sendHendelsestitler === verdi) return;
        set({
          dokument: { ...dokument, innstillinger: { ...dokument.innstillinger, sendHendelsestitler: verdi } },
        });
      },

      slettProsjekt(navn) {
        const dokument = redigerbart();
        // Skole, Jobb og Privat er faste etiketter og kan ikke slettes (FR-61).
        if (!dokument || erFastEtikett(navn)) return;
        if (!dokument.oppgaver.some((o) => o.prosjekt === navn)) return;
        set({
          dokument: {
            ...dokument,
            oppgaver: dokument.oppgaver.map((o) => (o.prosjekt === navn ? { ...o, prosjekt: null } : o)),
          },
        });
      },

      settSamtykke(svar) {
        // Unntak fra `redigerbart()`: med sperret skriving gjelder svaret i økta
        // (abonnementet skriver det ikke), ellers ville studenten blitt stående
        // fast i førstegangsoppsettet.
        const { status, dokument, nå } = get();
        if (status !== "klar" || dokument === null || !nå) return;
        set({
          dokument: {
            ...dokument,
            samtykke: { svar, tidspunkt: nå.toISOString(), tekstversjon: GJELDENDE_SAMTYKKEVERSJON },
          },
        });
      },

      // Filteret er visning, ikke data: det virker også med sperret skriving,
      // og abonnementet under ser bare på `dokument`, så det lagres aldri.
      settFilter(endring) {
        const { visning } = get();
        set({ visning: { ...visning, filter: { ...visning.filter, ...endring } } });
      },

      nullstillFilter() {
        set({ visning: { ...get().visning, filter: TOMT_FILTER } });
      },

      // Søket er visning som filteret (AD-4): virker med sperret skriving og lagres aldri.
      settSøk(søk) {
        const { visning } = get();
        if (visning.søk === søk) return;
        set({ visning: { ...visning, søk } });
      },

      // Utkastet er visning som filteret: bare i minnet, aldri i dokumentet.
      settUtkast(utkast) {
        set({ visning: { ...get().visning, utkast } });
      },

      opprettOppgave(utkast) {
        const dokument = redigerbart();
        const { nå } = get();
        if (!dokument || !nå || !sjekkUtkast(utkast).ok) return null;
        const lagret = nyOppgave(utkast, crypto.randomUUID(), nå);
        // F.eks. en frist med femsifret år er gyldig i datofeltet, men ikke i skjemaet.
        if (!oppgaveSkjema.safeParse(lagret).success) return null;
        const forespørsel = ønskerVedLagring(null, lagret, dokument, nå);
        const kallId = forespørsel ? crypto.randomUUID() : null;
        const oppgave = kallId ? { ...lagret, ventendeKall: { id: kallId, type: "forslag" as const } } : lagret;
        set({
          dokument: { ...dokument, oppgaver: [...dokument.oppgaver, oppgave] },
          visning: { ...get().visning, utkast: null, hendelsesutkast: null },
        });
        if (forespørsel && kallId) sendKall(oppgave.id, kallId, forespørsel);
        return oppgave.id;
      },

      settHendelsesutkast(hendelsesutkast) {
        set({ visning: { ...get().visning, hendelsesutkast } });
      },

      opprettHendelse(utkast) {
        const dokument = redigerbart();
        const { nå } = get();
        if (!dokument || !nå || !validerHendelse(utkast).gyldig) return null;
        if (!validerGjentakelse(utkast.dato, utkast.gjenta, utkast.sluttdato).gyldig) return null;
        const hendelse = nyHendelse(utkast, crypto.randomUUID(), nå);
        const nye =
          utkast.gjenta === "ingen"
            ? [hendelse]
            : foldUt(hendelse, { hver: utkast.gjenta, sluttdato: utkast.sluttdato }, crypto.randomUUID(), () =>
                crypto.randomUUID(),
              );
        // Alt eller ingenting: én ugyldig rad stopper hele serien.
        if (nye.length === 0 || !nye.every((h) => hendelseSkjema.safeParse(h).success)) return null;
        set({
          dokument: { ...dokument, hendelser: [...dokument.hendelser, ...nye] },
          visning: { ...get().visning, utkast: null, hendelsesutkast: null },
        });
        return nye[0].id;
      },

      endreHendelse(id, utkast, omfang = "denne") {
        const dokument = redigerbart();
        if (!dokument || !validerHendelse(utkast).gyldig) return false;
        const gammel = dokument.hendelser.find((h) => h.id === id);
        if (!gammel) return false;
        // Ingenting endret: ingen skriving, og raden blir i serien.
        if (uendretHendelse(gammel, utkast)) return true;
        const hendelser = endreSerie(dokument.hendelser, id, hendelsesfelter(utkast), omfang, () => crypto.randomUUID());
        // Alt eller ingenting: alle radene sjekkes før lagring.
        if (!hendelser || !hendelser.every((h) => hendelseSkjema.safeParse(h).success)) return false;
        set({ dokument: { ...dokument, hendelser } });
        return true;
      },

      slettHendelse(id, omfang = "denne") {
        const dokument = redigerbart();
        if (!dokument) return false;
        const hendelser = slettSerie(dokument.hendelser, id, omfang);
        if (!hendelser) return false;
        set({ dokument: { ...dokument, hendelser } });
        return true;
      },

      leggTilØkt(oppgaveId, utkast) {
        const dokument = redigerbart();
        const { nå } = get();
        if (!dokument || !nå || !validerØkt(utkast).gyldig) return false;
        const oppgave = dokument.oppgaver.find((o) => o.id === oppgaveId);
        if (!oppgave || oppgave.fullført !== null) return false;
        const økt = nyØkt(oppgaveId, utkast, crypto.randomUUID(), nå);
        if (!øktSkjema.safeParse(økt).success) return false;
        set({ dokument: { ...dokument, økter: [...dokument.økter, økt] } });
        return true;
      },

      endreØktTid(id, utkast) {
        const dokument = redigerbart();
        if (!dokument || !validerØkt(utkast).gyldig) return false;
        const gammel = redigerbarØkt(dokument, id);
        if (!gammel) return false;
        const endret = endretØkt(gammel, utkast);
        if (!øktSkjema.safeParse(endret).success) return false;
        // Forslaget fra *Foreslå ny tid* gjelder ikke lenger (6.9).
        settNyTid(id, null);
        // Ingenting endret: ingen skriving.
        if (endret.dato === gammel.dato && endret.start === gammel.start && endret.slutt === gammel.slutt) return true;
        set({ dokument: { ...dokument, økter: dokument.økter.map((ø) => (ø.id === id ? endret : ø)) } });
        return true;
      },

      foreslåNyTid(id) {
        const dokument = redigerbart();
        const { nå, visning } = get();
        if (!dokument || !nå || visning.nyTid[id]?.type === "venter") return false;
        const nytt = nyTidKall(dokument, id, nå);
        if (!nytt) return false;
        const kallId = crypto.randomUUID();
        settNyTid(id, { type: "venter", kallId });
        void spørKi(nytt.forespørsel).then((svar) => {
          // Glemt, eller et nyere kall har tatt over: svaret forkastes.
          const gjeldende = get().visning.nyTid[id];
          if (gjeldende?.type !== "venter" || gjeldende.kallId !== kallId) return;
          const etter = get().dokument;
          const resultat = etter ? nyTidSvar(etter, nytt.kall, svar) : ({ type: "forkast" } as const);
          settNyTid(id, resultat.type === "forkast" ? null : resultat);
        });
        return true;
      },

      godtaNyTid(id) {
        const gjeldende = get().visning.nyTid[id];
        if (gjeldende?.type !== "forslag") return false;
        return get().endreØktTid(id, gjeldende.tid);
      },

      glemNyTid(id) {
        const { visning } = get();
        if (id !== undefined) settNyTid(id, null);
        else if (Object.keys(visning.nyTid).length > 0) set({ visning: { ...visning, nyTid: {} } });
      },

      slettØkt(id) {
        const dokument = redigerbart();
        if (!dokument || !redigerbarØkt(dokument, id)) return false;
        set({ dokument: { ...dokument, økter: dokument.økter.filter((ø) => ø.id !== id) } });
        return true;
      },

      hukAvØkt(id) {
        const dokument = redigerbart();
        const { nå } = get();
        if (!dokument || !nå) return false;
        const økt = redigerbarØkt(dokument, id);
        if (!økt) return false;
        const avhuket = økt.avhuket === null ? nå.toISOString() : null;
        set({ dokument: { ...dokument, økter: dokument.økter.map((ø) => (ø.id === id ? { ...ø, avhuket } : ø)) } });
        return true;
      },

      settÅpnetFraListe(åpnet) {
        if (get().visning.åpnetFraListe === åpnet) return;
        set({ visning: { ...get().visning, åpnetFraListe: åpnet } });
      },

      endreOppgave(id, utkast) {
        const dokument = redigerbart();
        if (!dokument || !sjekkUtkast(utkast).ok) return false;
        const gammel = dokument.oppgaver.find((o) => o.id === id);
        if (!gammel) return false;
        // Endret eller fjernet frist forkaster ubesvarte øktforslag uten melding (6.5).
        // Felt hun har endret selv, mister KI-forslaget sitt (bugfiks 2026-12-01).
        const endret = utenForslagForEndredeFelt(
          gammel,
          utenØktforslagVedFristendring(gammel, endretOppgave(gammel, utkast)),
        );
        if (!oppgaveSkjema.safeParse(endret).success) return false;
        // Ingenting endret: ingen skriving og ingen kall.
        if (likeUtkast(utkastFra(gammel), utkastFra(endret))) return true;
        // Tabellen i `kjerne/ki-trigger.ts` avgjør om lagringen gir kall (FR-13/FR-62).
        const { nå } = get();
        const forespørsel = nå ? ønskerVedLagring(gammel, endret, dokument, nå) : null;
        const kallId = forespørsel ? crypto.randomUUID() : null;
        const ny = kallId ? { ...endret, ventendeKall: { id: kallId, type: "forslag" as const } } : endret;
        set({ dokument: { ...dokument, oppgaver: dokument.oppgaver.map((o) => (o.id === id ? ny : o)) } });
        if (forespørsel && kallId) sendKall(id, kallId, forespørsel);
        return true;
      },

      godtaForslag(id, felt) {
        return svarPåForslag((dokument) => godtaFelt(dokument, id, felt));
      },

      godtaAlleForslag(id) {
        const { nå } = get();
        return svarPåForslag((dokument) => godtaAlle(dokument, id, nå, () => crypto.randomUUID()));
      },

      godtaØktforslag(oppgaveId, forslagId, utkast) {
        const { nå } = get();
        if (!nå) return false;
        return svarPåForslag((dokument) =>
          godtattØktforslag(dokument, oppgaveId, forslagId, nå, crypto.randomUUID(), utkast),
        );
      },

      besvarForslag(id, felt) {
        return svarPåForslag((dokument) => besvarFelt(dokument, id, felt));
      },

      startAvhuking(id) {
        const dokument = redigerbart();
        const { visning } = get();
        if (!dokument || visning.avhukes.includes(id)) return false;
        const oppgave = dokument.oppgaver.find((o) => o.id === id);
        if (!oppgave || oppgave.fullført !== null) return false;
        set({ visning: { ...visning, avhukes: [...visning.avhukes, id] } });
        return true;
      },

      fullfør(id) {
        const { visning } = get();
        const avhukes = visning.avhukes.includes(id) ? visning.avhukes.filter((a) => a !== id) : visning.avhukes;
        const dokument = redigerbart();
        const oppgave = dokument?.oppgaver.find((o) => o.id === id);
        if (!dokument || !oppgave || oppgave.fullført !== null) {
          if (avhukes !== visning.avhukes) set({ visning: { ...visning, avhukes } });
          return false;
        }
        const fullført = tidsstempel();
        set({
          dokument: {
            ...dokument,
            oppgaver: dokument.oppgaver.map((o) => (o.id === id ? { ...o, fullført } : o)),
          },
          visning: { ...visning, avhukes, snackbar: { id: crypto.randomUUID(), oppgaveId: id } },
        });
        return true;
      },

      gjenopprett(id) {
        const dokument = redigerbart();
        const oppgave = dokument?.oppgaver.find((o) => o.id === id);
        if (!dokument || !oppgave || oppgave.fullført === null) return false;
        const { visning } = get();
        set({
          dokument: {
            ...dokument,
            oppgaver: dokument.oppgaver.map((o) => (o.id === id ? { ...o, fullført: null } : o)),
          },
          visning: visning.snackbar?.oppgaveId === id ? { ...visning, snackbar: null } : visning,
        });
        return true;
      },

      slettOppgave(id) {
        const dokument = redigerbart();
        if (!dokument) return false;
        const uten = utenOppgaver(dokument, [id]);
        if (uten === dokument) return false;
        const { visning } = get();
        const snackbar = visning.snackbar?.oppgaveId === id;
        const avhukes = visning.avhukes.includes(id);
        set({
          dokument: uten,
          visning:
            snackbar || avhukes
              ? {
                  ...visning,
                  snackbar: snackbar ? null : visning.snackbar,
                  avhukes: avhukes ? visning.avhukes.filter((a) => a !== id) : visning.avhukes,
                }
              : visning,
        });
        return true;
      },

      lukkSnackbar() {
        const { visning } = get();
        if (visning.snackbar === null) return;
        set({ visning: { ...visning, snackbar: null } });
      },

      vedlikehold(nå) {
        const dokument = redigerbart();
        if (!dokument) return;
        // Arkivet ryddes, og øktforslag som har startet, forkastes uten melding (6.5).
        const ryddet = utenPasserteØktforslag(ryddArkiv(dokument, nå), nå);
        if (ryddet !== dokument) set({ dokument: ryddet });
      },

      importer(rå) {
        const { status, skrivingSperret } = get();
        if (skrivingSperret) return "sperret";
        if (status !== "klar") return "feil";
        const dokument = importert(rå);
        if (!dokument) return "feil";
        // Abonnementet skriver det nye dokumentet med en gang (synkront).
        set({ dokument, visning: startvisning() });
        // «Importen er fullført.» bare når fila faktisk ble lagret; ellers forklarer
        // lagringsbanneret at dataene bare ligger i fanen.
        if (!get().lagringFeilet) set({ visning: { ...get().visning, importert: true } });
        return "ok";
      },

      lukkImportmelding() {
        const { visning } = get();
        if (!visning.importert) return;
        set({ visning: { ...visning, importert: false } });
      },
    };
  });

  butikk.subscribe((tilstand, forrige) => {
    const { dokument, status, skrivingSperret } = tilstand;
    if (dokument === forrige.dokument) return;
    if (status !== "klar" || dokument === null) return;
    if (dokument === sistLest) return;
    if (skrivingSperret) return;

    const sjekk = dokumentSkjema.safeParse(dokument);
    if (!sjekk.success) {
      console.error("Dokumentet er ugyldig og ble ikke lagret.", sjekk.error);
      butikk.setState({ lagringFeilet: true });
      return;
    }

    const feilet = !lagring.skriv(dokument).ok;
    if (feilet !== butikk.getState().lagringFeilet) {
      butikk.setState({ lagringFeilet: feilet });
    }
  });

  return butikk;
}

/** Appens butikk. */
export const butikk = lagButikk({ lagring: standardLagring });

/** Leser en verdi fra butikken i en komponent. */
export function useButikk<T>(selektor: (tilstand: Tilstand) => T): T {
  return useStore(butikk, selektor);
}
