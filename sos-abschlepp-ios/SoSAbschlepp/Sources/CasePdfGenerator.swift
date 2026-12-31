import Foundation
import UIKit

struct CompletedCaseReceipt {
    let caseNumber: String
    let licensePlate: String
    let vehicleDescription: String
    let streetAddress: String
    let spotDescription: String
    let bezirk: String
    let reporterRoleLabel: String
    let reporterName: String
    let reporterEmail: String
    let reporterPhone: String
    let contractText: String
    let auditLog: SignatureAuditLogResponse?
    let signatureDataUrl: String
    let photos: [(kindLabel: String, image: UIImage, lat: Double, lng: Double, timestamp: Date)]
    let createdAt: Date
}

enum CasePdfGenerator {
    private static let clauses: [(String, String)] = [
        (
            "§ 1 Abtretung an Erfüllung statt (§ 398 BGB i. V. m. § 364 Abs. 1 BGB)",
            "Der Auftraggeber tritt hiermit seine Schadensersatz- und Aufwendungsersatzansprüche aus verbotener Eigenmacht (§§ 858, 859, 823 Abs. 2 BGB) gegen den Fahrer und Halter des Fahrzeugs unwiderruflich an SOS Abschlepp ab. SOS Abschlepp nimmt diese Abtretung an Erfüllung statt an."
        ),
        (
            "§ 2 Kostenfreiheit für berechtigte Auftraggeber (0,00 €)",
            "Die Beauftragung, Umsetzung, Beweissicherung und rechtliche Durchsetzung sind für den berechtigten Auftraggeber vollständig kostenfrei (0,00 € – auch bei Leerfahrt). Das Durchsetzungs- und Ausfallrisiko trägt allein SOS Abschlepp."
        ),
        (
            "§ 3 Berechtigung, Beschilderung & Sofortausführung (§ 356 Abs. 4 BGB)",
            "Der Auftraggeber versichert, Eigentümer, Mieter oder Bevollmächtigter zu sein, dass keine Parkerlaubnis vorlag und die Fläche eindeutig beschildert ist. Mit Signatur wird der sofortige Einsatzbeginn verlangt."
        ),
        (
            "§ 4 Schutzklausel & Haftung bei Falschmeldung (§ 5 AGB / § 263 StGB)",
            "Alle Fotos wurden aktuell vor Ort inkl. GPS und Zeitstempel aufgenommen. Bei unberechtigter oder falscher Meldung haftet der Auftraggeber unbeschränkt für sämtliche Abschlepp-, Verwahr- und Rechtskosten."
        )
    ]

