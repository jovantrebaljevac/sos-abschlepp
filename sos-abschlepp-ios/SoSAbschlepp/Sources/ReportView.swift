import SwiftUI
import UIKit
import CoreLocation

struct CapturedEvidence: Identifiable {
    let id = UUID()
    let kind: EvidencePhotoKind
    let image: UIImage
    let capturedAt: Date
    var gpsLat: Double?
    var gpsLng: Double?
    var gpsAccuracyM: Double?
    var source: String
}

enum PickerSlot {
    case closeup
    case wide
    case damage
}

struct ReportView: View {
    @Bindable var state: AppState

    @State private var locationService = LocationService()
    @State private var step: Int = 1

    @State private var closeupPhoto: CapturedEvidence?
    @State private var widePhoto: CapturedEvidence?
    @State private var damagePhotos: [CapturedEvidence] = []

    @State private var activeSlot: PickerSlot = .closeup
    @State private var pickerSource: UIImagePickerController.SourceType = .camera
    @State private var showImagePicker = false

    @State private var manualLat: String = "52.52000"
    @State private var manualLng: String = "13.40500"

    @State private var isForeignPlate: Bool = false
    @State private var licensePlate: String = ""
    @State private var vehicleDesc: String = ""
    @State private var selectedReason: String = "Einfahrt / Hof blockiert"

    @State private var confirmedSignage: Bool = false
    @State private var truthfulDeclarationAccepted: Bool = false
    @State private var sendCopyToReporter: Bool = true
    @State private var strokes: [SignatureStroke] = []

    @State private var submitting = false
    @State private var completedReceipt: CompletedCaseReceipt?
    @State private var generatedPdfUrl: URL?
    @State private var errorMsg: String?
    @State private var showSettings = false
    @State private var showLegal = false

    private let contractTextDE =
        "Abtretungserklärung (§ 398 BGB i. V. m. § 364 Abs. 1 BGB): Hiermit trete ich als berechtigter Besitzer/Eigentümer bzw. Bevollmächtigter meinen Schadensersatz- und Aufwendungsersatzanspruch (§§ 858, 859 BGB) gegen den Falschparker unwiderruflich an Erfüllung statt an SoS Abschlepp ab. Für den berechtigten Auftraggeber entstehen 0 € Kosten (auch bei Leerfahrt). Bei vorsätzlich falscher oder unberechtigter Meldung haftet der Auftraggeber gemäß § 5 AGB voll."

    private var presets: [String] {
        state.lang == .de
            ? ["Einfahrt / Hof blockiert", "Steht auf meinem Stellplatz", "Feuerwehrzufahrt blockiert", "Kundenparkplatz"]
            : ["Driveway / courtyard blocked", "Parked on my space", "Fire lane blocked", "Customer parking"]
    }

    private var hasVerifiedGps: Bool {
        locationService.lastLocation != nil
    }

    private var gpsDeniedOrFailed: Bool {
        locationService.authorizationStatus == .denied ||
            locationService.authorizationStatus == .restricted ||
            locationService.errorMessage != nil
    }

