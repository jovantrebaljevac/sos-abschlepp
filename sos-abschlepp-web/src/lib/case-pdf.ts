import { jsPDF } from "jspdf";
import type { CaseReport } from "./types";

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

const CONTRACT_CLAUSES: Array<{ title: string; body: string }> = [
  {
    title: "§ 1 Abtretung an Erfüllung statt (§ 398 BGB i. V. m. § 364 Abs. 1 BGB)",
    body: "Der Auftraggeber tritt hiermit seine gegenwärtigen und künftigen Schadensersatz-, Beseitigungs- und Aufwendungsersatzansprüche aus verbotener Eigenmacht (§§ 858, 859, 823 Abs. 2 BGB) gegen den Fahrer sowie den Halter des oben genannten Fahrzeugs unwiderruflich an SoS Abschlepp ab. SoS Abschlepp nimmt diese Abtretung an Erfüllung statt an.",
  },
  {
    title: "§ 2 Kostenfreiheit für berechtigte Auftraggeber (0,00 EUR)",
    body: "Die Beauftragung, Umsetzung, Beweissicherung und rechtliche Durchsetzung sind für den berechtigten Auftraggeber vollständig kostenfrei (0,00 EUR - auch im Falle einer Leerfahrt). Das vollständige Durchsetzungs- und Ausfallrisiko trägt SoS Abschlepp.",
  },
  {
    title: "§ 3 Berechtigung, Beschilderung & Sofortausführung (§ 356 Abs. 4 BGB)",
    body: "Der Auftraggeber versichert, unmittelbarer Besitzer, Eigentümer oder ausdrücklich bevollmächtigter Verwalter des Stellplatzes zu sein, dass keine Parkerlaubnis erteilt wurde und die Fläche eindeutig als Privatgrundstück gekennzeichnet ist. Mit Signatur wird der sofortige Einsatzbeginn vor Ablauf der Widerrufsfrist verlangt.",
  },
  {
    title: "§ 4 Schutzklausel & Haftung bei Falschmeldung (§ 5 AGB / § 263 StGB)",
    body: "Alle Fotos wurden aktuell vor Ort inkl. GPS-Koordinaten und Zeitstempel aufgenommen. Bei unberechtigter, wahrheitswidriger oder manipulierter Meldung haftet der Auftraggeber unbeschränkt für sämtliche Abschlepp-, Leerfahrt-, Verwahr- und Rechtsverfolgungskosten und stellt SoS Abschlepp von Ansprüchen Dritter frei.",
  },
];

