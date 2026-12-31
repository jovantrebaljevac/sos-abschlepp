import SwiftUI

enum LegalTab: String, CaseIterable, Identifiable {
    case agb
    case widerruf
    case datenschutz
    case impressum
    case kontakt
    case barrierefreiheit

    var id: String { rawValue }

    func title(_ state: AppState) -> String {
        switch self {
        case .agb:
            return state.t("AGB", "Terms (AGB)")
        case .widerruf:
            return state.t("Widerruf", "Withdrawal")
        case .datenschutz:
            return state.t("Datenschutz", "Privacy (GDPR)")
        case .impressum:
            return state.t("Impressum", "Legal Notice")
        case .kontakt:
            return state.t("Kontakt", "Contact")
        case .barrierefreiheit:
            return state.t("Barrierefreiheit", "Accessibility")
        }
    }
}

struct LegalSheet: View {
    @Bindable var state: AppState
    @Environment(\.dismiss) private var dismiss
    @State var selectedTab: LegalTab = .agb

    var body: some View {
        NavigationStack {
            VStack(spacing: 0) {
                ScrollView(.horizontal, showsIndicators: false) {
                    HStack(spacing: 8) {
                        ForEach(LegalTab.allCases) { tab in
                            Button {
                                selectedTab = tab
                            } label: {
                                Text(tab.title(state))
                                    .font(.caption.weight(.semibold))
                                    .padding(.horizontal, 12)
                                    .padding(.vertical, 8)
                                    .background(
                                        selectedTab == tab
                                            ? Color.amberAccent
                                            : Color.white.opacity(0.08)
                                    )
                                    .foregroundStyle(selectedTab == tab ? Color.black : Color.white)
                                    .clipShape(Capsule())
                            }
                        }
                    }
                    .padding(.horizontal, 16)
                    .padding(.vertical, 12)
                }
                .background(Color.black.opacity(0.25))

                ScrollView {
                    VStack(alignment: .leading, spacing: 14) {
                        legalDraftBanner

                        switch selectedTab {
                        case .agb:
                            agbContent
                        case .widerruf:
                            widerrufContent
                        case .datenschutz:
                            datenschutzContent
                        case .impressum:
                            impressumContent
                        case .kontakt:
                            kontaktContent
                        case .barrierefreiheit:
                            barrierefreiheitContent
                        }
                    }
                    .padding(16)
                }
            }
            .background(Color(red: 0.06, green: 0.09, blue: 0.14).ignoresSafeArea())
            .navigationTitle(state.t("Rechtliches", "Legal Information"))
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Button(state.t("Fertig", "Done")) {
                        dismiss()
                    }
                }
            }
        }
        .preferredColorScheme(.dark)
    }

    private var legalDraftBanner: some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(
                state.t(
                    "Musterentwurf – vor Produktivbetrieb anwaltlich prüfen",
                    "Legal Draft – Have Reviewed by a German Lawyer Before Launch"
                )
            )
            .font(.caption.weight(.bold))
            .foregroundStyle(Color.amberAccent)
            Text(
                state.t(
                    "Firmendaten, Handelsregisternummer und USt-IdNr. der deutschen GmbH/UG vor Live-Schaltung eintragen.",
                    "Insert official German company registration (GmbH/UG), HRB number, and VAT ID prior to live deployment."
                )
            )
            .font(.caption2)
            .foregroundStyle(.secondary)
        }
        .padding(12)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(Color.amberAccent.opacity(0.12))
        .overlay(
            RoundedRectangle(cornerRadius: 12)
                .stroke(Color.amberAccent.opacity(0.35), lineWidth: 1)
        )
        .clipShape(RoundedRectangle(cornerRadius: 12))
    }

    private var agbContent: some View {
        VStack(alignment: .leading, spacing: 12) {
            legalSection(
                state.t("§ 1 Geltungsbereich & Vertragspartner", "§ 1 Scope & Contracting Parties"),
                state.t(
                    "Diese AGB gelten für alle Verträge zwischen SOS Abschlepp (Herzbergstraße 84, 10365 Berlin) und den nutzenden Berechtigten über die Vermittlung und Durchführung von Abschlepp- und Umsetzungsmaßnahmen auf privaten Grundstücken in Berlin.",
                    "These Terms govern all contracts between SOS Abschlepp (Herzbergstraße 84, 10365 Berlin) and authorized clients regarding towing and relocation services on private property in Berlin."
                )
            )
            legalSection(
                state.t("§ 2 Leistungsgegenstand", "§ 2 Scope of Services"),
                state.t(
                    "Nach Übermittlung von Standort, Kennzeichen, Beweisfotos und digitaler Signatur beauftragen wir ein lokales Abschleppfahrzeug zur Dokumentation und Beseitigung der Besitzstörung (§§ 858, 859, 862 BGB).",
                    "After submission of address, license plate, evidence photos, and digital signature, we dispatch a local tow truck to document and remove the unlawful trespass (§§ 858, 859, 862 BGB)."
                )
            )
            legalSection(
                state.t("§ 3 Kosten & Abtretung an Erfüllung statt", "§ 3 Fees & Claim Assignment (§ 398 BGB)"),
                state.t(
                    "Für berechtigte Melder entstehen 0 € Kosten (auch bei einer Leerfahrt, sofern keine vorsätzlich falschen Angaben gemacht wurden). Der Melder tritt seinen Schadensersatz- und Aufwendungsersatzanspruch gegen den Falschparker gemäß § 398 BGB i. V. m. § 364 Abs. 1 BGB an Erfüllung statt an SOS Abschlepp ab.",
                    "Authorized reporters pay €0 (even on an empty run, provided no intentionally false information was submitted). The reporter assigns their statutory reimbursement claim against the offender to SOS Abschlepp in lieu of performance (§ 398 BGB in conjunction with § 364(1) BGB)."
                )
            )
            legalSection(
                state.t("§ 4 Beschilderung, Berechtigung & Pflicht-Metadaten", "§ 4 Signage, Authorization & Mandatory Metadata"),
                state.t(
                    "Der Melder bestätigt, Eigentümer, Mieter, Pächter oder sonst Nutzungsberechtigter des Stellplatzes zu sein und dass der Privatparkplatz deutlich beschildert ist. Zum Schutz vor Missbrauch sind aktuelle Fotos mit verifizierten GPS-Koordinaten und Aufnahmezeitstempel verpflichtend.",
                    "The reporter confirms they are the owner, tenant, or authorized user of the parking space and that private signage is clearly visible. To prevent abuse, current photos with verified GPS coordinates and capture timestamps are mandatory."
                )
            )
            legalSection(
                state.t("§ 5 Schutzklausel & Haftung bei Falschmeldung", "§ 5 Anti-False-Report Clause & Liability"),
                state.t(
                    "Erweist sich eine Meldung als unberechtigt, wahrheitswidrig oder manipuliert (z. B. fehlende Berechtigung, erteilte Parkerlaubnis, falsche Angaben oder veraltete/manipulierte Fotos), haftet der Melder unbeschränkt für alle Abschlepp-, Leerfahrt-, Verwahr- und Rechtsverfolgungskosten und stellt SOS Abschlepp von Ansprüchen Dritter frei. Strafanzeige (§ 263 StGB) bleibt bei Vorsatz vorbehalten.",
                    "If a report proves unauthorized, untruthful, or manipulated (e.g., lack of rights, granted permission, false information, or outdated/altered photos), the reporter is fully liable for all towing, empty-run, storage, and legal costs and indemnifies SOS Abschlepp against all third-party claims."
                )
            )
            legalSection(
                state.t("§ 6 Kostentabelle für Falschparker (Teil B)", "§ 6 Fee Schedule for Offending Drivers (Part B)"),
                state.t(
                    "Abschleppvorgang PKW (tagsüber): 265,00 € • Nacht-/Wochenendzuschlag: +45,00 € • Leerfahrt: 115,00 € • Verwahrhof-Standzeit: 22,00 €/Tag. Zahlung bei Abholung per EC-/Girocard, Kreditkarte oder Bar. Widerspruch über das Fahrer-Portal möglich.",
                    "Standard Car Tow (day): €265 • Night/Weekend surcharge: +€45 • Empty run: €115 • Yard storage: €22/day. Payment via debit/credit card or cash."
                )
            )
            legalSection(
                state.t("§ 7 Streitbeilegung & Recht", "§ 7 Governing Law & Disputes"),
                state.t(
                    "Es gilt deutsches Recht. Information nach § 36 VSBG: Keine Teilnahme an Verbraucherschlichtungsverfahren.",
                    "German law applies. Notice under § 36 VSBG: We do not participate in consumer arbitration proceedings."
                )
            )
        }
    }

    private var widerrufContent: some View {
        VStack(alignment: .leading, spacing: 12) {
            legalSection(
                state.t("Widerrufsrecht (14 Tage)", "Right of Withdrawal (14 Days)"),
                state.t(
                    "Verbraucher können den Vertrag binnen 14 Tagen ohne Angabe von Gründen per E-Mail an jovantrebaljevac@gmail.com oder telefonisch unter +381 64 121 1193 widerrufen.",
                    "Consumers may withdraw from the contract within 14 days without giving reasons by emailing jovantrebaljevac@gmail.com or calling +381 64 121 1193."
                )
            )
            legalSection(
                state.t("Vorzeitiges Erlöschen bei Soforteinsatz (§ 356 Abs. 4 BGB)", "Early Expiry Upon Immediate Dispatch (§ 356(4) BGB)"),
                state.t(
                    "Mit Absenden einer Meldung verlangen Sie ausdrücklich, dass der Abschleppdienst sofort nach Vertragsschluss mit der Ausführung beginnt. Ihnen ist bekannt, dass Ihr Widerrufsrecht bei vollständiger Vertragserfüllung (Eintreffen/Ausführung vor Ort) vorzeitig erlischt.",
                    "By submitting a report, you expressly request that towing operations begin immediately upon contract conclusion and acknowledge that your right of withdrawal expires once the service has been fully performed."
                )
            )
            legalSection(
                state.t("Folgen des Widerrufs", "Effects of Withdrawal"),
                state.t(
                    "Da für berechtigte Meldungen im Regelfall 0 € berechnet werden, erfolgt bei rechtzeitigem Widerruf vor Ausrücken des Fahrzeugs keine Kostenbelastung.",
                    "Because legitimate reports carry a €0 fee, timely withdrawal prior to dispatch incurs no charges."
                )
            )
        }
    }

    private var datenschutzContent: some View {
        VStack(alignment: .leading, spacing: 12) {
            legalSection(
                state.t("Verantwortlicher (Art. 4 Nr. 7 DSGVO)", "Controller (Art. 4(7) GDPR)"),
                state.t(
                    "SOS Abschlepp (Projektbetrieb), Kontakt: jovantrebaljevac@gmail.com, Telefon: +381 64 121 1193.",
                    "SOS Abschlepp (Operations), Email: jovantrebaljevac@gmail.com, Phone: +381 64 121 1193."
                )
            )
            legalSection(
                state.t("Verarbeitete Daten & Zweck", "Processed Data & Purpose"),
                state.t(
                    "Verarbeitet werden Adresse, verifizierte GPS-Koordinaten, Aufnahmezeitstempel der Fotos, Fahrzeugkennzeichen, bis zu 4 Beweisfotos, SHA-256-Prüfsummen, die digitale Abtretungsunterschrift sowie Kontaktdaten zur Beweissicherung, Missbrauchsprävention und Abwicklung des Abschleppauftrags.",
                    "We process the address, verified GPS coordinates, photo capture timestamps, license plate, up to 4 evidence photos, SHA-256 checksums, digital assignment signature, and contact details for evidence preservation, anti-fraud prevention, and tow execution."
                )
            )
            legalSection(
                state.t("Rechtsgrundlage", "Legal Basis"),
                state.t(
                    "Art. 6 Abs. 1 lit. b DSGVO (Vertragserfüllung), Art. 6 Abs. 1 lit. f DSGVO (berechtigtes Interesse an der Rechtsdurchsetzung gegen Falschparker) und Art. 6 Abs. 1 lit. c DSGVO (gesetzliche Aufbewahrungspflichten).",
                    "Art. 6(1)(b) GDPR (contract performance), Art. 6(1)(f) GDPR (legitimate interest in legal enforcement against trespassers), and Art. 6(1)(c) GDPR (statutory retention obligations)."
                )
            )
            legalSection(
                state.t("Speicherung & Übermittlung", "Storage & Disclosure"),
                state.t(
                    "Meldungen werden per verschlüsselter Übertragung direkt an die zuständige Disposition (E-Mail/SMS) weitergeleitet; eine Weitergabe erfolgt nur an eingesetzte Abschleppfahrer, Behörden (Polizei Berlin bei Abfrage) oder Rechtsbeistände.",
                    "Reports are transmitted via encrypted channels directly to dispatch (email/SMS) and shared only with assigned tow drivers, Berlin Police upon inquiry, or legal counsel."
                )
            )
        }
    }

    private var impressumContent: some View {
        VStack(alignment: .leading, spacing: 12) {
            legalSection(
                state.t("Angaben gemäß § 5 DDG (Platzhalter vor Livegang)", "Information Pursuant to § 5 DDG (Placeholders)"),
                state.t(
                    "[VOLLSTÄNDIGER FIRMENNAME UG/GmbH]\n[LADUNGSFÄHIGE GESCHÄFTSADRESSE, kein Postfach!]\n[VERTRETUNGSBERECHTIGTER GESCHÄFTSFÜHRER]",
                    "[COMPANY LEGAL NAME UG/GmbH]\n[REGISTERED STREET ADDRESS, no P.O. Box!]\n[MANAGING DIRECTOR NAME]"
                )
            )
            legalSection(
                state.t("Kontakt", "Contact"),
                state.t(
                    "Telefon: +381 64 121 1193\nE-Mail: jovantrebaljevac@gmail.com",
                    "Phone: +381 64 121 1193\nEmail: jovantrebaljevac@gmail.com"
                )
            )
            legalSection(
                state.t("Handelsregister, Amtsgericht & USt-IdNr.", "Commercial Register & VAT ID"),
                state.t(
                    "Registergericht: [AMTSGERICHT]\nHandelsregister: [HRB-NUMMER]\nUSt-IdNr.: [DE-UMSATZSTEUER-ID]",
                    "Registry Court: [AMTSGERICHT]\nCommercial Register: [HRB NUMBER]\nVAT ID: [DE VAT ID]"
                )
            )
        }
    }

    private var kontaktContent: some View {
        VStack(alignment: .leading, spacing: 12) {
            legalSection(
                state.t("24/7 Einsatz- & Dispositionszentrale Berlin", "24/7 Berlin Dispatch & Hotline"),
                state.t(
                    "Telefon / Hotline: +381 64 121 1193\nE-Mail: jovantrebaljevac@gmail.com\nStandort / Verwahrhof: Herzbergstraße 84, 10365 Berlin\nErreichbarkeit: Mo–So 00:00–24:00 Uhr",
                    "Phone / Hotline: +381 64 121 1193\nEmail: jovantrebaljevac@gmail.com\nImpound Yard: Herzbergstraße 84, 10365 Berlin\nHours: Mon–Sun 00:00–24:00"
                )
            )
        }
    }

    private var barrierefreiheitContent: some View {
        VStack(alignment: .leading, spacing: 12) {
            legalSection(
                state.t("Erklärung zur Barrierefreiheit (BFSG / WCAG 2.1 AA)", "Accessibility Statement (BFSG / WCAG 2.1 AA)"),
                state.t(
                    "Wir sind bemüht, die SOS Abschlepp App und Website im Einklang mit dem Barrierefreiheitsstärkungsgesetz (BFSG) und den WCAG 2.1 AA Richtlinien barrierefrei zugänglich zu machen.",
                    "We strive to keep the SOS Abschlepp app and website accessible under the German Accessibility Strengthening Act (BFSG) and WCAG 2.1 AA standards."
                )
            )
            legalSection(
                state.t("Feedback & Kontakt", "Feedback & Contact"),
                state.t(
                    "Sollten Ihnen Barrieren auffallen oder benötigen Sie Unterstützung bei der Meldung, melden Sie sich gerne per E-Mail unter jovantrebaljevac@gmail.com oder telefonisch unter +381 64 121 1193.",
                    "If you encounter any barriers or need assistance reporting a vehicle, please email jovantrebaljevac@gmail.com or call +381 64 121 1193."
                )
            )
        }
    }

    private func legalSection(_ title: String, _ body: String) -> some View {
        VStack(alignment: .leading, spacing: 6) {
            Text(title)
                .font(.subheadline.weight(.bold))
                .foregroundStyle(.white)
            Text(body)
                .font(.caption)
                .foregroundStyle(.secondary)
                .fixedSize(horizontal: false, vertical: true)
        }
        .padding(12)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(Color.white.opacity(0.05))
        .clipShape(RoundedRectangle(cornerRadius: 12))
    }
}
