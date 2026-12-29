package de.sosabschlepp.berlin.app.util

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Rect
import android.graphics.RectF
import android.graphics.Typeface
import android.graphics.pdf.PdfDocument
import android.text.Layout
import android.text.StaticLayout
import android.text.TextPaint
import android.util.Base64
import de.sosabschlepp.berlin.app.R
import de.sosabschlepp.berlin.app.model.CompletedCaseReceipt
import java.io.File
import java.io.FileOutputStream
import java.util.Locale
import kotlin.math.ceil

object CasePdfGenerator {

    private val clauses = listOf(
        "§ 1 Abtretung an Erfüllung statt (§ 398 BGB i. V. m. § 364 Abs. 1 BGB)" to
            "Der Auftraggeber tritt hiermit seine Schadensersatz- und Aufwendungsersatzansprüche aus verbotener Eigenmacht (§§ 858, 859, 823 Abs. 2 BGB) gegen den Fahrer und Halter des Fahrzeugs unwiderruflich an SoS Abschlepp ab. SoS Abschlepp nimmt diese Abtretung an Erfüllung statt an.",
        "§ 2 Kostenfreiheit für berechtigte Auftraggeber (0,00 €)" to
            "Die Beauftragung, Umsetzung, Beweissicherung und rechtliche Durchsetzung sind für den berechtigten Auftraggeber vollständig kostenfrei (0,00 € – auch bei Leerfahrt). Das Durchsetzungs- und Ausfallrisiko trägt allein SoS Abschlepp.",
        "§ 3 Berechtigung, Beschilderung & Sofortausführung (§ 356 Abs. 4 BGB)" to
            "Der Auftraggeber versichert, Eigentümer, Mieter oder Bevollmächtigter zu sein, dass keine Parkerlaubnis vorlag und die Fläche eindeutig beschildert ist. Mit Signatur wird der sofortige Einsatzbeginn verlangt.",
        "§ 4 Schutzklausel & Haftung bei Falschmeldung (§ 5 AGB / § 263 StGB)" to
            "Alle Fotos wurden aktuell vor Ort inkl. GPS und Zeitstempel aufgenommen. Bei unberechtigter oder falscher Meldung haftet der Auftraggeber unbeschränkt für sämtliche Abschlepp-, Verwahr- und Rechtskosten."
    )

    fun createConfirmationPdf(context: Context, receipt: CompletedCaseReceipt): File? {
        return runCatching {
            val pageW = 595
            val pageH = 842
            val margin = 34f
            val contentW = pageW - margin * 2f

            val navyDark = Color.rgb(10, 14, 24)
            val amber = Color.rgb(245, 158, 11)
            val cardBg = Color.rgb(248, 250, 252)
            val borderGray = Color.rgb(203, 213, 225)
            val slateDark = Color.rgb(15, 23, 42)
            val slateMuted = Color.rgb(100, 116, 139)

            val doc = PdfDocument()
            val totalPages = if (receipt.photos.isEmpty()) 1 else 1 + ceil(receipt.photos.size / 4.0).toInt()
            val logoBmp = runCatching {
                BitmapFactory.decodeResource(context.resources, R.drawable.sos_logo)
            }.getOrNull()

            fun drawHeader(c: Canvas, subtitle: String) {
                val fill = Paint(Paint.ANTI_ALIAS_FLAG)
                fill.color = navyDark
                c.drawRect(0f, 0f, pageW.toFloat(), 82f, fill)
                fill.color = amber
                c.drawRect(0f, 82f, pageW.toFloat(), 85f, fill)

                if (logoBmp != null) {
                    val dst = RectF(pageW - margin - 106f, 9f, pageW - margin, 73f)
                    c.drawBitmap(logoBmp, null, dst, null)
                }

                val tp = TextPaint(Paint.ANTI_ALIAS_FLAG)
                tp.color = amber
                tp.textSize = 9.5f
                tp.typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
                c.drawText("SOS ABSCHLEPP BERLIN  |  VERTRAGS- & BEWEISPROTOKOLL", margin, 26f, tp)

                tp.color = Color.WHITE
                tp.textSize = 14f
                c.drawText(subtitle, margin, 48f, tp)

                tp.color = Color.rgb(200, 210, 220)
                tp.textSize = 8f
                tp.typeface = Typeface.DEFAULT
                val dateStr = LocationAndPhotoHelper.formatDeDateTime(receipt.createdAtMillis)
                c.drawText(
                    "Vorgang: ${receipt.caseNumber}   •   $dateStr   •   24/7 Notruf: +381 64 121 1193",
                    margin,
                    68f,
                    tp
                )
            }

            fun drawSectionTitle(c: Canvas, title: String, y: Float): Float {
                val p = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = amber }
                c.drawRect(margin, y, margin + 5f, y + 14f, p)
                val tp = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
                    color = slateDark
                    textSize = 11f
                    typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
                }
                c.drawText(title, margin + 10f, y + 11f, tp)
                return y + 20f
            }