async function loadLogoDataUrl(): Promise<string | null> {
  try {
    const res = await fetch("/sos-abschlepp-logo.jpg");
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () =>
        resolve(typeof reader.result === "string" ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

export async function downloadCaseConfirmationPdf(report: CaseReport): Promise<void> {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;

  const roleLabels: Record<string, string> = {
    eigentuemer: "Eigentümer",
    mieter: "Mieter / Pächter",
    hausverwaltung: "Betreiber / Bevollmächtigter",
    betreiber: "Betreiber / Bevollmächtigter",
  };

  const logoDataUrl = await loadLogoDataUrl();

  function drawHeader(subtitle: string) {
    // Deep charcoal banner + amber accent stripe
    doc.setFillColor(10, 14, 24);
    doc.rect(0, 0, pageWidth, 31, "F");
    doc.setFillColor(245, 158, 11);
    doc.rect(0, 31, pageWidth, 1.4, "F");

    if (logoDataUrl) {
      try {
        doc.addImage(logoDataUrl, "JPEG", pageWidth - margin - 40, 3.5, 40, 24);
      } catch {
        // ignore logo errors
      }
    }

    doc.setTextColor(245, 158, 11);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.text("SOS ABSCHLEPP BERLIN  |  VERTRAGS- & BEWEISDOKUMENTATION", margin, 10.5);

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(14.5);
    doc.text(subtitle, margin, 20);

    doc.setTextColor(148, 163, 184);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.text(
      `Vorgangs-ID: ${report.caseNumber}   |   Datum: ${new Date(
        report.createdAt
      ).toLocaleString("de-DE")}   |   24/7 Leitstelle: +381 64 121 1193`,
      margin,
      27
    );
  }

  function drawSectionTitle(title: string, yPos: number): number {
    doc.setFillColor(245, 158, 11);
    doc.rect(margin, yPos, 2.5, 5.2, "F");
    doc.setTextColor(15, 23, 42);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.5);
    doc.text(title, margin + 5, yPos + 4.2);
    return yPos + 8;
  }

  // ==================== PAGE 1: CONTRACT & SUMMARY ====================
  drawHeader(`Abtretungsvertrag & Abschleppauftrag (${report.licensePlate})`);
  let y = 38;

  // Two-column Contracting Parties Card
  y = drawSectionTitle("1. Vertragsparteien", y);
  const colGap = 4;
  const colW = (contentWidth - colGap) / 2;
  const partyBoxH = 29;

  // Left card: Client (Auftraggeber)
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(margin, y, colW, partyBoxH, 2, 2, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text("AUFTRAGGEBER / ZEDENT", margin + 3.5, y + 5.5);
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(9.5);
  doc.text(report.reporterName, margin + 3.5, y + 11);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.2);
  doc.text(
    `Status: ${roleLabels[report.reporterRole] || report.reporterRole}`,
    margin + 3.5,
    y + 16
  );
  doc.text(`E-Mail: ${report.reporterEmail}`, margin + 3.5, y + 20.5);
  doc.text(`Telefon: ${report.reporterPhone}`, margin + 3.5, y + 25);

  // Right card: Operator (Auftragnehmer)
  const rightX = margin + colW + colGap;
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(rightX, y, colW, partyBoxH, 2, 2, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text("AUFTRAGNEHMER / ZESSIONAR", rightX + 3.5, y + 5.5);
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(9.5);
  doc.text("SoS Abschlepp Berlin", rightX + 3.5, y + 11);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.2);
  doc.text("Herzbergstraße 84, 10365 Berlin", rightX + 3.5, y + 16);
  doc.text("24/7 Notruf: +381 64 121 1193", rightX + 3.5, y + 20.5);
  doc.text("E-Mail: jovantrebaljevac@gmail.com", rightX + 3.5, y + 25);
  y += partyBoxH + 6;

  // Section 2: Vehicle & Location Box with realistic Plate Badge
  y = drawSectionTitle("2. Gemeldetes Fahrzeug & Tatort", y);
  const leadPhoto = report.photos[0];
  const gpsStr = leadPhoto
    ? `${leadPhoto.gpsLat.toFixed(6)}, ${leadPhoto.gpsLng.toFixed(6)}${
        typeof leadPhoto.gpsAccuracyM === "number"
          ? ` (±${Math.round(leadPhoto.gpsAccuracyM)} m)`
          : ""
      }`
    : "-";

  const infoBoxH = 31;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(margin, y, contentWidth, infoBoxH, 2, 2, "FD");

  // German EU License Plate graphic inside box
  const plateX = margin + 4;
  const plateY = y + 4.5;
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.5);
  doc.roundedRect(plateX, plateY, 54, 12, 1.2, 1.2, "D");
  doc.setFillColor(0, 51, 153);
  doc.rect(plateX + 0.3, plateY + 0.3, 7, 11.4, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.text("D", plateX + 2.5, plateY + 9.2);
  doc.setTextColor(15, 23, 42);
  doc.setFont("courier", "bold");
  doc.setFontSize(12);
  doc.text(report.licensePlate, plateX + 10, plateY + 8.5);
  doc.setLineWidth(0.2);

  // Details to the right of plate
  const detX = plateX + 60;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text(`Fahrzeugtyp / Farbe: ${report.vehicleDescription}`, detX, y + 7.5);
  doc.text(`Verstoß / Grund: ${report.violationNotes}`, detX, y + 12.8);
  doc.text(
    `Einsatzort: ${report.streetAddress}, Berlin-${report.bezirk}`,
    plateX,
    y + 21.5
  );
  doc.text(
    `Stellplatz / Objekt: ${report.spotDescription}   |   Verifiziertes GPS: ${gpsStr}`,
    plateX,
    y + 26.8
  );
  y += infoBoxH + 6;

  // Section 3: Legal Clauses Box (§ 1 - § 4)
  y = drawSectionTitle(
    "3. Vertragstext: Abtretungserklärung & Schutzklausel (§ 398 BGB)",
    y
  );
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);

  const clauseBlocks = CONTRACT_CLAUSES.map((c) => {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.8);
    const lines = doc.splitTextToSize(c.body, contentWidth - 8);
    return { ...c, lines };
  });

  const totalClauseH =
    clauseBlocks.reduce((acc, c) => acc + 5 + c.lines.length * 3.4 + 2.5, 0) + 4;

  doc.roundedRect(margin, y, contentWidth, totalClauseH, 2, 2, "FD");
  let cy = y + 5;
  clauseBlocks.forEach((c) => {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.2);
    doc.setTextColor(15, 23, 42);
    doc.text(c.title, margin + 4, cy);
    cy += 3.8;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.8);
    doc.setTextColor(51, 65, 85);
    doc.text(c.lines, margin + 4, cy);
    cy += c.lines.length * 3.4 + 2.8;
  });
  y += totalClauseH + 6;

  // Section 4: Signature & Forensic Audit Log side-by-side
  y = drawSectionTitle("4. Elektronische Signatur & Signatur-Audit-Log", y);
  const signH = 38;
  const sigColW = contentWidth * 0.46;
  const auditColW = contentWidth - sigColW - colGap;
  const auditX = margin + sigColW + colGap;

  // Left: Signature box
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(148, 163, 184);
  doc.roundedRect(margin, y, sigColW, signH, 2, 2, "FD");
  if (report.assignmentSignatureDataUrl.startsWith("data:image/")) {
    try {
      doc.addImage(
        report.assignmentSignatureDataUrl,
        "PNG",
        margin + 6,
        y + 3,
        sigColW - 12,
        24
      );
    } catch {
      // ignore image error
    }
  }
  doc.setDrawColor(203, 213, 225);
  doc.line(margin + 4, y + 29, margin + sigColW - 4, y + 29);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.3);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `Berlin, ${new Date(report.auditLog.signedAt).toLocaleDateString("de-DE")} - ${report.reporterName}`,
    margin + 4,
    y + 34
  );

  // Right: Forensic Audit Log Box
  doc.setFillColor(15, 23, 42);
  doc.setDrawColor(245, 158, 11);
  doc.roundedRect(auditX, y, auditColW, signH, 2, 2, "FD");
  doc.setTextColor(245, 158, 11);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.text("AUDIT-LOG SIGNATUR-INTEGRITÄT", auditX + 4, y + 6);

  doc.setTextColor(226, 232, 240);
  doc.setFont("courier", "normal");
  doc.setFontSize(7.2);
  doc.text(`Zeitstempel: ${report.auditLog.signedAt}`, auditX + 4, y + 12);
  doc.text(`Vertrag:     ${report.auditLog.contractVersion}`, auditX + 4, y + 17);
  doc.text(
    `Schutz § 5:  ${report.auditLog.falseReportClauseVersion} (Bestätigt: JA)`,
    auditX + 4,
    y + 22
  );
  doc.text(`IP-Adresse:  ${report.auditLog.ipAddress}`, auditX + 4, y + 27);
  doc.text(
    `SHA-256:     ${report.auditLog.signatureSha256.slice(0, 28)}...`,
    auditX + 4,
    y + 32
  );

  // ==================== PAGE 2+: EVIDENCE PHOTOS GRID ====================
  if (report.photos.length > 0) {
    doc.addPage();
    drawHeader(`Anlage: Beweisfotos & GPS-Metadaten (${report.licensePlate})`);
    y = 39;
    y = drawSectionTitle("Forensische Fotodokumentation (inkl. GPS & Zeitstempel)", y);

    const cardW = (contentWidth - 5) / 2;
    const cardH = 82;

    report.photos.forEach((photo, idx) => {
      const col = idx % 2;
      if (col === 0 && idx > 0 && y + cardH > pageHeight - 18) {
        doc.addPage();
        drawHeader(`Anlage: Beweisfotos (Fortsetzung) — ${report.licensePlate}`);
        y = 39;
      }

      const x = margin + col * (cardW + 5);
      const kindLabels: Record<string, string> = {
        plate_closeup: "1. Nahaufnahme Fahrzeug & Kennzeichen",
        wide_front: "2. Vorne (Fahrzeug & Beschilderung)",
        wide_back: "3. Hinten (Fahrzeug & Parklinien)",
        wide_left: "4. Links (Fahrzeugseite)",
        wide_right: "5. Rechts (Fahrzeugseite & Umgebung)",
        wide_context: "2. Weitwinkel (Stellplatz / Beschilderung)",
        damage_optional: `${idx + 1}. Zusatzfoto / Vorschäden`,
      };
      const kindLabel =
        kindLabels[photo.kind] ?? `${idx + 1}. Beweisfoto`;

      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(203, 213, 225);
      doc.roundedRect(x, y, cardW, cardH, 2, 2, "FD");

      // Card header strip
      doc.setFillColor(15, 23, 42);
      doc.rect(x, y, cardW, 7.5, "F");
      doc.setTextColor(245, 158, 11);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.text(kindLabel, x + 3, y + 5.2);

      // Photo image
      try {
        doc.addImage(photo.dataUrl, "JPEG", x + 3, y + 10, cardW - 6, 48);
      } catch {
        // ignore if test mock
      }

      // Metadata lines below image
      doc.setTextColor(15, 23, 42);
      doc.setFont("courier", "normal");
      doc.setFontSize(7);
      doc.text(
        `Zeit:   ${new Date(photo.capturedAt).toLocaleString("de-DE")}`,
        x + 3,
        y + 63
      );
      doc.text(
        `GPS:    ${photo.gpsLat.toFixed(6)}, ${photo.gpsLng.toFixed(6)}`,
        x + 3,
        y + 67.5
      );
      doc.text(`Quelle: ${photo.source}`, x + 3, y + 72);
      if (photo.sha256Hash) {
        doc.text(
          `SHA256: ${photo.sha256Hash.slice(0, 26)}...`,
          x + 3,
          y + 76.5
        );
      }

      if (col === 1 || idx === report.photos.length - 1) {
        y += cardH + 6;
      }
    });
  }

  // Footer on every page
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, pageHeight - 12, pageWidth - margin, pageHeight - 12);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      "SoS Abschlepp Berlin  |  Herzbergstraße 84, 10365 Berlin  |  jovantrebaljevac@gmail.com  |  Dieses Dokument wurde elektronisch erstellt.",
      margin,
      pageHeight - 7.5
    );
    doc.text(`Seite ${p} / ${totalPages}`, pageWidth - margin - 18, pageHeight - 7.5);
  }

  doc.save(`${report.caseNumber}-Abtretung-Bestaetigung.pdf`);
}
