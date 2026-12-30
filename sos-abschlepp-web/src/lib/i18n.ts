import type { Lang } from "./types";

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