            fun drawFooter(c: Canvas, pageNum: Int) {
                val lineP = Paint().apply {
                    color = borderGray
                    strokeWidth = 0.8f
                }
                c.drawLine(margin, pageH - 32f, pageW - margin, pageH - 32f, lineP)
                val tp = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
                    color = slateMuted
                    textSize = 7.5f
                }
                c.drawText(
                    "SoS Abschlepp Berlin • Herzbergstraße 84, 10365 Berlin • jovantrebaljevac@gmail.com • Elektronisch erstellt",
                    margin,
                    pageH - 16f,
                    tp
                )
                c.drawText("Seite $pageNum / $totalPages", pageW - margin - 50f, pageH - 16f, tp)
            }

            fun drawMultiline(c: Canvas, text: String, x: Float, y: Float, w: Float, paint: TextPaint): Float {
                val layout = StaticLayout.Builder.obtain(text, 0, text.length, paint, w.toInt())
                    .setAlignment(Layout.Alignment.ALIGN_NORMAL)
                    .setLineSpacing(1.5f, 1.0f)
                    .build()
                c.save()
                c.translate(x, y)
                layout.draw(c)
                c.restore()
                return layout.height.toFloat()
            }

            // ================= PAGE 1 =================
            val page1Info = PdfDocument.PageInfo.Builder(pageW, pageH, 1).create()
            val page1 = doc.startPage(page1Info)
            val c1 = page1.canvas
            drawHeader(c1, "Abtretungsvertrag & Auftrag (${receipt.licensePlate})")
            var y = 100f

            // 1. Vertragsparteien
            y = drawSectionTitle(c1, "1. Vertragsparteien", y)
            val gap = 12f
            val colW = (contentW - gap) / 2f
            val partyH = 82f
            val cardPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = cardBg }
            val strokePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                style = Paint.Style.STROKE
                color = borderGray
                strokeWidth = 0.8f
            }

            val leftR = RectF(margin, y, margin + colW, y + partyH)
            val rightR = RectF(margin + colW + gap, y, margin + colW * 2f + gap, y + partyH)
            c1.drawRoundRect(leftR, 6f, 6f, cardPaint)
            c1.drawRoundRect(leftR, 6f, 6f, strokePaint)
            c1.drawRoundRect(rightR, 6f, 6f, cardPaint)
            c1.drawRoundRect(rightR, 6f, 6f, strokePaint)

            val labelTp = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
                color = slateMuted
                textSize = 8f
                typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
            }
            val bodyTp = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
                color = slateDark
                textSize = 8.6f
            }

            c1.drawText("AUFTRAGGEBER / ZEDENT", leftR.left + 10f, leftR.top + 16f, labelTp)
            drawMultiline(
                c1,
                "${receipt.reporterName}\nStatus: ${receipt.reporterRoleLabel}\nE-Mail: ${receipt.reporterEmail}\nTel: ${receipt.reporterPhone}",
                leftR.left + 10f,
                leftR.top + 22f,
                colW - 20f,
                bodyTp
            )

            c1.drawText("AUFTRAGNEHMER / ZESSIONAR", rightR.left + 10f, rightR.top + 16f, labelTp)
            drawMultiline(
                c1,
                "SoS Abschlepp Berlin\nHerzbergstraße 84, 10365 Berlin\n24/7 Notruf: +381 64 121 1193\njovantrebaljevac@gmail.com",
                rightR.left + 10f,
                rightR.top + 22f,
                colW - 20f,
                bodyTp
            )
            y += partyH + 16f

            // 2. Gemeldetes Fahrzeug & Tatort
            y = drawSectionTitle(c1, "2. Gemeldetes Fahrzeug & Tatort", y)
            val infoH = 86f
            val infoR = RectF(margin, y, margin + contentW, y + infoH)
            val whitePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.WHITE }
            c1.drawRoundRect(infoR, 6f, 6f, whitePaint)
            c1.drawRoundRect(infoR, 6f, 6f, strokePaint)

            val plateR = RectF(margin + 12f, y + 12f, margin + 162f, y + 44f)
            val plateStroke = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                style = Paint.Style.STROKE
                color = slateDark
                strokeWidth = 1.2f
            }
            c1.drawRoundRect(plateR, 4f, 4f, plateStroke)
            val euPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.rgb(0, 51, 153) }
            c1.drawRect(plateR.left + 1f, plateR.top + 1f, plateR.left + 21f, plateR.bottom - 1f, euPaint)
            val dTp = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
                color = Color.WHITE
                textSize = 9f
                typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
            }
            c1.drawText("D", plateR.left + 7f, plateR.top + 22f, dTp)
            val plateTp = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
                color = slateDark
                textSize = 13.5f
                typeface = Typeface.create(Typeface.MONOSPACE, Typeface.BOLD)
            }
            c1.drawText(receipt.licensePlate, plateR.left + 26f, plateR.top + 21f, plateTp)

            drawMultiline(
                c1,
                "Fahrzeug: ${receipt.vehicleDescription}\nAdresse: ${receipt.streetAddress}, Berlin-${receipt.bezirk}",
                plateR.right + 14f,
                y + 12f,
                contentW - 186f,
                bodyTp
            )
            val gpsSummary = receipt.photos.firstOrNull()?.let {
                String.format(Locale.US, "%.6f, %.6f", it.lat, it.lng)
            } ?: "-"
            c1.drawText(
                "Stellplatz / Objekt: ${receipt.spotDescription}   •   Verifiziertes GPS: $gpsSummary",
                margin + 12f,
                y + 68f,
                bodyTp
            )
            y += infoH + 16f

            // 3. Clauses
            y = drawSectionTitle(c1, "3. Abtretungserklärung & Schutzklauseln (§ 398 BGB)", y)
            val clauseH = 228f
            val clauseR = RectF(margin, y, margin + contentW, y + clauseH)
            c1.drawRoundRect(clauseR, 6f, 6f, cardPaint)
            c1.drawRoundRect(clauseR, 6f, 6f, strokePaint)

            val cTitleTp = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
                color = slateDark
                textSize = 8.6f
                typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
            }
            val cBodyTp = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
                color = slateMuted
                textSize = 7.9f
            }
            var cy = y + 10f
            for ((ct, cb) in clauses) {
                c1.drawText(ct, margin + 12f, cy + 9f, cTitleTp)
                cy += 13f
                val used = drawMultiline(c1, cb, margin + 12f, cy, contentW - 24f, cBodyTp)
                cy += used + 8f
            }
            y += clauseH + 16f

            // 4. Signature & Forensic Audit Log
            y = drawSectionTitle(c1, "4. Elektronische Signatur & Signatur-Audit-Log", y)
            val sigH = 104f
            val sigW = contentW * 0.45f
            val auditW = contentW - sigW - gap
            val sigBox = RectF(margin, y, margin + sigW, y + sigH)
            val auditBox = RectF(margin + sigW + gap, y, margin + contentW, y + sigH)

            c1.drawRoundRect(sigBox, 6f, 6f, whitePaint)
            c1.drawRoundRect(sigBox, 6f, 6f, strokePaint)

            val commaIdx = receipt.signatureDataUrl.indexOf(',')
            if (commaIdx >= 0) {
                val rawB64 = receipt.signatureDataUrl.substring(commaIdx + 1)
                val sigBytes = Base64.decode(rawB64, Base64.DEFAULT)
                BitmapFactory.decodeByteArray(sigBytes, 0, sigBytes.size)?.let { sigBmp ->
                    c1.drawBitmap(
                        sigBmp,
                        null,
                        RectF(sigBox.left + 14f, sigBox.top + 8f, sigBox.right - 14f, sigBox.top + 72f),
                        null
                    )
                }
            }
            c1.drawLine(sigBox.left + 10f, sigBox.top + 78f, sigBox.right - 10f, sigBox.top + 78f, strokePaint)
            val sigMetaTp = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
                color = slateMuted
                textSize = 7.6f
            }
            c1.drawText(
                "Berlin, ${LocationAndPhotoHelper.formatDeDate(receipt.createdAtMillis)} — ${receipt.reporterName}",
                sigBox.left + 10f,
                sigBox.top + 92f,
                sigMetaTp
            )

            val navyPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = navyDark }
            val amberBorder = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                style = Paint.Style.STROKE
                color = amber
                strokeWidth = 1f
            }
            c1.drawRoundRect(auditBox, 6f, 6f, navyPaint)
            c1.drawRoundRect(auditBox, 6f, 6f, amberBorder)
            val auditHeadTp = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
                color = amber
                textSize = 8.4f
                typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
            }
            c1.drawText("AUDIT-LOG SIGNATUR-INTEGRITÄT", auditBox.left + 12f, auditBox.top + 18f, auditHeadTp)

            val auditBody = receipt.auditLog?.let { a ->
                "Zeit:      ${a.signedAt}\nVertrag:   ${a.contractVersion}\nSchutz §5: ${a.falseReportClauseVersion} (JA)\nIP:        ${a.ipAddress}\nSHA-256:   ${a.signatureSha256.take(24)}..."
            } ?: "Zeit:      ${LocationAndPhotoHelper.formatIsoUtc(receipt.createdAtMillis)}\nVertrag:   Abtretung-398-BGB-2026-v2\nStatus:    Elektronisch signiert"

            val monoTp = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
                color = Color.rgb(228, 232, 238)
                textSize = 7.3f
                typeface = Typeface.MONOSPACE
            }
            drawMultiline(c1, auditBody, auditBox.left + 12f, auditBox.top + 26f, auditW - 24f, monoTp)

            drawFooter(c1, 1)
            doc.finishPage(page1)

            // ================= PAGE 2+: PHOTOS =================
            if (receipt.photos.isNotEmpty()) {
                val cardW = (contentW - gap) / 2f
                val cardH = 240f
                var pageNum = 1
                var currentPage: PdfDocument.Page? = null
                var cardY = 0f

                receipt.photos.forEachIndexed { idx, item ->
                    if (idx % 4 == 0) {
                        currentPage?.let { doc.finishPage(it) }
                        pageNum += 1
                        val pInfo = PdfDocument.PageInfo.Builder(pageW, pageH, pageNum).create()
                        currentPage = doc.startPage(pInfo)
                        val cp = currentPage!!.canvas
                        drawHeader(cp, "Anlage: Beweisfotos & GPS (${receipt.licensePlate})")
                        cardY = drawSectionTitle(cp, "Forensische Fotodokumentation", 100f)
                        drawFooter(cp, pageNum)
                    }

                    val cp = currentPage!!.canvas
                    val col = (idx % 4) % 2
                    val row = (idx % 4) / 2
                    val px = margin + col * (cardW + gap)
                    val py = cardY + row * (cardH + 14f)

                    val pR = RectF(px, py, px + cardW, py + cardH)
                    cDrawPhotoCard(cp, pR, idx + 1, item, cardPaint, strokePaint, navyPaint, amber, slateDark)
                }
                currentPage?.let { doc.finishPage(it) }
            }

            val outFile = File(context.cacheDir, "${receipt.caseNumber}-Abtretung-Bestaetigung.pdf")
            FileOutputStream(outFile).use { fos ->
                doc.writeTo(fos)
            }
            doc.close()
            outFile
        }.getOrNull()
    }

    private fun cDrawPhotoCard(
        cp: Canvas,
        pR: RectF,
        number: Int,
        item: de.sosabschlepp.berlin.app.model.PdfPhotoItem,
        cardPaint: Paint,
        strokePaint: Paint,
        navyPaint: Paint,
        amber: Int,
        slateDark: Int
    ) {
        cp.drawRoundRect(pR, 6f, 6f, cardPaint)
        cp.drawRoundRect(pR, 6f, 6f, strokePaint)
        cp.drawRect(pR.left, pR.top, pR.right, pR.top + 22f, navyPaint)

        val headTp = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
            color = amber
            textSize = 8.4f
            typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
        }
        cp.drawText("$number. ${item.kindLabel}", pR.left + 8f, pR.top + 14f, headTp)

        val imgDst = RectF(pR.left + 8f, pR.top + 28f, pR.right - 8f, pR.top + 176f)
        cp.drawBitmap(item.bitmap, Rect(0, 0, item.bitmap.width, item.bitmap.height), imgDst, null)

        val metaTp = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
            color = slateDark
            textSize = 7.5f
            typeface = Typeface.MONOSPACE
        }
        val dt = LocationAndPhotoHelper.formatDeDateTime(item.timestampMillis)
        cp.drawText("Zeit: $dt", pR.left + 8f, pR.top + 194f, metaTp)
        cp.drawText(
            String.format(Locale.US, "GPS:  %.6f, %.6f", item.lat, item.lng),
            pR.left + 8f,
            pR.top + 208f,
            metaTp
        )
    }
}
