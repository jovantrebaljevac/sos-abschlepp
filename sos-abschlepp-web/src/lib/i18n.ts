import type { CaseStatus, Lang } from "./types";

export const BERLIN_BEZIRKE = [
  "Mitte",
  "Friedrichshain-Kreuzberg",
  "Charlottenburg-Wilmersdorf",
  "Pankow / Prenzlauer Berg",
  "Neukölln",
  "Tempelhof-Schöneberg",
  "Steglitz-Zehlendorf",
  "Lichtenberg",
  "Treptow-Köpenick",
  "Spandau",
  "Reinickendorf",
  "Marzahn-Hellersdorf",
] as const;

export const STATUS_LABELS: Record<CaseStatus, { de: string; en: string; color: string }> = {
  submitted: {
    de: "Neu eingegangen",
    en: "Newly submitted",
    color: "bg-sky-500/15 text-sky-300 border-sky-500/30",
  },
  under_review: {
    de: "In Prüfung",
    en: "Under review",
    color: "bg-indigo-500/15 text-indigo-300 border-indigo-500/30",
  },
  rejected: {
    de: "Abgelehnt",
    en: "Rejected",
    color: "bg-rose-500/15 text-rose-300 border-rose-500/30",
  },
  dispatched: {
    de: "Abschleppwagen unterwegs",
    en: "Tow truck en route",
    color: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  },
  on_site: {
    de: "Fahrer vor Ort",
    en: "Driver on site",
    color: "bg-orange-500/15 text-orange-300 border-orange-500/30",
  },
  empty_run: {
    de: "Leerfahrt (Auto weg)",
    en: "Empty run (vehicle left)",
    color: "bg-purple-500/15 text-purple-300 border-purple-500/30",
  },
  towed_to_yard: {
    de: "Wird zum Verwahrhof gebracht",
    en: "Transporting to impound yard",
    color: "bg-teal-500/15 text-teal-300 border-teal-500/30",
  },
  in_storage: {
    de: "Auf Verwahrhof",
    en: "At impound yard",
    color: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  },
  released: {
    de: "Ausgelöst / Abgeschlossen",
    en: "Released / Completed",
    color: "bg-slate-500/20 text-slate-300 border-slate-500/30",
  },
  collection: {
    de: "Halterabfrage / Inkasso",
    en: "Owner lookup / Collection",
    color: "bg-fuchsia-500/15 text-fuchsia-300 border-fuchsia-500/30",
  },
};

export const copy = {
  de: {
    nav: {
      home: "Start",
      lookup: "Auto abgeschleppt?",
      b2b: "Für Hausverwaltungen",
      report: "Falschparker melden",
      portal: "B2B Portal",
      dispatch: "Dispo",
      driver: "Fahrer",
    },
    hero: {
      badge: "Berlin 24/7 • Eigene Abschleppflotte • 0 € Kostenrisiko",
      title: "Falschparker auf Ihrem Privatgrundstück in Berlin?",
      subtitle:
        "In 60 Sekunden per App melden – unsere eigenen Berliner Abschleppwagen übernehmen sofort. 100 % kostenlos für Eigentümer, Mieter & Hausverwaltungen nach § 858, § 398 BGB.",
      ctaReport: "Jetzt Falschparker melden",
      ctaB2B: "B2B / Hausverwaltung",
      ctaLookup: "Auto abgeschleppt? Kennzeichen prüfen",
    },
    stats: [
      { value: "Ø 38 Min.", label: "Anfahrtszeit in Berlin-Mitte & Ring" },
      { value: "0 €", label: "Kosten & Risiko für Parkplatzbesitzer" },
      { value: "100 %", label: "Eigene LKW-Flotte & Verwahrhof in Berlin" },
      { value: "DSGVO", label: "Server & Beweisarchiv in Frankfurt (EU)" },
    ],
    howItWorksTitle: "So funktioniert SoS Abschlepp",
    steps: [
      {
        title: "1. Beweisfotos aufnehmen",
        desc: "Öffnen Sie die Web-App am Handy, wählen Sie Ihren Stellplatz und fotografieren Sie das fremde Fahrzeug inkl. Kennzeichen.",
      },
      {
        title: "2. Abtretung digital unterschreiben",
        desc: "Sie treten Ihren Schadensersatzanspruch (§ 398 BGB) direkt am Display ab – kein Auslegen der Abschleppkosten.",
      },
      {
        title: "3. Eigener LKW rückt sofort aus",
        desc: "Unsere Disposition in Berlin prüft den Fall in Minuten, schickt einen eigenen Abschleppwagen und meldet die Umsetzung der Polizei Berlin.",
      },
      {
        title: "4. Wir klären die komplette Zahlung",
        desc: "Der Verursacher löst das Fahrzeug auf unserem Verwahrhof aus – auch bei Leerfahrt tragen Sie keinerlei Kosten.",
      },
    ],
  },
  en: {
    nav: {
      home: "Home",
      lookup: "Car towed?",
      b2b: "For Property Managers",
      report: "Report vehicle",
      portal: "B2B Portal",
      dispatch: "Dispatch",
      driver: "Driver",
    },
    hero: {
      badge: "Berlin 24/7 • Own Tow Fleet • €0 Cost Risk",
      title: "Unauthorized vehicle blocking your private parking in Berlin?",
      subtitle:
        "Report in 60 seconds via our app – our own Berlin tow trucks dispatch immediately. 100% free for owners, tenants & property managers (Assignment § 398 BGB).",
      ctaReport: "Report unauthorized vehicle",
      ctaB2B: "B2B / Property Management",
      ctaLookup: "Car towed? Contact our yard",
    },
    stats: [
      { value: "Avg. 38 min", label: "Arrival time across Berlin" },
      { value: "€0", label: "Cost & risk for parking space owners" },
      { value: "100%", label: "Own tow trucks & impound yard in Berlin" },
      { value: "GDPR", label: "Servers & evidence archive in Germany (EU)" },
    ],
    howItWorksTitle: "How SoS Abschlepp Works",
    steps: [
      {
        title: "1. Take evidence photos",
        desc: "Open the app on your phone, enter your Berlin address, and photograph the vehicle including its license plate.",
      },
      {
        title: "2. Sign claim assignment",
        desc: "Sign directly on your screen to assign the reimbursement claim (§ 398 BGB) — no upfront payment required.",
      },
      {
        title: "3. Our tow truck dispatches",
        desc: "Our Berlin dispatch reviews your report within minutes, sends our truck, and notifies Berlin Police upon towing.",
      },
      {
        title: "4. We handle full collection",
        desc: "The offender settles all towing and storage fees at our yard — even on an empty run, you pay €0.",
      },
    ],
  },
} satisfies Record<Lang, unknown>;
