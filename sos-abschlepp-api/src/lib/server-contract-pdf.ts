import fs from "node:fs";
import path from "node:path";
import { jsPDF } from "jspdf";

export interface ServerContractPdfInput {
  caseNumber: string;
  licensePlate: string;
  vehicleDescription: string;
  streetAddress: string;
  spotDescription: string;
  bezirk: string;
  reporterName: string;
  reporterEmail: string;
  reporterPhone: string;
  reporterRoleLabel: string;
  contractVersion: string;
  signedAt: string;
  createdAtDe: string;
  signatureBuffer: Buffer | null;
}

const CONTRACT_CLAUSES: Array<{ title: string; body: string }> = [
  {
    title: "§ 1 Abtretung an Erfüllung statt (§ 398 BGB i. V. m. § 364 Abs. 1 BGB)",
    body: "Der Auftraggeber tritt hiermit seine gegenwärtigen und künftigen Schadensersatz-, Beseitigungs- und Aufwendungsersatzansprüche aus verbotener Eigenmacht (§§ 858, 859, 823 Abs. 2 BGB) gegen den Fahrer sowie den Halter des gemeldeten Fahrzeugs unwiderruflich an SOS Abschlepp ab. SOS Abschlepp nimmt diese Abtretung an Erfüllung statt an.",
  },
  {
    title: "§ 2 Kostenfreiheit für berechtigte Auftraggeber (0,00 EUR)",
    body: "Die Beauftragung, Umsetzung, Beweissicherung und rechtliche Durchsetzung sind für den berechtigten Auftraggeber vollständig kostenfrei (0,00 EUR – auch im Falle einer Leerfahrt). Das vollständige Durchsetzungs- und Ausfallrisiko trägt SOS Abschlepp.",
  },
  {
    title: "§ 3 Berechtigung, Beschilderung & Sofortausführung (§ 356 Abs. 4 BGB)",
    body: "Der Auftraggeber versichert, Eigentümer, Mieter oder ausdrücklich bevollmächtigter Betreiber des Stellplatzes zu sein, dass keine Parkerlaubnis erteilt wurde und die Fläche eindeutig als Privatgrundstück gekennzeichnet ist. Mit Signatur wird der sofortige Einsatzbeginn vor Ablauf der Widerrufsfrist verlangt.",
  },
  {
    title: "§ 4 Schutzklausel & Haftung bei Falschmeldung (§ 5 AGB / § 263 StGB)",
    body: "Bei unberechtigter, wahrheitswidriger oder manipulierter Meldung haftet der Auftraggeber unbeschränkt für sämtliche Abschlepp-, Leerfahrt-, Verwahr- und Rechtsverfolgungskosten und stellt SOS Abschlepp von Ansprüchen Dritter frei.",
  },
];

function tryLoadLogoBytes(): Uint8Array | null {
  const candidates = [
    path.join(process.cwd(), "public", "sos-abschlepp-logo.jpg"),
    path.join(process.cwd(), "sos-abschlepp-web", "public", "sos-abschlepp-logo.jpg"),
    path.join(process.cwd(), "..", "sos-abschlepp-web", "public", "sos-abschlepp-logo.jpg"),
  ];
  for (const p of candidates) {
    try {
      if (fs.existsSync(p)) {
        return new Uint8Array(fs.readFileSync(p));
      }
    } catch {
      // ignore missing file
    }
  }
  return null;
}

