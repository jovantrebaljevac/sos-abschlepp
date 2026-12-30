export const ABTRETUNG_CONTRACT_VERSION = "Abtretung-398-BGB-2026-v2";

export const ABTRETUNG_CONTRACT_TEXT_DE =
  "Abtretungserklärung (§ 398 BGB i. V. m. § 364 Abs. 1 BGB): " +
  "Hiermit trete ich als berechtigter Besitzer/Eigentümer bzw. Bevollmächtigter " +
  "meinen gesamten Schadensersatz- und Aufwendungsersatzanspruch aus verbotener Eigenmacht " +
  "(§§ 858, 859, 823 Abs. 2 BGB) gegen den Fahrer und Halter des gemeldeten Fahrzeugs " +
  "unwiderruflich an Erfüllung statt an SoS Abschlepp ab. SoS Abschlepp übernimmt " +
  "die Durchsetzung auf eigenes Risiko; für den berechtigten Auftraggeber entstehen 0,00 EUR Kosten " +
  "(auch bei Leerfahrt). Bei vorsätzlich falscher oder unberechtigter Meldung haftet der " +
  "Auftraggeber gemäß § 5 AGB voll für sämtliche Abschlepp-, Verwahr- und Rechtskosten.";

export const ABTRETUNG_CONTRACT_CLAUSES: Array<{ title: string; body: string }> = [
  {
    title: "§ 1 Abtretung an Erfüllung statt (§ 398 BGB i. V. m. § 364 Abs. 1 BGB)",
    body: "Der Auftraggeber tritt hiermit seine gegenwärtigen und künftigen Schadensersatz-, Beseitigungs- und Aufwendungsersatzansprüche aus verbotener Eigenmacht (§§ 858, 859, 823 Abs. 2 BGB) gegen den Fahrer sowie den Halter des oben genannten Fahrzeugs unwiderruflich an SoS Abschlepp ab. SoS Abschlepp nimmt diese Abtretung an Erfüllung statt an.",
  },
  {
    title: "§ 2 Kostenfreiheit für berechtigte Auftraggeber (0,00 EUR)",
    body: "Die Beauftragung, Umsetzung, Beweissicherung und rechtliche Durchsetzung sind für den berechtigten Auftraggeber vollständig kostenfrei (0,00 EUR – auch im Falle einer Leerfahrt). Das vollständige Durchsetzungs- und Ausfallrisiko trägt SoS Abschlepp.",
  },
  {
    title: "§ 3 Berechtigung, Beschilderung & Sofortausführung (§ 356 Abs. 4 BGB)",
    body: "Der Auftraggeber versichert, unmittelbarer Besitzer, Eigentümer oder ausdrücklich bevollmächtigter Betreiber des Stellplatzes zu sein, dass keine Parkerlaubnis erteilt wurde und die Fläche eindeutig als Privatgrundstück gekennzeichnet ist. Mit Signatur wird der sofortige Einsatzbeginn vor Ablauf der Widerrufsfrist verlangt.",
  },
  {
    title: "§ 4 Schutzklausel & Haftung bei Falschmeldung (§ 5 AGB / § 263 StGB)",
    body: "Alle Fotos wurden aktuell vor Ort inkl. GPS-Koordinaten und Zeitstempel aufgenommen. Bei unberechtigter, wahrheitswidriger oder manipulierter Meldung haftet der Auftraggeber unbeschränkt für sämtliche Abschlepp-, Leerfahrt-, Verwahr- und Rechtsverfolgungskosten und stellt SoS Abschlepp von Ansprüchen Dritter frei.",
  },
];