    static func createConfirmationPdf(for receipt: CompletedCaseReceipt) -> URL? {
        let pageRect = CGRect(x: 0, y: 0, width: 595, height: 842) // A4 points
        let renderer = UIGraphicsPDFRenderer(bounds: pageRect)

        let navyDark = UIColor(red: 0.04, green: 0.055, blue: 0.094, alpha: 1.0)
        let amber = UIColor(red: 0.96, green: 0.62, blue: 0.04, alpha: 1.0)
        let cardBg = UIColor(red: 0.97, green: 0.98, blue: 0.99, alpha: 1.0)
        let borderGray = UIColor(red: 0.80, green: 0.84, blue: 0.88, alpha: 1.0)
        let slateDark = UIColor(red: 0.06, green: 0.09, blue: 0.16, alpha: 1.0)
        let slateMuted = UIColor(red: 0.39, green: 0.45, blue: 0.55, alpha: 1.0)

        let margin: CGFloat = 34
        let contentW = pageRect.width - margin * 2

        func drawHeader(ctx: UIGraphicsPDFRendererContext, subtitle: String) {
            let cg = ctx.cgContext
            cg.setFillColor(navyDark.cgColor)
            cg.fill(CGRect(x: 0, y: 0, width: pageRect.width, height: 82))
            cg.setFillColor(amber.cgColor)
            cg.fill(CGRect(x: 0, y: 82, width: pageRect.width, height: 3))

            if let logoImg = UIImage(named: "SoSLogo") {
                logoImg.draw(in: CGRect(x: pageRect.width - margin - 106, y: 9, width: 106, height: 64))
            }

            ("SOS ABSCHLEPP BERLIN  |  VERTRAGS- & BEWEISPROTOKOLL" as NSString).draw(
                in: CGRect(x: margin, y: 14, width: contentW - 114, height: 16),
                withAttributes: [
                    .font: UIFont.boldSystemFont(ofSize: 9.5),
                    .foregroundColor: amber
                ]
            )
            (subtitle as NSString).draw(
                in: CGRect(x: margin, y: 31, width: contentW - 114, height: 24),
                withAttributes: [
                    .font: UIFont.boldSystemFont(ofSize: 14),
                    .foregroundColor: UIColor.white
                ]
            )
            let metaLine = "Vorgang: \(receipt.caseNumber)   •   \(receipt.createdAt.formatted(date: .abbreviated, time: .shortened))   •   24/7 Notruf: +381 64 121 1193"
            (metaLine as NSString).draw(
                in: CGRect(x: margin, y: 57, width: contentW - 114, height: 16),
                withAttributes: [
                    .font: UIFont.systemFont(ofSize: 8),
                    .foregroundColor: UIColor(white: 0.78, alpha: 1.0)
                ]
            )
        }

        func drawSectionTitle(cg: CGContext, title: String, y: CGFloat) -> CGFloat {
            cg.setFillColor(amber.cgColor)
            cg.fill(CGRect(x: margin, y: y, width: 5, height: 14))
            (title as NSString).draw(
                in: CGRect(x: margin + 10, y: y - 1, width: contentW - 10, height: 18),
                withAttributes: [
                    .font: UIFont.boldSystemFont(ofSize: 11),
                    .foregroundColor: slateDark
                ]
            )
            return y + 20
        }

        func drawFooter(cg: CGContext, pageNum: Int, totalPages: Int) {
            cg.setStrokeColor(borderGray.cgColor)
            cg.setLineWidth(0.6)
            cg.move(to: CGPoint(x: margin, y: pageRect.height - 32))
            cg.addLine(to: CGPoint(x: pageRect.width - margin, y: pageRect.height - 32))
            cg.strokePath()

            let footerText = "SOS Abschlepp Berlin • Herzbergstraße 84, 10365 Berlin • jovantrebaljevac@gmail.com • Elektronisch erstellt"
            (footerText as NSString).draw(
                in: CGRect(x: margin, y: pageRect.height - 25, width: contentW - 60, height: 14),
                withAttributes: [.font: UIFont.systemFont(ofSize: 7.5), .foregroundColor: slateMuted]
            )
            ("Seite \(pageNum) / \(totalPages)" as NSString).draw(
                in: CGRect(x: pageRect.width - margin - 54, y: pageRect.height - 25, width: 54, height: 14),
                withAttributes: [.font: UIFont.systemFont(ofSize: 7.5), .foregroundColor: slateMuted]
            )
        }

        let totalPages = receipt.photos.isEmpty ? 1 : (1 + Int(ceil(Double(receipt.photos.count) / 4.0)))

        let data = renderer.pdfData { ctx in
            // ==================== PAGE 1 ====================
            ctx.beginPage()
            let cg = ctx.cgContext
            drawHeader(ctx: ctx, subtitle: "Abtretungsvertrag & Auftrag (\(receipt.licensePlate))")
            var y: CGFloat = 100

            // 1. Parties side-by-side
            y = drawSectionTitle(cg: cg, title: "1. Vertragsparteien", y: y)
            let gap: CGFloat = 12
            let colW = (contentW - gap) / 2
            let partyH: CGFloat = 80

            let leftRect = CGRect(x: margin, y: y, width: colW, height: partyH)
            let rightRect = CGRect(x: margin + colW + gap, y: y, width: colW, height: partyH)

            for r in [leftRect, rightRect] {
                let path = UIBezierPath(roundedRect: r, cornerRadius: 6)
                cardBg.setFill()
                path.fill()
                borderGray.setStroke()
                path.lineWidth = 0.8
                path.stroke()
            }

            ("AUFTRAGGEBER / ZEDENT" as NSString).draw(
                in: CGRect(x: leftRect.minX + 10, y: leftRect.minY + 8, width: colW - 20, height: 14),
                withAttributes: [.font: UIFont.boldSystemFont(ofSize: 8), .foregroundColor: slateMuted]
            )
            ("\(receipt.reporterName)\nStatus: \(receipt.reporterRoleLabel)\nE-Mail: \(receipt.reporterEmail)\nTel: \(receipt.reporterPhone)" as NSString).draw(
                in: CGRect(x: leftRect.minX + 10, y: leftRect.minY + 23, width: colW - 20, height: 54),
                withAttributes: [.font: UIFont.systemFont(ofSize: 8.8), .foregroundColor: slateDark]
            )

            ("AUFTRAGNEHMER / ZESSIONAR" as NSString).draw(
                in: CGRect(x: rightRect.minX + 10, y: rightRect.minY + 8, width: colW - 20, height: 14),
                withAttributes: [.font: UIFont.boldSystemFont(ofSize: 8), .foregroundColor: slateMuted]
            )
            ("SOS Abschlepp Berlin\nHerzbergstraße 84, 10365 Berlin\n24/7 Notruf: +381 64 121 1193\njovantrebaljevac@gmail.com" as NSString).draw(
                in: CGRect(x: rightRect.minX + 10, y: rightRect.minY + 23, width: colW - 20, height: 54),
                withAttributes: [.font: UIFont.systemFont(ofSize: 8.8), .foregroundColor: slateDark]
            )
            y += partyH + 16

            // 2. Vehicle & Location box with EU plate graphic
            y = drawSectionTitle(cg: cg, title: "2. Gemeldetes Fahrzeug & Tatort", y: y)
            let infoH: CGFloat = 86
            let infoRect = CGRect(x: margin, y: y, width: contentW, height: infoH)
            let infoPath = UIBezierPath(roundedRect: infoRect, cornerRadius: 6)
            UIColor.white.setFill()
            infoPath.fill()
            borderGray.setStroke()
            infoPath.lineWidth = 0.8
            infoPath.stroke()

            let plateRect = CGRect(x: margin + 12, y: y + 12, width: 150, height: 32)
            let platePath = UIBezierPath(roundedRect: plateRect, cornerRadius: 4)
            slateDark.setStroke()
            platePath.lineWidth = 1.2
            platePath.stroke()

            cg.setFillColor(UIColor(red: 0, green: 0.2, blue: 0.6, alpha: 1).cgColor)
            cg.fill(CGRect(x: plateRect.minX + 1, y: plateRect.minY + 1, width: 20, height: 30))
            ("D" as NSString).draw(
                in: CGRect(x: plateRect.minX + 7, y: plateRect.minY + 14, width: 12, height: 14),
                withAttributes: [.font: UIFont.boldSystemFont(ofSize: 9), .foregroundColor: UIColor.white]
            )
            (receipt.licensePlate as NSString).draw(
                in: CGRect(x: plateRect.minX + 26, y: plateRect.minY + 7, width: 120, height: 22),
                withAttributes: [.font: UIFont.monospacedSystemFont(ofSize: 14, weight: .bold), .foregroundColor: slateDark]
            )

            ("Fahrzeug: \(receipt.vehicleDescription)\nAdresse: \(receipt.streetAddress), Berlin-\(receipt.bezirk)" as NSString).draw(
                in: CGRect(x: plateRect.maxX + 14, y: y + 12, width: contentW - 186, height: 34),
                withAttributes: [.font: UIFont.systemFont(ofSize: 9), .foregroundColor: slateDark]
            )

            let gpsSummary: String
            if let p0 = receipt.photos.first {
                gpsSummary = String(format: "%.6f, %.6f", p0.lat, p0.lng)
            } else {
                gpsSummary = "-"
            }
            ("Stellplatz / Objekt: \(receipt.spotDescription)   •   Verifiziertes GPS: \(gpsSummary)" as NSString).draw(
                in: CGRect(x: margin + 12, y: y + 54, width: contentW - 24, height: 24),
                withAttributes: [.font: UIFont.systemFont(ofSize: 8.8), .foregroundColor: slateDark]
            )
            y += infoH + 16

            // 3. Clauses box
            y = drawSectionTitle(cg: cg, title: "3. Abtretungserklärung & Schutzklauseln (§ 398 BGB)", y: y)
            let clauseH: CGFloat = 228
            let clauseRect = CGRect(x: margin, y: y, width: contentW, height: clauseH)
            let clausePath = UIBezierPath(roundedRect: clauseRect, cornerRadius: 6)
            cardBg.setFill()
            clausePath.fill()
            borderGray.setStroke()
            clausePath.lineWidth = 0.8
            clausePath.stroke()

            var cy = y + 10
            for (cTitle, cBody) in clauses {
                (cTitle as NSString).draw(
                    in: CGRect(x: margin + 12, y: cy, width: contentW - 24, height: 14),
                    withAttributes: [.font: UIFont.boldSystemFont(ofSize: 8.8), .foregroundColor: slateDark]
                )
                cy += 13
                let rect = (cBody as NSString).boundingRect(
                    with: CGSize(width: contentW - 24, height: 60),
                    options: [.usesLineFragmentOrigin],
                    attributes: [.font: UIFont.systemFont(ofSize: 8)],
                    context: nil
                )
                (cBody as NSString).draw(
                    in: CGRect(x: margin + 12, y: cy, width: contentW - 24, height: rect.height + 2),
                    withAttributes: [.font: UIFont.systemFont(ofSize: 8), .foregroundColor: slateMuted]
                )
                cy += rect.height + 9
            }
            y += clauseH + 16

            // 4. Signature & Forensic Audit Log side-by-side
            y = drawSectionTitle(cg: cg, title: "4. Elektronische Signatur & Signatur-Audit-Log", y: y)
            let sigH: CGFloat = 104
            let sigW = contentW * 0.45
            let auditW = contentW - sigW - gap
            let sigBox = CGRect(x: margin, y: y, width: sigW, height: sigH)
            let auditBox = CGRect(x: margin + sigW + gap, y: y, width: auditW, height: sigH)

            let sigPath = UIBezierPath(roundedRect: sigBox, cornerRadius: 6)
            UIColor.white.setFill()
            sigPath.fill()
            borderGray.setStroke()
            sigPath.stroke()

            if let comma = receipt.signatureDataUrl.firstIndex(of: ","),
               let sigData = Data(base64Encoded: String(receipt.signatureDataUrl[receipt.signatureDataUrl.index(after: comma)...])),
               let sigImg = UIImage(data: sigData) {
                sigImg.draw(in: CGRect(x: sigBox.minX + 14, y: sigBox.minY + 8, width: sigW - 28, height: 64))
            }
            cg.setStrokeColor(borderGray.cgColor)
            cg.move(to: CGPoint(x: sigBox.minX + 10, y: sigBox.minY + 78))
            cg.addLine(to: CGPoint(x: sigBox.maxX - 10, y: sigBox.minY + 78))
            cg.strokePath()
            ("Berlin, \(receipt.createdAt.formatted(date: .numeric, time: .omitted)) — \(receipt.reporterName)" as NSString).draw(
                in: CGRect(x: sigBox.minX + 10, y: sigBox.minY + 83, width: sigW - 20, height: 14),
                withAttributes: [.font: UIFont.systemFont(ofSize: 7.8), .foregroundColor: slateMuted]
            )

            let auditPath = UIBezierPath(roundedRect: auditBox, cornerRadius: 6)
            navyDark.setFill()
            auditPath.fill()
            amber.setStroke()
            auditPath.lineWidth = 1.0
            auditPath.stroke()

            ("AUDIT-LOG SIGNATUR-INTEGRITÄT" as NSString).draw(
                in: CGRect(x: auditBox.minX + 12, y: auditBox.minY + 10, width: auditW - 24, height: 14),
                withAttributes: [.font: UIFont.boldSystemFont(ofSize: 8.5), .foregroundColor: amber]
            )

            let auditBody: String
            if let audit = receipt.auditLog {
                auditBody = "Zeit:      \(audit.signedAt)\nVertrag:   \(audit.contractVersion)\nSchutz §5: \(audit.falseReportClauseVersion) (JA)\nIP:        \(audit.ipAddress)\nSHA-256:   \(String(audit.signatureSha256.prefix(24)))..."
            } else {
                auditBody = "Zeit:      \(receipt.createdAt.ISO8601Format())\nVertrag:   Abtretung-398-BGB-2026-v2\nStatus:    Elektronisch signiert"
            }
            (auditBody as NSString).draw(
                in: CGRect(x: auditBox.minX + 12, y: auditBox.minY + 28, width: auditW - 24, height: 68),
                withAttributes: [
                    .font: UIFont.monospacedSystemFont(ofSize: 7.5, weight: .regular),
                    .foregroundColor: UIColor(white: 0.90, alpha: 1.0)
                ]
            )

            drawFooter(cg: cg, pageNum: 1, totalPages: totalPages)

            // ==================== PAGE 2+: PHOTOS 2x2 GRID ====================
            if !receipt.photos.isEmpty {
                var pageNum = 1
                var cardY: CGFloat = 0
                let cardW = (contentW - gap) / 2
                let cardH: CGFloat = 240

                for (idx, item) in receipt.photos.enumerated() {
                    if idx % 4 == 0 {
                        ctx.beginPage()
                        pageNum += 1
                        drawHeader(ctx: ctx, subtitle: "Anlage: Beweisfotos & GPS (\(receipt.licensePlate))")
                        cardY = drawSectionTitle(cg: ctx.cgContext, title: "Forensische Fotodokumentation", y: 100)
                        drawFooter(cg: ctx.cgContext, pageNum: pageNum, totalPages: totalPages)
                    }

                    let col = (idx % 4) % 2
                    let row = (idx % 4) / 2
                    let px = margin + CGFloat(col) * (cardW + gap)
                    let py = cardY + CGFloat(row) * (cardH + 14)

                    let pRect = CGRect(x: px, y: py, width: cardW, height: cardH)
                    let pPath = UIBezierPath(roundedRect: pRect, cornerRadius: 6)
                    cardBg.setFill()
                    pPath.fill()
                    borderGray.setStroke()
                    pPath.stroke()

                    ctx.cgContext.setFillColor(navyDark.cgColor)
                    ctx.cgContext.fill(CGRect(x: px, y: py, width: cardW, height: 22))
                    ("\(idx + 1). \(item.kindLabel)" as NSString).draw(
                        in: CGRect(x: px + 8, y: py + 5, width: cardW - 16, height: 14),
                        withAttributes: [.font: UIFont.boldSystemFont(ofSize: 8.5), .foregroundColor: amber]
                    )

                    item.image.draw(in: CGRect(x: px + 8, y: py + 28, width: cardW - 16, height: 148))

                    let metaStr = String(
                        format: "Zeit: %@\nGPS:  %.6f, %.6f",
                        item.timestamp.formatted(date: .abbreviated, time: .standard),
                        item.lat,
                        item.lng
                    )
                    (metaStr as NSString).draw(
                        in: CGRect(x: px + 8, y: py + 184, width: cardW - 16, height: 42),
                        withAttributes: [
                            .font: UIFont.monospacedSystemFont(ofSize: 7.5, weight: .regular),
                            .foregroundColor: slateDark
                        ]
                    )
                }
            }
        }

        let url = FileManager.default.temporaryDirectory
            .appendingPathComponent("\(receipt.caseNumber)-Abtretung-Bestaetigung.pdf")
        try? data.write(to: url)
        return url
    }
}