    private func resolvedFallbackCoords() -> (lat: Double, lng: Double, acc: Double?, isFallback: Bool)? {
        if let loc = locationService.lastLocation {
            return (loc.coordinate.latitude, loc.coordinate.longitude, loc.horizontalAccuracy, false)
        }
        if gpsDeniedOrFailed,
           let lat = Double(manualLat.replacingOccurrences(of: ",", with: ".")),
           let lng = Double(manualLng.replacingOccurrences(of: ",", with: ".")),
           lat >= -90, lat <= 90, lng >= -180, lng <= 180, !(lat == 0 && lng == 0) {
            return (lat, lng, nil, true)
        }
        return nil
    }

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 18) {
                    if let receipt = completedReceipt {
                        confirmationCard(receipt: receipt)
                    } else {
                        if !state.accountId.isEmpty {
                            HStack(spacing: 8) {
                                Image(systemName: "person.badge.shield.checkmark.fill")
                                    .foregroundStyle(.green)
                                Text("\(state.reporterName) (\(state.accountId))")
                                    .font(.caption2.weight(.semibold))
                                    .foregroundStyle(.white)
                                Spacer()
                                Text(state.reporterRole.label(state))
                                    .font(.caption2)
                                    .foregroundStyle(.amberAccent)
                            }
                            .padding(.horizontal, 12)
                            .padding(.vertical, 8)
                            .background(Color.white.opacity(0.05))
                            .clipShape(RoundedRectangle(cornerRadius: 10))
                        }

                        progressHeader

                        if step == 1 {
                            stepOneCard
                        } else if step == 2 {
                            stepTwoCard
                        } else {
                            stepThreeCard
                        }
                    }
                }
                .padding()
            }
            .background(Color(red: 0.024, green: 0.035, blue: 0.075).ignoresSafeArea())
            .navigationTitle(state.t("Falschparker melden", "Report Vehicle"))
            .navigationBarTitleDisplayMode(.inline)
            .onAppear {
                locationService.requestLocation()
            }
            .onChange(of: locationService.lastLocation) { _, newLoc in
                guard let loc = newLoc else { return }
                if var c = closeupPhoto, c.gpsLat == nil {
                    c.gpsLat = loc.coordinate.latitude
                    c.gpsLng = loc.coordinate.longitude
                    c.gpsAccuracyM = loc.horizontalAccuracy
                    closeupPhoto = c
                }
                if var w = widePhoto, w.gpsLat == nil {
                    w.gpsLat = loc.coordinate.latitude
                    w.gpsLng = loc.coordinate.longitude
                    w.gpsAccuracyM = loc.horizontalAccuracy
                    widePhoto = w
                }
                for idx in damagePhotos.indices where damagePhotos[idx].gpsLat == nil {
                    damagePhotos[idx].gpsLat = loc.coordinate.latitude
                    damagePhotos[idx].gpsLng = loc.coordinate.longitude
                    damagePhotos[idx].gpsAccuracyM = loc.horizontalAccuracy
                }
            }
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Button {
                        showSettings = true
                    } label: {
                        Image(systemName: "gearshape")
                            .foregroundStyle(.amberAccent)
                    }
                }
            }
            .sheet(isPresented: $showImagePicker) {
                CameraPicker(sourceType: pickerSource) { result in
                    addPickedPhoto(result, isCamera: pickerSource == .camera)
                }
            }
            .sheet(isPresented: $showSettings) {
                SettingsSheet(state: state)
            }
            .sheet(isPresented: $showLegal) {
                LegalSheet(state: state)
            }
        }
    }

    private func openPicker(slot: PickerSlot, source: UIImagePickerController.SourceType) {
        activeSlot = slot
        pickerSource = source
        showImagePicker = true
    }

    private func addPickedPhoto(_ result: PickedMediaResult, isCamera: Bool) {
        let fallback = resolvedFallbackCoords()
        let lat = result.exifLat ?? fallback?.lat
        let lng = result.exifLng ?? fallback?.lng
        let acc = result.exifLat != nil ? nil : fallback?.acc
        let ts = isCamera ? Date() : (result.exifTimestamp ?? Date())
        let src: String
        if result.exifLat != nil {
            src = isCamera ? "ios-camera-exif" : "ios-library-exif"
        } else if let fb = fallback {
            src = fb.isFallback ? "manual-fallback+time" : "ios-corelocation+time"
        } else {
            src = "pending-gps"
        }

        let kind: EvidencePhotoKind
        switch activeSlot {
        case .closeup: kind = .plate_closeup
        case .wide: kind = .wide_context
        case .damage: kind = .damage_optional
        }

        let item = CapturedEvidence(
            kind: kind,
            image: result.image,
            capturedAt: ts,
            gpsLat: lat,
            gpsLng: lng,
            gpsAccuracyM: acc,
            source: src
        )

        switch activeSlot {
        case .closeup:
            closeupPhoto = item
        case .wide:
            widePhoto = item
        case .damage:
            if damagePhotos.count < 2 {
                damagePhotos.append(item)
            }
        }

        if locationService.lastLocation == nil {
            locationService.requestLocation()
        }
    }

    private func confirmationCard(receipt: CompletedCaseReceipt) -> some View {
        VStack(spacing: 16) {
            Image(systemName: "checkmark.circle.fill")
                .font(.system(size: 56))
                .foregroundStyle(.green)

            Text(receipt.caseNumber)
                .font(.caption.weight(.bold).monospaced())
                .foregroundStyle(.amberAccent)

            Text(state.t("Meldung erfolgreich gesendet!", "Report Successfully Sent!"))
                .font(.title2.weight(.bold))
                .foregroundStyle(.white)
                .multilineTextAlignment(.center)

            Text(
                state.t(
                    "Unser Berliner Abschlepp-Team wurde sofort informiert. Signatur-Audit-Log wurde erstellt.",
                    "Our Berlin towing team was notified immediately and your signature audit log was recorded."
                )
            )
            .font(.subheadline)
            .foregroundStyle(.secondary)
            .multilineTextAlignment(.center)

            if let audit = receipt.auditLog {
                VStack(alignment: .leading, spacing: 4) {
                    Text("SignatureAuditLog (\(audit.contractVersion))")
                        .font(.caption2.weight(.bold).monospaced())
                        .foregroundStyle(.amberAccent)
                    Text("Timestamp: \(audit.signedAt)")
                        .font(.caption2.monospaced())
                        .foregroundStyle(.secondary)
                    Text("IP: \(audit.ipAddress)")
                        .font(.caption2.monospaced())
                        .foregroundStyle(.secondary)
                }
                .padding(12)
                .frame(maxWidth: .infinity, alignment: .leading)
                .background(Color.white.opacity(0.05))
                .clipShape(RoundedRectangle(cornerRadius: 12))
            }

            if let pdfUrl = generatedPdfUrl {
                ShareLink(item: pdfUrl) {
                    Label(
                        state.t("Bestätigungs-PDF sichern / teilen", "Save / Share Confirmation PDF"),
                        systemImage: "arrow.down.doc.fill"
                    )
                    .font(.headline.weight(.bold))
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 15)
                    .background(Color.green)
                    .foregroundStyle(.black)
                    .clipShape(RoundedRectangle(cornerRadius: 14))
                }
            }

            if let telUrl = URL(string: "tel:+381641211193") {
                Link(destination: telUrl) {
                    Label(
                        state.t("24/7 Notruf: +381 64 121 1193", "24/7 Hotline: +381 64 121 1193"),
                        systemImage: "phone.fill"
                    )
                    .font(.subheadline.weight(.bold))
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 14)
                    .background(Color.white.opacity(0.08))
                    .foregroundStyle(.white)
                    .clipShape(RoundedRectangle(cornerRadius: 14))
                }
            }

            Button {
                self.completedReceipt = nil
                self.generatedPdfUrl = nil
            } label: {
                Text(state.t("Weiteres Fahrzeug melden", "Report Another Vehicle"))
                    .font(.headline.weight(.bold))
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 15)
                    .background(Color.amberAccent)
                    .foregroundStyle(.black)
                    .clipShape(RoundedRectangle(cornerRadius: 14))
            }
        }
        .padding(22)
        .background(Color.white.opacity(0.05))
        .clipShape(RoundedRectangle(cornerRadius: 22))
    }

    private var progressHeader: some View {
        VStack(spacing: 8) {
            HStack {
                Text("1. \(state.t("2 Fotos & GPS", "2 Photos & GPS"))")
                    .foregroundStyle(step >= 1 ? .amberAccent : .gray)
                Spacer()
                Text("2. \(state.t("Daten & Recht", "Details & Rights"))")
                    .foregroundStyle(step >= 2 ? .amberAccent : .gray)
                Spacer()
                Text("3. \(state.t("Abtretung", "Sign"))")
                    .foregroundStyle(step >= 3 ? .amberAccent : .gray)
            }
            .font(.caption.weight(.bold))

            HStack(spacing: 8) {
                Capsule().fill(Color.amberAccent).frame(height: 6)
                Capsule().fill(step >= 2 ? Color.amberAccent : Color.white.opacity(0.12)).frame(height: 6)
                Capsule().fill(step >= 3 ? Color.amberAccent : Color.white.opacity(0.12)).frame(height: 6)
            }
        }
    }

    private var gpsBanner: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack(spacing: 12) {
                Image(systemName: hasVerifiedGps ? "location.fill" : "location.slash.fill")
                    .foregroundStyle(hasVerifiedGps ? .green : .amberAccent)

                VStack(alignment: .leading, spacing: 2) {
                    Text(
                        hasVerifiedGps
                            ? state.t("GPS-Metadaten aktiv", "GPS Metadata Active")
                            : state.t("GPS (oder manuelle Koordinaten)", "GPS (or Manual Fallback)")
                    )
                    .font(.caption.weight(.bold))
                    .foregroundStyle(.white)

                    if let loc = locationService.lastLocation {
                        Text(
                            String(
                                format: "%.5f, %.5f (±%.0f m)",
                                loc.coordinate.latitude,
                                loc.coordinate.longitude,
                                loc.horizontalAccuracy
                            )
                        )
                        .font(.caption2.monospaced())
                        .foregroundStyle(.green)
                    } else {
                        Text(
                            state.t(
                                "Jedes Foto speichert GPS & Zeitstempel.",
                                "Every photo stores GPS & timestamp."
                            )
                        )
                        .font(.caption2)
                        .foregroundStyle(.secondary)
                    }
                }

                Spacer()

                Button {
                    locationService.requestLocation()
                } label: {
                    Text(locationService.isUpdating ? "..." : "GPS")
                        .font(.caption2.weight(.bold))
                        .padding(.horizontal, 10)
                        .padding(.vertical, 6)
                        .background(Color.white.opacity(0.1))
                        .foregroundStyle(.white)
                        .clipShape(Capsule())
                }
            }

            if !hasVerifiedGps && gpsDeniedOrFailed {
                HStack(spacing: 8) {
                    TextField("Lat (52.5200)", text: $manualLat)
                        .keyboardType(.decimalPad)
                        .font(.caption.monospaced())
                        .padding(8)
                        .background(Color.white.opacity(0.08))
                        .foregroundStyle(.white)
                        .clipShape(RoundedRectangle(cornerRadius: 8))
                    TextField("Lng (13.4050)", text: $manualLng)
                        .keyboardType(.decimalPad)
                        .font(.caption.monospaced())
                        .padding(8)
                        .background(Color.white.opacity(0.08))
                        .foregroundStyle(.white)
                        .clipShape(RoundedRectangle(cornerRadius: 8))
                }
            }
        }
        .padding(12)
        .background(hasVerifiedGps ? Color.green.opacity(0.12) : Color.amberAccent.opacity(0.12))
        .overlay(
            RoundedRectangle(cornerRadius: 12)
                .stroke(hasVerifiedGps ? Color.green.opacity(0.35) : Color.amberAccent.opacity(0.4), lineWidth: 1)
        )
        .clipShape(RoundedRectangle(cornerRadius: 12))
    }

    private func photoSlotView(
        title: String,
        photo: CapturedEvidence?,
        slot: PickerSlot,
        onClear: @escaping () -> Void
    ) -> some View {
        VStack(alignment: .leading, spacing: 8) {
            Text(title)
                .font(.caption.weight(.bold))
                .foregroundStyle(.white)

            if let photo {
                HStack(spacing: 10) {
                    Image(uiImage: photo.image)
                        .resizable()
                        .scaledToFill()
                        .frame(width: 68, height: 52)
                        .clipShape(RoundedRectangle(cornerRadius: 8))

                    VStack(alignment: .leading, spacing: 2) {
                        if let lat = photo.gpsLat, let lng = photo.gpsLng {
                            Text(String(format: "GPS ✓ %.5f, %.5f", lat, lng))
                                .font(.caption2.weight(.bold).monospaced())
                                .foregroundStyle(.green)
                        } else {
                            Text(state.t("Fallback-GPS bereit", "Fallback GPS ready"))
                                .font(.caption2.weight(.bold))
                                .foregroundStyle(.amberAccent)
                        }
                        Text(photo.capturedAt.formatted(date: .abbreviated, time: .standard))
                            .font(.caption2.monospaced())
                            .foregroundStyle(.secondary)
                    }

                    Spacer()

                    Button(action: onClear) {
                        Image(systemName: "trash")
                            .foregroundStyle(.red)
                            .padding(6)
                    }
                }
                .padding(8)
                .background(Color.white.opacity(0.05))
                .clipShape(RoundedRectangle(cornerRadius: 10))
            } else {
                HStack(spacing: 8) {
                    Button {
                        openPicker(slot: slot, source: .camera)
                    } label: {
                        Label(state.t("Kamera", "Camera"), systemImage: "camera.fill")
                            .font(.caption.weight(.bold))
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 12)
                            .background(Color.amberAccent.opacity(0.16))
                            .foregroundStyle(.amberAccent)
                            .clipShape(RoundedRectangle(cornerRadius: 10))
                    }

                    Button {
                        openPicker(slot: slot, source: .photoLibrary)
                    } label: {
                        Label(state.t("Galerie", "Photos"), systemImage: "photo")
                            .font(.caption.weight(.semibold))
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 12)
                            .background(Color.white.opacity(0.07))
                            .foregroundStyle(.white)
                            .clipShape(RoundedRectangle(cornerRadius: 10))
                    }
                }
            }
        }
    }

    private var stepOneCard: some View {
        VStack(alignment: .leading, spacing: 16) {
            Text(state.t("1. Pflichtfotos & GPS", "1. Mandatory Photos & GPS"))
                .font(.title3.weight(.bold))
                .foregroundStyle(.white)

            gpsBanner

            photoSlotView(
                title: state.t("Pflichtfoto 1: Nahaufnahme Kennzeichen *", "Photo 1: Close-up License Plate *"),
                photo: closeupPhoto,
                slot: .closeup,
                onClear: { closeupPhoto = nil }
            )

            photoSlotView(
                title: state.t("Pflichtfoto 2: Weitwinkel (Linien / Schild) *", "Photo 2: Wide Context (Lines / Sign) *"),
                photo: widePhoto,
                slot: .wide,
                onClear: { widePhoto = nil }
            )

            VStack(alignment: .leading, spacing: 8) {
                Text(state.t("Optional: Zusatzfoto / Vorschäden (max. 2)", "Optional: Extra / Damage Photos (max 2)"))
                    .font(.caption.weight(.semibold))
                    .foregroundStyle(.secondary)

                if damagePhotos.count < 2 {
                    HStack(spacing: 8) {
                        Button {
                            openPicker(slot: .damage, source: .camera)
                        } label: {
                            Label(state.t("Kamera", "Camera"), systemImage: "plus.circle")
                                .font(.caption.weight(.semibold))
                                .frame(maxWidth: .infinity)
                                .padding(.vertical, 10)
                                .background(Color.white.opacity(0.05))
                                .foregroundStyle(.white)
                                .clipShape(RoundedRectangle(cornerRadius: 10))
                        }

                        Button {
                            openPicker(slot: .damage, source: .photoLibrary)
                        } label: {
                            Label(state.t("Galerie", "Photos"), systemImage: "photo")
                                .font(.caption.weight(.semibold))
                                .frame(maxWidth: .infinity)
                                .padding(.vertical, 10)
                                .background(Color.white.opacity(0.05))
                                .foregroundStyle(.white)
                                .clipShape(RoundedRectangle(cornerRadius: 10))
                        }
                    }
                }

                ForEach(Array(damagePhotos.enumerated()), id: \.element.id) { idx, item in
                    HStack(spacing: 10) {
                        Image(uiImage: item.image)
                            .resizable()
                            .scaledToFill()
                            .frame(width: 60, height: 46)
                            .clipShape(RoundedRectangle(cornerRadius: 8))

                        VStack(alignment: .leading, spacing: 2) {
                            if let lat = item.gpsLat, let lng = item.gpsLng {
                                Text(String(format: "GPS ✓ %.5f, %.5f", lat, lng))
                                    .font(.caption2.weight(.bold).monospaced())
                                    .foregroundStyle(.green)
                            } else {
                                Text(state.t("Fallback-GPS bereit", "Fallback GPS ready"))
                                    .font(.caption2.weight(.bold))
                                    .foregroundStyle(.amberAccent)
                            }
                            Text(item.capturedAt.formatted(date: .abbreviated, time: .standard))
                                .font(.caption2.monospaced())
                                .foregroundStyle(.secondary)
                        }

                        Spacer()

                        Button {
                            damagePhotos.remove(at: idx)
                        } label: {
                            Image(systemName: "trash")
                                .foregroundStyle(.red)
                                .padding(6)
                        }
                    }
                    .padding(8)
                    .background(Color.white.opacity(0.05))
                    .clipShape(RoundedRectangle(cornerRadius: 10))
                }
            }

            if let errorMsg {
                Text(errorMsg)
                    .font(.footnote)
                    .foregroundStyle(.red)
            }

            Button {
                errorMsg = nil
                guard closeupPhoto != nil && widePhoto != nil else {
                    errorMsg = state.t(
                        "Bitte beide Pflichtfotos (Nahaufnahme + Weitwinkel) aufnehmen.",
                        "Please capture both mandatory photos (close-up + wide shot)."
                    )
                    return
                }
                guard resolvedFallbackCoords() != nil else {
                    locationService.requestLocation()
                    errorMsg = state.t(
                        "GPS-Standort erforderlich (oder manuelle Koordinaten eingeben).",
                        "GPS location required (or enter manual fallback coordinates)."
                    )
                    return
                }
                step = 2
            } label: {
                HStack {
                    Text(state.t("Weiter", "Continue"))
                    Image(systemName: "arrow.right")
                }
                .font(.headline.weight(.bold))
                .frame(maxWidth: .infinity)
                .padding(.vertical, 15)
                .background(Color.amberAccent)
                .foregroundStyle(.black)
                .clipShape(RoundedRectangle(cornerRadius: 14))
            }
        }
        .padding()
        .background(Color.white.opacity(0.04))
        .clipShape(RoundedRectangle(cornerRadius: 20))
    }

    private var stepTwoCard: some View {
        VStack(alignment: .leading, spacing: 14) {
            Text(state.t("2. Fahrzeug, Adresse & Besitzrecht", "2. Vehicle, Address & Rights"))
                .font(.title3.weight(.bold))
                .foregroundStyle(.white)

            VStack(alignment: .leading, spacing: 6) {
                HStack(spacing: 0) {
                    if isForeignPlate {
                        Text("INT")
                            .font(.caption2.weight(.heavy))
                            .foregroundStyle(.amberAccent)
                            .frame(width: 38, height: 50)
                            .background(Color(red: 0.12, green: 0.16, blue: 0.24))
                    } else {
                        Text("D")
                            .font(.caption.weight(.heavy))
                            .foregroundStyle(.white)
                            .frame(width: 38, height: 50)
                            .background(Color(red: 0.0, green: 0.20, blue: 0.60))
                    }
                    TextField(
                        isForeignPlate ? "W-12345X" : "B-XY-1234",
                        text: Binding(
                            get: { licensePlate },
                            set: { newVal in
                                if isForeignPlate {
                                    licensePlate = newVal.uppercased()
                                } else {
                                    licensePlate = newVal
                                        .uppercased()
                                        .replacingOccurrences(of: " ", with: "-")
                                        .replacingOccurrences(of: "--", with: "-")
                                }
                            }
                        )
                    )
                    .textInputAutocapitalization(.characters)
                    .autocorrectionDisabled()
                    .font(.system(size: 20, weight: .heavy, design: .monospaced))
                    .foregroundStyle(.black)
                    .padding(.horizontal, 12)
                    .frame(height: 50)
                    .background(Color.white)
                }
                .clipShape(RoundedRectangle(cornerRadius: 12))

                Button {
                    isForeignPlate.toggle()
                    licensePlate = ""
                } label: {
                    HStack(spacing: 4) {
                        Text(
                            isForeignPlate
                                ? state.t("Deutsches Kennzeichen (D)", "German plate (D)")
                                : state.t("Ausländisches Kennzeichen?", "Foreign license plate?")
                        )
                        Image(systemName: "arrow.trianglehead.2.clockwise")
                    }
                    .font(.caption2.weight(.semibold))
                    .foregroundStyle(.amberAccent)
                }
            }

            TextField(
                state.t("Marke / Farbe (optional, z. B. VW Golf Silber)", "Car / color (optional, e.g. Silver VW Golf)"),
                text: $vehicleDesc
            )
            .padding(12)
            .background(Color.white.opacity(0.06))
            .foregroundStyle(.white)
            .clipShape(RoundedRectangle(cornerRadius: 12))

            TextField(
                state.t("Straße & Hausnummer, PLZ *", "Street & house number, ZIP *"),
                text: $state.streetAddress
            )
            .padding(12)
            .background(Color.white.opacity(0.06))
            .foregroundStyle(.white)
            .clipShape(RoundedRectangle(cornerRadius: 12))

            TextField(
                state.t("Stellplatz / Ort (z. B. Garage Nr. 4) *", "Spot description (e.g. Garage #4) *"),
                text: $state.spotDescription
            )
            .padding(12)
            .background(Color.white.opacity(0.06))
            .foregroundStyle(.white)
            .clipShape(RoundedRectangle(cornerRadius: 12))

            Picker(state.t("Bezirk", "District"), selection: $state.bezirk) {
                ForEach(BerlinBezirke.all, id: \.self) { b in
                    Text("Berlin — \(b)").tag(b)
                }
            }
            .pickerStyle(.menu)
            .tint(.white)
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(8)
            .background(Color.white.opacity(0.06))
            .clipShape(RoundedRectangle(cornerRadius: 12))

            LazyVGrid(columns: [GridItem(.adaptive(minimum: 140), spacing: 8)], spacing: 8) {
                ForEach(presets, id: \.self) { reason in
                    Button {
                        selectedReason = reason
                    } label: {
                        Text(reason)
                            .font(.caption.weight(.semibold))
                            .lineLimit(1)
                            .padding(.horizontal, 10)
                            .padding(.vertical, 8)
                            .frame(maxWidth: .infinity)
                            .background(selectedReason == reason ? Color.amberAccent.opacity(0.22) : Color.white.opacity(0.06))
                            .foregroundStyle(selectedReason == reason ? Color.amberAccent : Color.white)
                            .clipShape(RoundedRectangle(cornerRadius: 10))
                    }
                }
            }

            VStack(alignment: .leading, spacing: 6) {
                Text(state.t("Ihr Status / Besitzrecht *", "Your Status / Authorization *"))
                    .font(.caption.weight(.semibold))
                    .foregroundStyle(.secondary)
                Picker("Role", selection: $state.reporterRole) {
                    ForEach(ReporterRole.allCases, id: \.self) { role in
                        Text(role.label(state)).tag(role)
                    }
                }
                .pickerStyle(.segmented)
            }

            TextField(state.t("Ihr Name *", "Your Name *"), text: $state.reporterName)
                .padding(12)
                .background(Color.white.opacity(0.06))
                .foregroundStyle(.white)
                .clipShape(RoundedRectangle(cornerRadius: 12))

            TextField(state.t("Ihre E-Mail *", "Your Email *"), text: $state.reporterEmail)
                .keyboardType(.emailAddress)
                .textInputAutocapitalization(.never)
                .autocorrectionDisabled()
                .padding(12)
                .background(Color.white.opacity(0.06))
                .foregroundStyle(.white)
                .clipShape(RoundedRectangle(cornerRadius: 12))

            TextField(state.t("Handynummer *", "Mobile Number *"), text: $state.reporterPhone)
                .keyboardType(.phonePad)
                .padding(12)
                .background(Color.white.opacity(0.06))
                .foregroundStyle(.white)
                .clipShape(RoundedRectangle(cornerRadius: 12))

            if let errorMsg {
                Text(errorMsg)
                    .font(.footnote)
                    .foregroundStyle(.red)
            }

            HStack(spacing: 12) {
                Button {
                    errorMsg = nil
                    step = 1
                } label: {
                    Image(systemName: "arrow.left")
                        .font(.headline)
                        .padding(.horizontal, 18)
                        .padding(.vertical, 15)
                        .background(Color.white.opacity(0.08))
                        .foregroundStyle(.white)
                        .clipShape(RoundedRectangle(cornerRadius: 14))
                }

                Button {
                    errorMsg = nil
                    if licensePlate.trimmingCharacters(in: .whitespaces).isEmpty {
                        errorMsg = state.t("Bitte Kennzeichen eingeben.", "Please enter the license plate.")
                        return
                    }
                    if state.streetAddress.trimmingCharacters(in: .whitespaces).isEmpty ||
                        state.spotDescription.trimmingCharacters(in: .whitespaces).isEmpty {
                        errorMsg = state.t(
                            "Bitte Adresse und Stellplatz-Beschreibung eingeben.",
                            "Please enter street address and spot description."
                        )
                        return
                    }
                    if state.reporterName.trimmingCharacters(in: .whitespaces).isEmpty ||
                        state.reporterEmail.trimmingCharacters(in: .whitespaces).isEmpty ||
                        state.reporterPhone.trimmingCharacters(in: .whitespaces).isEmpty {
                        errorMsg = state.t(
                            "Bitte Name, E-Mail und Telefon eingeben.",
                            "Please enter name, email and phone number."
                        )
                        return
                    }
                    step = 3
                } label: {
                    HStack {
                        Text(state.t("Weiter zur Abtretung", "Continue to Assignment"))
                        Image(systemName: "arrow.right")
                    }
                    .font(.headline.weight(.bold))
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 15)
                    .background(Color.amberAccent)
                    .foregroundStyle(.black)
                    .clipShape(RoundedRectangle(cornerRadius: 14))
                }
            }
        }
        .padding()
        .background(Color.white.opacity(0.04))
        .clipShape(RoundedRectangle(cornerRadius: 20))
    }

    private var stepThreeCard: some View {
        VStack(alignment: .leading, spacing: 14) {
            Text(state.t("3. Abtretung & E-Signatur", "3. Assignment & E-Signature"))
                .font(.title3.weight(.bold))
                .foregroundStyle(.white)

            // Summary
            VStack(alignment: .leading, spacing: 4) {
                Text("\(licensePlate.uppercased()) • \(state.streetAddress)")
                    .font(.caption.weight(.bold))
                    .foregroundStyle(.white)
                Text("\(state.spotDescription) • \(state.reporterName) (\(state.reporterRole.label(state)))")
                    .font(.caption2)
                    .foregroundStyle(.secondary)
                Text("\(2 + damagePhotos.count) \(state.t("Fotos inkl. GPS & Zeitstempel", "photos with GPS & timestamp"))")
                    .font(.caption2.weight(.semibold))
                    .foregroundStyle(.green)
            }
            .padding(12)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(Color.white.opacity(0.05))
            .clipShape(RoundedRectangle(cornerRadius: 12))

            Text(contractTextDE)
                .font(.caption2)
                .foregroundStyle(.secondary)
                .padding(10)
                .background(Color.black.opacity(0.25))
                .clipShape(RoundedRectangle(cornerRadius: 10))

            Toggle(isOn: $confirmedSignage) {
                Text(
                    state.t(
                        "Privatparkplatz ist beschildert. Ich akzeptiere AGB, Widerrufsrecht (§ 356 Abs. 4 BGB) & Datenschutz und trete den Anspruch (§ 398 BGB) ab.",
                        "Private parking is signed. I accept Terms (AGB), Withdrawal & Privacy Policy and assign the claim (§ 398 BGB)."
                    )
                )
                .font(.caption)
                .foregroundStyle(.white)
            }
            .tint(.amberAccent)

            Toggle(isOn: $truthfulDeclarationAccepted) {
                VStack(alignment: .leading, spacing: 2) {
                    Text(state.t("Schutz vor Falschmeldungen (§ 5 AGB)", "Anti-False-Report Liability (§ 5 AGB)"))
                        .font(.caption.weight(.bold))
                        .foregroundStyle(.red)
                    Text(
                        state.t(
                            "Ich bestätige, berechtigt zu sein, dass keine Parkerlaubnis vorliegt, und hafte bei Falschmeldung für alle Abschlepp- & Rechtskosten.",
                            "I confirm authorization, no valid permit, and assume full liability for all towing & legal costs if false."
                        )
                    )
                    .font(.caption2)
                    .foregroundStyle(.white.opacity(0.9))
                }
            }
            .tint(.red)
            .padding(10)
            .background(Color.red.opacity(0.12))
            .overlay(
                RoundedRectangle(cornerRadius: 12)
                    .stroke(Color.red.opacity(0.35), lineWidth: 1)
            )
            .clipShape(RoundedRectangle(cornerRadius: 12))

            Toggle(isOn: $sendCopyToReporter) {
                Text(
                    state.t(
                        "Kopie der Bestätigung an meine E-Mail senden",
                        "Send confirmation copy to my email"
                    )
                )
                .font(.caption)
                .foregroundStyle(.white)
            }
            .tint(.amberAccent)

            Button {
                showLegal = true
            } label: {
                HStack(spacing: 6) {
                    Image(systemName: "doc.text.magnifyingglass")
                    Text(
                        state.t(
                            "AGB, Widerrufsrecht & Datenschutz lesen",
                            "Read Terms (AGB), Withdrawal & Privacy Policy"
                        )
                    )
                }
                .font(.caption.weight(.semibold))
                .foregroundStyle(.amberAccent)
            }

            SignatureCanvasView(
                strokes: $strokes,
                clearLabel: state.t("Neu unterschreiben", "Clear signature"),
                placeholderText: state.t("Hier mit dem Finger unterschreiben", "Sign here with your finger")
            )

            if let errorMsg {
                Text(errorMsg)
                    .font(.footnote)
                    .foregroundStyle(.red)
            }

            HStack(spacing: 12) {
                Button {
                    errorMsg = nil
                    step = 2
                } label: {
                    Image(systemName: "arrow.left")
                        .font(.headline)
                        .padding(.horizontal, 18)
                        .padding(.vertical, 15)
                        .background(Color.white.opacity(0.08))
                        .foregroundStyle(.white)
                        .clipShape(RoundedRectangle(cornerRadius: 14))
                }

                Button {
                    Task { await submitOrder() }
                } label: {
                    HStack {
                        if submitting {
                            ProgressView().tint(.black)
                        } else {
                            Image(systemName: "checkmark.circle.fill")
                        }
                        Text(
                            submitting
                                ? state.t("Wird gesendet...", "Sending...")
                                : state.t("Jetzt verbindlich melden (0 €)", "Submit Dispatch Order (€0)")
                        )
                    }
                    .font(.headline.weight(.bold))
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 15)
                    .background(Color.green)
                    .foregroundStyle(.black)
                    .clipShape(RoundedRectangle(cornerRadius: 14))
                }
                .disabled(submitting)
            }
        }
        .padding()
        .background(Color.white.opacity(0.04))
        .clipShape(RoundedRectangle(cornerRadius: 20))
    }

    private func submitOrder() async {
        errorMsg = nil
        guard let closeup = closeupPhoto, let wide = widePhoto else {
            step = 1
            return
        }
        guard confirmedSignage else {
            errorMsg = state.t("Bitte Beschilderung & AGB bestätigen.", "Please confirm signage & Terms.")
            return
        }
        guard truthfulDeclarationAccepted else {
            errorMsg = state.t(
                "Bitte die Schutzklausel gegen Falschmeldungen bestätigen.",
                "Please accept the anti-false-report liability clause."
            )
            return
        }
        guard let sigDataUrl = SignatureCanvasView.renderPngDataUrl(strokes: strokes) else {
            errorMsg = state.t(
                "Bitte im weißen Feld unterschreiben (Signatur darf nicht leer sein).",
                "Please sign inside the white box."
            )
            return
        }

        guard let fallback = resolvedFallbackCoords() else {
            errorMsg = state.t("GPS-Standort fehlt.", "GPS location missing.")
            return
        }

        let allItems = [closeup, wide] + damagePhotos
        let isoFmt = ISO8601DateFormatter()
        isoFmt.formatOptions = [.withInternetDateTime, .withFractionalSeconds]

        var encodedPhotos: [String] = []
        var metaPayload: [PhotoMetadataPayload] = []
        var pdfPhotos: [(kindLabel: String, image: UIImage, lat: Double, lng: Double, timestamp: Date)] = []

        for item in allItems {
            let lat = item.gpsLat ?? fallback.lat
            let lng = item.gpsLng ?? fallback.lng
            guard let dataUrl = item.image.toStampedJpegDataUrl(
                latitude: lat,
                longitude: lng,
                timestamp: item.capturedAt
            ) else { continue }

            encodedPhotos.append(dataUrl)
            metaPayload.append(
                PhotoMetadataPayload(
                    kind: item.kind,
                    capturedAt: isoFmt.string(from: item.capturedAt),
                    gpsLat: lat,
                    gpsLng: lng,
                    gpsAccuracyM: item.gpsAccuracyM ?? fallback.acc,
                    source: item.source
                )
            )
            let label = item.kind == .plate_closeup
                ? "Nahaufnahme Kennzeichen"
                : (item.kind == .wide_context ? "Weitwinkel" : "Zusatzfoto")
            pdfPhotos.append((label, item.image, lat, lng, item.capturedAt))
        }

        guard encodedPhotos.count >= 2 else {
            errorMsg = state.t("Fehler bei der Fotoverarbeitung.", "Photo processing failed.")
            return
        }

        submitting = true
        defer { submitting = false }

        let nowIso = isoFmt.string(from: Date())
        let req = CreateCaseRequest(
            streetAddress: state.streetAddress,
            spotDescription: state.spotDescription,
            bezirk: state.bezirk,
            reporterRole: state.reporterRole,
            reporterName: state.reporterName,
            reporterEmail: state.reporterEmail,
            reporterPhone: state.reporterPhone,
            sendCopyToReporter: sendCopyToReporter,
            licensePlate: licensePlate.uppercased(),
            vehicleDescription: vehicleDesc.trimmingCharacters(in: .whitespaces).isEmpty ? "PKW" : vehicleDesc,
            violationNotes: selectedReason,
            assignmentSignatureDataUrl: sigDataUrl,
            signedAt: nowIso,
            contractVersion: "Abtretung-398-BGB-2026-v2",
            photos: encodedPhotos,
            photoMetadata: metaPayload,
            gpsLat: fallback.lat,
            gpsLng: fallback.lng,
            gpsAccuracyM: fallback.acc,
            truthfulDeclarationAccepted: true,
            falseReportClauseVersion: "2026-v2"
        )

        do {
            let client = APIClient(baseUrl: state.serverBaseUrl)
            let created = try await client.submitCase(req)
            let receipt = CompletedCaseReceipt(
                caseNumber: created.caseNumber,
                licensePlate: licensePlate.uppercased(),
                vehicleDescription: vehicleDesc.trimmingCharacters(in: .whitespaces).isEmpty ? "PKW" : vehicleDesc,
                streetAddress: state.streetAddress,
                spotDescription: state.spotDescription,
                bezirk: state.bezirk,
                reporterRoleLabel: state.reporterRole.label(state),
                reporterName: state.reporterName,
                reporterEmail: state.reporterEmail,
                reporterPhone: state.reporterPhone,
                contractText: contractTextDE,
                auditLog: created.auditLog,
                signatureDataUrl: sigDataUrl,
                photos: pdfPhotos,
                createdAt: Date()
            )
            generatedPdfUrl = CasePdfGenerator.createConfirmationPdf(for: receipt)
            completedReceipt = receipt

            closeupPhoto = nil
            widePhoto = nil
            damagePhotos.removeAll()
            licensePlate = ""
            vehicleDesc = ""
            strokes.removeAll()
            confirmedSignage = false
            truthfulDeclarationAccepted = false
            step = 1
        } catch {
            errorMsg = error.localizedDescription
        }
    }
}