export function buildServerContractPdf(input: ServerContractPdfInput): Buffer {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;

  // Header
  doc.setFillColor(10, 14, 24);
  doc.rect(0, 0, pageWidth, 31, "F");
  doc.setFillColor(245, 158, 11);
  doc.rect(0, 31, pageWidth, 1.4, "F");

  const logoBytes = tryLoadLogoBytes();
  if (logoBytes) {
    try {
      doc.addImage(logoBytes, "JPEG", pageWidth - margin - 40, 3.5, 40, 24);
    } catch {
      // ignore image errors
    }
  }

  doc.setTextColor(245, 158, 11);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.text("SOS ABSCHLEPP BERLIN  |  ABTRETUNGSVERTRAG & AUFTRAGSBESTÄTIGUNG", margin, 10.5);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.text(`Vertrag § 398 BGB (${input.licensePlate})`, margin, 20);

  doc.setTextColor(148, 163, 184);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.text(
    `Vorgangs-ID: ${input.caseNumber}   |   Eingang: ${input.createdAtDe}`,
    margin,
    27
  );

  let y = 39;

  function drawSectionTitle(title: string, yPos: number): number {
    doc.setFillColor(245, 158, 11);
    doc.rect(margin, yPos, 2.5, 5.2, "F");
    doc.setTextColor(15, 23, 42);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.5);
    doc.text(title, margin + 5, yPos + 4.2);
    return yPos + 8;
  }

  // 1. Vertragsparteien
  y = drawSectionTitle("1. Vertragsparteien", y);
  const colGap = 4;
  const colW = (contentWidth - colGap) / 2;
  const partyBoxH = 29;

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(margin, y, colW, partyBoxH, 2, 2, "FD");
  doc.roundedRect(margin + colW + colGap, y, colW, partyBoxH, 2, 2, "FD");

  doc.setFontSize(7.5);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(100, 116, 139);
  doc.text("AUFTRAGGEBER / ZEDENT", margin + 3.5, y + 5.5);
  doc.text("AUFTRAGNEHMER / ZESSIONAR", margin + colW + colGap + 3.5, y + 5.5);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text(
    [
      input.reporterName,
      `Status: ${input.reporterRoleLabel}`,
      `E-Mail: ${input.reporterEmail}`,
      `Telefon: ${input.reporterPhone}`,
    ],
    margin + 3.5,
    y + 10.5
  );
  doc.text(
    [
      "SOS Abschlepp Berlin",
      "Herzbergstraße 84, 10365 Berlin",
      "24/7 Parkraum- & Abschleppservice",
      "Kostenrisiko Auftraggeber: 0,00 EUR",
    ],
    margin + colW + colGap + 3.5,
    y + 10.5
  );
  y += partyBoxH + 6;

  // 2. Auftragsgegenstand
  y = drawSectionTitle("2. Gemeldeter Vorgang", y);
  const infoBoxH = 25;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(margin, y, contentWidth, infoBoxH, 2, 2, "FD");

  doc.setFillColor(254, 243, 199);
  doc.setDrawColor(245, 158, 11);
  doc.roundedRect(margin + 3.5, y + 4, 48, 11, 1.5, 1.5, "FD");
  doc.setFont("courier", "bold");
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text(input.licensePlate, margin + 27.5, y + 11.2, { align: "center" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.8);
  doc.text(`Fahrzeug: ${input.vehicleDescription}`, margin + 56, y + 8.5);
  doc.text(
    `Einsatzort: ${input.streetAddress} (${input.spotDescription}, Berlin-${input.bezirk})`,
    margin + 56,
    y + 14.5,
    { maxWidth: contentWidth - 60 }
  );
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(`Vorgang ${input.caseNumber} • Eingegangen am ${input.createdAtDe}`, margin + 3.5, y + 21);
  y += infoBoxH + 6;

  // 3. Vertragstext
  y = drawSectionTitle("3. Vereinbarte Abtretungs- & Auftragsbedingungen", y);
  CONTRACT_CLAUSES.forEach((clause) => {
    const lines = doc.splitTextToSize(clause.body, contentWidth - 6) as string[];
    const blockH = 7.5 + lines.length * 3.8;
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(margin, y, contentWidth, blockH, 1.5, 1.5, "FD");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.4);
    doc.setTextColor(15, 23, 42);
    doc.text(clause.title, margin + 3, y + 4.8);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.8);
    doc.setTextColor(51, 65, 85);
    doc.text(lines, margin + 3, y + 9);
    y += blockH + 2.8;
  });

  y += 2;

  // 4. Digitale Unterschrift
  y = drawSectionTitle("4. Digitale Unterschrift des Auftraggebers", y);
  const sigBoxH = 34;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(148, 163, 184);
  doc.roundedRect(margin, y, contentWidth, sigBoxH, 2, 2, "FD");

  if (input.signatureBuffer) {
    try {
      doc.addImage(
        new Uint8Array(input.signatureBuffer),
        "PNG",
        margin + 8,
        y + 3,
        66,
        20
      );
    } catch {
      // ignore image decode issue
    }
  }

  doc.setDrawColor(203, 213, 225);
  doc.line(margin + 6, y + 25, margin + 82, y + 25);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `Unterzeichnet von ${input.reporterName} • Berlin, ${input.createdAtDe}`,
    margin + 6,
    y + 30
  );

  doc.setFont("courier", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(15, 23, 42);
  doc.text(
    [
      `Vertragsversion: ${input.contractVersion}`,
      `Signaturzeit:    ${input.signedAt}`,
      `Vorgangs-ID:     ${input.caseNumber}`,
      "Rechtsstatus:    Elektronisch signiert (§ 398 BGB)",
    ],
    margin + 90,
    y + 10
  );

  // Footer
  doc.setDrawColor(226, 232, 240);
  doc.line(margin, pageHeight - 13, pageWidth - margin, pageHeight - 13);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    "SOS Abschlepp Berlin • Herzbergstraße 84, 10365 Berlin • Elektronisch erstellte Vertragsausfertigung.",
    margin,
    pageHeight - 8
  );
  doc.text("Seite 1 / 1", pageWidth - margin - 16, pageHeight - 8);

  return Buffer.from(doc.output("arraybuffer"));
}
