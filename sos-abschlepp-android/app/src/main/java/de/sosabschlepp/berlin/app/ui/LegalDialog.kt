package de.sosabschlepp.berlin.app.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import de.sosabschlepp.berlin.app.state.AppState
import de.sosabschlepp.berlin.app.ui.theme.AmberAccent
import de.sosabschlepp.berlin.app.ui.theme.NavyBg
import de.sosabschlepp.berlin.app.ui.theme.NavyCard
import de.sosabschlepp.berlin.app.ui.theme.TextMuted

enum class LegalTab {
    AGB, WIDERRUF, DATENSCHUTZ, IMPRESSUM, KONTAKT, BARRIEREFREIHEIT;

    fun title(state: AppState): String = when (this) {
        AGB -> state.t("AGB", "Terms (AGB)")
        WIDERRUF -> state.t("Widerruf", "Withdrawal")
        DATENSCHUTZ -> state.t("Datenschutz", "Privacy (GDPR)")
        IMPRESSUM -> state.t("Impressum", "Legal Notice")
        KONTAKT -> state.t("Kontakt", "Contact")
        BARRIEREFREIHEIT -> state.t("Barrierefreiheit", "Accessibility")
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun LegalDialog(
    state: AppState,
    initialTab: LegalTab = LegalTab.AGB,
    onDismiss: () -> Unit
) {
    var selected by remember(initialTab) { mutableStateOf(initialTab) }

    Dialog(
        onDismissRequest = onDismiss,
        properties = DialogProperties(usePlatformDefaultWidth = false)
    ) {
        Scaffold(
            containerColor = NavyBg,
            topBar = {
                TopAppBar(
                    title = {
                        Text(
                            text = state.t("Rechtliches", "Legal Information"),
                            fontWeight = FontWeight.Bold
                        )
                    },
                    actions = {
                        TextButton(onClick = onDismiss) {
                            Text(state.t("Fertig", "Done"), color = AmberAccent, fontWeight = FontWeight.Bold)
                        }
                    },
                    colors = TopAppBarDefaults.topAppBarColors(
                        containerColor = NavyCard,
                        titleContentColor = Color.White
                    )
                )
            }
        ) { padding ->
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(padding)
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .horizontalScroll(rememberScrollState())
                        .padding(horizontal = 16.dp, vertical = 10.dp),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    LegalTab.entries.forEach { tab ->
                        FilterChip(
                            selected = selected == tab,
                            onClick = { selected = tab },
                            label = { Text(tab.title(state), fontSize = 12.sp) },
                            colors = FilterChipDefaults.filterChipColors(
                                selectedContainerColor = AmberAccent,
                                selectedLabelColor = Color.Black,
                                containerColor = NavyCard,
                                labelColor = Color.White
                            )
                        )
                    }
                }

                Column(
                    modifier = Modifier
                        .fillMaxSize()
                        .verticalScroll(rememberScrollState())
                        .padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(12.dp))
                            .background(AmberAccent.copy(alpha = 0.12f))
                            .border(1.dp, AmberAccent.copy(alpha = 0.35f), RoundedCornerShape(12.dp))
                            .padding(12.dp)
                    ) {
                        Text(
                            text = state.t(
                                "Musterentwurf – vor Produktivbetrieb anwaltlich prüfen",
                                "Legal Draft – Have Reviewed by a German Lawyer Before Launch"
                            ),
                            color = AmberAccent,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Bold
                        )
                        Spacer(Modifier.height(4.dp))
                        Text(
                            text = state.t(
                                "Firmendaten, Handelsregisternummer und USt-IdNr. der deutschen GmbH/UG vor Live-Schaltung eintragen.",
                                "Insert official German company registration (GmbH/UG), HRB number, and VAT ID prior to live deployment."
                            ),
                            color = TextMuted,
                            fontSize = 11.sp
                        )
                    }

                    when (selected) {
                        LegalTab.AGB -> {
                            LegalCard(
                                state.t("§ 1 Geltungsbereich & Vertragspartner", "§ 1 Scope & Contracting Parties"),
                                state.t(
                                    "Diese AGB gelten für alle Verträge zwischen SOS Abschlepp (Herzbergstraße 84, 10365 Berlin) und den nutzenden Berechtigten über die Vermittlung und Durchführung von Abschlepp- und Umsetzungsmaßnahmen auf privaten Grundstücken in Berlin.",
                                    "These Terms govern all contracts between SOS Abschlepp (Herzbergstraße 84, 10365 Berlin) and authorized clients regarding towing and relocation services on private property in Berlin."
                                )
                            )
                            LegalCard(
                                state.t("§ 2 Leistungsgegenstand", "§ 2 Scope of Services"),
                                state.t(
                                    "Nach Übermittlung von Standort, Kennzeichen, Beweisfotos und digitaler Signatur beauftragen wir ein lokales Abschleppfahrzeug zur Dokumentation und Beseitigung der Besitzstörung (§§ 858, 859, 862 BGB).",
                                    "After submission of address, license plate, evidence photos, and digital signature, we dispatch a local tow truck to document and remove the unlawful trespass (§§ 858, 859, 862 BGB)."
                                )
                            )
                            LegalCard(
                                state.t("§ 3 Kosten & Abtretung an Erfüllung statt", "§ 3 Fees & Claim Assignment (§ 398 BGB)"),
                                state.t(
                                    "Für berechtigte Melder entstehen 0 € Kosten (auch bei einer Leerfahrt, sofern keine vorsätzlich falschen Angaben gemacht wurden). Der Melder tritt seinen Schadensersatz- und Aufwendungsersatzanspruch gegen den Falschparker gemäß § 398 BGB i. V. m. § 364 Abs. 1 BGB an Erfüllung statt an SOS Abschlepp ab.",
                                    "Authorized reporters pay €0 (even on an empty run, provided no intentionally false information was submitted). The reporter assigns their statutory reimbursement claim against the offender to SOS Abschlepp in lieu of performance (§ 398 BGB in conjunction with § 364(1) BGB)."
                                )
                            )
                            LegalCard(
                                state.t("§ 4 Beschilderung, Berechtigung & Pflicht-Metadaten", "§ 4 Signage, Authorization & Mandatory Metadata"),
                                state.t(
                                    "Der Melder bestätigt, Eigentümer, Mieter, Pächter oder sonst Nutzungsberechtigter des Stellplatzes zu sein und dass der Privatparkplatz deutlich beschildert ist. Zum Schutz vor Missbrauch sind aktuelle Fotos mit verifizierten GPS-Koordinaten und Aufnahmezeitstempel verpflichtend.",
                                    "The reporter confirms they are the owner, tenant, or authorized user of the parking space and that private signage is clearly visible. To prevent abuse, current photos with verified GPS coordinates and capture timestamps are mandatory."
                                )
                            )
                            LegalCard(
                                state.t("§ 5 Schutzklausel & Haftung bei Falschmeldung", "§ 5 Anti-False-Report Clause & Liability"),
                                state.t(
                                    "Erweist sich eine Meldung als unberechtigt, wahrheitswidrig oder manipuliert, haftet der Melder unbeschränkt für alle Abschlepp-, Leerfahrt-, Verwahr- und Rechtsverfolgungskosten und stellt SOS Abschlepp von Ansprüchen Dritter frei. Strafanzeige (§ 263 StGB) bleibt bei Vorsatz vorbehalten.",
                                    "If a report proves unauthorized, untruthful, or manipulated, the reporter is fully liable for all towing, empty-run, storage, and legal costs and indemnifies SOS Abschlepp against all third-party claims."
                                )
                            )
                            LegalCard(
                                state.t("§ 6 Kostentabelle für Falschparker (Teil B)", "§ 6 Fee Schedule for Offending Drivers (Part B)"),
                                state.t(
                                    "Abschleppvorgang PKW (tagsüber): 265,00 € • Nacht-/Wochenendzuschlag: +45,00 € • Leerfahrt: 115,00 € • Verwahrhof-Standzeit: 22,00 €/Tag. Zahlung bei Abholung per EC-/Girocard, Kreditkarte oder Bar. Widerspruch über das Fahrer-Portal möglich.",
                                    "Standard Car Tow (day): €265 • Night/Weekend surcharge: +€45 • Empty run: €115 • Yard storage: €22/day. Payment via debit/credit card or cash."
                                )
                            )
                        }

                        LegalTab.WIDERRUF -> {
                            LegalCard(
                                state.t("Widerrufsrecht (14 Tage)", "Right of Withdrawal (14 Days)"),
                                state.t(
                                    "Verbraucher können den Vertrag binnen 14 Tagen ohne Angabe von Gründen per E-Mail an jovantrebaljevac@gmail.com oder telefonisch unter +381 64 121 1193 widerrufen.",
                                    "Consumers may withdraw from the contract within 14 days without giving reasons by emailing jovantrebaljevac@gmail.com or calling +381 64 121 1193."
                                )
                            )
                            LegalCard(
                                state.t("Vorzeitiges Erlöschen bei Soforteinsatz (§ 356 Abs. 4 BGB)", "Early Expiry Upon Immediate Dispatch (§ 356(4) BGB)"),
                                state.t(
                                    "Mit Absenden einer Meldung verlangen Sie ausdrücklich, dass der Abschleppdienst sofort nach Vertragsschluss mit der Ausführung beginnt. Ihnen ist bekannt, dass Ihr Widerrufsrecht bei vollständiger Vertragserfüllung vorzeitig erlischt.",
                                    "By submitting a report, you expressly request that towing operations begin immediately upon contract conclusion and acknowledge that your right of withdrawal expires once performed."
                                )
                            )
                        }

                        LegalTab.DATENSCHUTZ -> {
                            LegalCard(
                                state.t("Verantwortlicher (Art. 4 Nr. 7 DSGVO)", "Controller (Art. 4(7) GDPR)"),
                                state.t(
                                    "SOS Abschlepp (Projektbetrieb), Kontakt: jovantrebaljevac@gmail.com, Telefon: +381 64 121 1193.",
                                    "SOS Abschlepp (Operations), Email: jovantrebaljevac@gmail.com, Phone: +381 64 121 1193."
                                )
                            )
                            LegalCard(
                                state.t("Verarbeitete Daten & Rechtsgrundlage", "Processed Data & Legal Basis"),
                                state.t(
                                    "Verarbeitet werden Adresse, verifizierte GPS-Koordinaten, Fotozeitstempel, Kennzeichen, Beweisfotos, SHA-256-Prüfsummen, digitale Unterschrift und Kontaktdaten gemäß Art. 6 Abs. 1 lit. b, c und f DSGVO zur Beweissicherung und Auftragsabwicklung.",
                                    "We process address, GPS coordinates, timestamps, license plate, photos, SHA-256 hashes, signature, and contact details under Art. 6(1)(b), (c), and (f) GDPR."
                                )
                            )
                        }

                        LegalTab.IMPRESSUM -> {
                            LegalCard(
                                state.t("Angaben gemäß § 5 DDG (Platzhalter)", "Information Pursuant to § 5 DDG (Placeholders)"),
                                state.t(
                                    "[VOLLSTÄNDIGER FIRMENNAME UG/GmbH]\n[LADUNGSFÄHIGE GESCHÄFTSADRESSE, kein Postfach!]\n[VERTRETUNGSBERECHTIGTER GESCHÄFTSFÜHRER]",
                                    "[COMPANY LEGAL NAME UG/GmbH]\n[REGISTERED STREET ADDRESS, no P.O. Box!]\n[MANAGING DIRECTOR NAME]"
                                )
                            )
                            LegalCard(
                                state.t("Kontakt", "Contact"),
                                "Telefon: +381 64 121 1193\nE-Mail: jovantrebaljevac@gmail.com"
                            )
                            LegalCard(
                                state.t("Handelsregister, Amtsgericht & USt-IdNr.", "Commercial Register & VAT ID"),
                                "Registergericht: [AMTSGERICHT]\nHandelsregister: [HRB-NUMMER]\nUSt-IdNr.: [DE-UMSATZSTEUER-ID]"
                            )
                        }

                        LegalTab.KONTAKT -> {
                            LegalCard(
                                state.t("24/7 Einsatz- & Dispositionszentrale Berlin", "24/7 Berlin Dispatch & Hotline"),
                                state.t(
                                    "Telefon / Hotline: +381 64 121 1193\nE-Mail: jovantrebaljevac@gmail.com\nStandort / Verwahrhof: Herzbergstraße 84, 10365 Berlin\nErreichbarkeit: Mo–So 00:00–24:00 Uhr",
                                    "Phone / Hotline: +381 64 121 1193\nEmail: jovantrebaljevac@gmail.com\nImpound Yard: Herzbergstraße 84, 10365 Berlin\nHours: Mon–Sun 00:00–24:00"
                                )
                            )
                        }

                        LegalTab.BARRIEREFREIHEIT -> {
                            LegalCard(
                                state.t("Erklärung zur Barrierefreiheit (BFSG / WCAG 2.1 AA)", "Accessibility Statement (BFSG / WCAG 2.1 AA)"),
                                state.t(
                                    "Wir sind bemüht, die SOS Abschlepp App und Website im Einklang mit dem Barrierefreiheitsstärkungsgesetz (BFSG) und den WCAG 2.1 AA Richtlinien barrierefrei zugänglich zu machen.",
                                    "We strive to keep the SOS Abschlepp app and website accessible under the German Accessibility Strengthening Act (BFSG) and WCAG 2.1 AA standards."
                                )
                            )
                        }
                    }
                    Spacer(Modifier.height(12.dp))
                }
            }
        }
    }
}

@Composable
private fun LegalCard(title: String, body: String) {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(12.dp))
            .background(NavyCard)
            .padding(14.dp)
    ) {
        Text(
            text = title,
            color = Color.White,
            fontSize = 14.sp,
            fontWeight = FontWeight.Bold
        )
        Spacer(Modifier.height(6.dp))
        Text(
            text = body,
            color = TextMuted,
            fontSize = 13.sp,
            lineHeight = 18.sp
        )
    }
}
