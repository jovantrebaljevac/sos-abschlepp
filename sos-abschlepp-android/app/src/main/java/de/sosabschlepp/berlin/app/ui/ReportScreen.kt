package de.sosabschlepp.berlin.app.ui

import android.Manifest
import android.content.Intent
import android.graphics.Bitmap
import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowDropDown
import androidx.compose.material.icons.filled.CameraAlt
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.LocationOn
import androidx.compose.material.icons.filled.PhotoLibrary
import androidx.compose.material.icons.filled.PictureAsPdf
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Checkbox
import androidx.compose.material3.CheckboxDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.FileProvider
import de.sosabschlepp.berlin.app.model.AppLang
import de.sosabschlepp.berlin.app.model.BerlinBezirke
import de.sosabschlepp.berlin.app.model.CapturedEvidence
import de.sosabschlepp.berlin.app.model.CompletedCaseReceipt
import de.sosabschlepp.berlin.app.model.CreateCaseRequest
import de.sosabschlepp.berlin.app.model.EvidencePhotoKind
import de.sosabschlepp.berlin.app.model.PdfPhotoItem
import de.sosabschlepp.berlin.app.model.PhotoMetadataPayload
import de.sosabschlepp.berlin.app.model.ReporterRole
import de.sosabschlepp.berlin.app.network.APIClient
import de.sosabschlepp.berlin.app.state.AppState
import de.sosabschlepp.berlin.app.ui.theme.AmberAccent
import de.sosabschlepp.berlin.app.ui.theme.CrimsonRed
import de.sosabschlepp.berlin.app.ui.theme.EmeraldGreen
import de.sosabschlepp.berlin.app.ui.theme.EuBlue
import de.sosabschlepp.berlin.app.ui.theme.NavyBg
import de.sosabschlepp.berlin.app.ui.theme.NavyCard
import de.sosabschlepp.berlin.app.ui.theme.NavySurface
import de.sosabschlepp.berlin.app.ui.theme.TextMuted
import de.sosabschlepp.berlin.app.util.CasePdfGenerator
import de.sosabschlepp.berlin.app.util.GpsReading
import de.sosabschlepp.berlin.app.util.LocationAndPhotoHelper
import kotlinx.coroutines.launch
import java.io.File
import java.util.Locale

private enum class PickerSlot { CLOSEUP, WIDE, DAMAGE }

private const val CONTRACT_TEXT_DE =
    "Abtretungserklärung (§ 398 BGB i. V. m. § 364 Abs. 1 BGB): Hiermit trete ich als berechtigter Besitzer/Eigentümer bzw. Bevollmächtigter meinen Schadensersatz- und Aufwendungsersatzanspruch (§§ 858, 859 BGB) gegen den Falschparker unwiderruflich an Erfüllung statt an SoS Abschlepp ab. Für den berechtigten Auftraggeber entstehen 0 € Kosten (auch bei Leerfahrt). Bei vorsätzlich falscher oder unberechtigter Meldung haftet der Auftraggeber gemäß § 5 AGB voll."

@Composable
fun ReportScreen(
    state: AppState,
    onOpenLegal: () -> Unit
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()

    var step by remember { mutableIntStateOf(1) }
    var gps by remember { mutableStateOf<GpsReading?>(null) }
    var manualLat by remember { mutableStateOf("52.52000") }
    var manualLng by remember { mutableStateOf("13.40500") }

    var closeupPhoto by remember { mutableStateOf<CapturedEvidence?>(null) }
    var widePhoto by remember { mutableStateOf<CapturedEvidence?>(null) }
    val damagePhotos = remember { mutableStateListOf<CapturedEvidence>() }

    var activeSlot by remember { mutableStateOf(PickerSlot.CLOSEUP) }
    var pendingCameraUri by remember { mutableStateOf<Uri?>(null) }

    var isForeignPlate by remember { mutableStateOf(false) }
    var licensePlate by remember { mutableStateOf("") }
    var vehicleDesc by remember { mutableStateOf("") }
    var selectedReason by remember { mutableStateOf("Einfahrt / Hof blockiert") }
    var bezirkMenuOpen by remember { mutableStateOf(false) }

    var confirmedSignage by remember { mutableStateOf(false) }
    var truthfulAccepted by remember { mutableStateOf(false) }
    var sendCopyToReporter by remember { mutableStateOf(true) }
    val strokes = remember { mutableStateListOf<SignatureStroke>() }
    var signatureVersion by remember { mutableIntStateOf(0) }

    var submitting by remember { mutableStateOf(false) }
    var errorMsg by remember { mutableStateOf<String?>(null) }
    var completedReceipt by remember { mutableStateOf<CompletedCaseReceipt?>(null) }
    var generatedPdfFile by remember { mutableStateOf<File?>(null) }

    fun refreshGps() {
        LocationAndPhotoHelper.requestBestLocation(context) { reading ->
            if (reading != null) {
                gps = reading
                manualLat = String.format(Locale.US, "%.5f", reading.lat)
                manualLng = String.format(Locale.US, "%.5f", reading.lng)
            }
        }
    }

    val permLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.RequestMultiplePermissions()
    ) {
        refreshGps()
    }

    LaunchedEffect(Unit) {
        permLauncher.launch(
            arrayOf(
                Manifest.permission.CAMERA,
                Manifest.permission.ACCESS_FINE_LOCATION,
                Manifest.permission.ACCESS_COARSE_LOCATION
            )
        )
    }

    fun saveCapturedBitmap(bmp: Bitmap, source: String) {
        val now = System.currentTimeMillis()
        val lat = gps?.lat ?: manualLat.replace(",", ".").toDoubleOrNull()
        val lng = gps?.lng ?: manualLng.replace(",", ".").toDoubleOrNull()
        val acc = gps?.accuracyM
        val kind = when (activeSlot) {
            PickerSlot.CLOSEUP -> EvidencePhotoKind.PLATE_CLOSEUP
            PickerSlot.WIDE -> EvidencePhotoKind.WIDE_CONTEXT
            PickerSlot.DAMAGE -> EvidencePhotoKind.DAMAGE_OPTIONAL
        }
        val ev = CapturedEvidence(
            kind = kind,
            bitmap = bmp,
            capturedAtMillis = now,
            gpsLat = lat,
            gpsLng = lng,
            gpsAccuracyM = acc,
            source = source
        )
        when (activeSlot) {
            PickerSlot.CLOSEUP -> closeupPhoto = ev
            PickerSlot.WIDE -> widePhoto = ev
            PickerSlot.DAMAGE -> if (damagePhotos.size < 2) damagePhotos.add(ev)
        }
        refreshGps()
    }

    val cameraLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.TakePicture()
    ) { ok ->
        val uri = pendingCameraUri
        if (ok && uri != null) {
            LocationAndPhotoHelper.decodeScaledBitmap(context, uri)?.let { bmp ->
                saveCapturedBitmap(bmp, "android-camera")
            }
        }
    }

    val galleryLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.GetContent()
    ) { uri ->
        if (uri != null) {
            LocationAndPhotoHelper.decodeScaledBitmap(context, uri)?.let { bmp ->
                saveCapturedBitmap(bmp, "android-gallery")
            }
        }
    }

    fun launchCameraFor(slot: PickerSlot) {
        activeSlot = slot
        val f = File.createTempFile("sos_cam_", ".jpg", context.cacheDir)
        val uri = FileProvider.getUriForFile(context, "${context.packageName}.fileprovider", f)
        pendingCameraUri = uri
        cameraLauncher.launch(uri)
    }

    fun launchGalleryFor(slot: PickerSlot) {
        activeSlot = slot
        galleryLauncher.launch("image/*")
    }

    val presets = if (state.lang == AppLang.DE) {
        listOf(
            "Einfahrt / Hof blockiert",
            "Steht auf meinem Stellplatz",
            "Feuerwehrzufahrt zugeparkt",
            "Kundenparkplatz ohne Erlaubnis"
        )
    } else {
        listOf(
            "Driveway / Entrance blocked",
            "Parked on my space",
            "Fire lane blocked",
            "Customer lot without permit"
        )
    }

    if (completedReceipt != null) {
        val receipt = completedReceipt!!
        Column(
            modifier = Modifier
                .fillMaxSize()
                .background(NavyBg)
                .verticalScroll(rememberScrollState())
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(18.dp))
                    .background(EmeraldGreen.copy(alpha = 0.14f))
                    .border(1.dp, EmeraldGreen.copy(alpha = 0.45f), RoundedCornerShape(18.dp))
                    .padding(18.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icon(Icons.Filled.CheckCircle, contentDescription = null, tint = EmeraldGreen)
                    Text(
                        "  " + state.t("Meldung übermittelt!", "Report Dispatched!"),
                        color = EmeraldGreen,
                        fontSize = 18.sp,
                        fontWeight = FontWeight.ExtraBold
                    )
                }
                Text(
                    "${receipt.caseNumber} • ${receipt.licensePlate}",
                    color = Color.White,
                    fontFamily = FontFamily.Monospace,
                    fontWeight = FontWeight.Bold,
                    fontSize = 16.sp
                )
                Text(
                    state.t(
                        "Unsere Berliner Disposition prüft die Fotos und das GPS sofort. Für Sie bleibt der Einsatz bei berechtigter Beauftragung kostenfrei (0 €).",
                        "Our Berlin dispatch reviews your photos and GPS immediately. Legitimate orders are €0 for you."
                    ),
                    color = TextMuted,
                    fontSize = 12.sp
                )
                receipt.auditLog?.let { audit ->
                    Text(
                        "Audit-Log: ${audit.contractVersion} • ${audit.signedAt}\nSHA-256: ${audit.signatureSha256.take(20)}...",
                        color = EmeraldGreen,
                        fontFamily = FontFamily.Monospace,
                        fontSize = 10.sp
                    )
                }
            }

            generatedPdfFile?.let { pdfFile ->
                Button(
                    onClick = {
                        val uri = FileProvider.getUriForFile(
                            context,
                            "${context.packageName}.fileprovider",
                            pdfFile
                        )
                        val share = Intent(Intent.ACTION_SEND).apply {
                            type = "application/pdf"
                            putExtra(Intent.EXTRA_STREAM, uri)
                            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                        }
                        context.startActivity(
                            Intent.createChooser(share, state.t("PDF speichern / teilen", "Save / Share PDF"))
                        )
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = AmberAccent, contentColor = Color.Black),
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(50.dp),
                    shape = RoundedCornerShape(14.dp)
                ) {
                    Icon(Icons.Filled.PictureAsPdf, contentDescription = null)
                    Text(
                        "  " + state.t("PDF-Vertragsbestätigung teilen / öffnen", "Share / Open Contract PDF"),
                        fontWeight = FontWeight.Bold
                    )
                }
            }

            OutlinedButton(
                onClick = {
                    completedReceipt = null
                    generatedPdfFile = null
                    closeupPhoto = null
                    widePhoto = null
                    damagePhotos.clear()
                    licensePlate = ""
                    vehicleDesc = ""
                    confirmedSignage = false
                    truthfulAccepted = false
                    strokes.clear()
                    signatureVersion = 0
                    step = 1
                },
                modifier = Modifier.fillMaxWidth()
            ) {
                Text(state.t("Neue Meldung erfassen", "Submit Another Report"))
            }
        }
        return
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(NavyBg)
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        // 3-step Progress Bar
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            listOf(
                1 to state.t("1. Fotos & GPS", "1. Photos & GPS"),
                2 to state.t("2. Tablica / Ort", "2. Plate & Place"),
                3 to state.t("3. Signatur", "3. Sign & Send")
            ).forEach { (num, title) ->
                val active = step == num
                val done = step > num
                Column(
                    modifier = Modifier
                        .weight(1f)
                        .clip(RoundedCornerShape(10.dp))
                        .background(if (active || done) AmberAccent.copy(alpha = 0.16f) else NavyCard)
                        .border(
                            1.dp,
                            if (active) AmberAccent else Color.Transparent,
                            RoundedCornerShape(10.dp)
                        )
                        .padding(vertical = 8.dp, horizontal = 6.dp),
                    horizontalAlignment = Alignment.CenterHorizontally
                ) {
                    Text(
                        text = title,
                        color = if (active || done) AmberAccent else TextMuted,
                        fontSize = 11.sp,
                        fontWeight = FontWeight.Bold
                    )
                }
            }
        }

        if (step == 1) {
            // STEP 1: PHOTOS & GPS
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(18.dp))
                    .background(NavyCard)
                    .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Text(
                    state.t("Schritt 1: Beweisfotos & GPS", "Step 1: Evidence Photos & GPS"),
                    color = Color.White,
                    fontWeight = FontWeight.Bold,
                    fontSize = 17.sp
                )

                // GPS Box
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(12.dp))
                        .background(NavySurface)
                        .padding(12.dp),
                    verticalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween,
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Icon(Icons.Filled.LocationOn, contentDescription = null, tint = EmeraldGreen)
                            Text(
                                text = gps?.let {
                                    String.format(Locale.US, " GPS: %.5f, %.5f", it.lat, it.lng)
                                } ?: state.t(" GPS Fallback aktiv (prüfen)", " GPS Fallback active"),
                                color = if (gps != null) EmeraldGreen else AmberAccent,
                                fontFamily = FontFamily.Monospace,
                                fontSize = 12.sp,
                                fontWeight = FontWeight.Bold
                            )
                        }
                        TextButton(onClick = { refreshGps() }) {
                            Text(state.t("Aktualisieren", "Refresh"), color = AmberAccent, fontSize = 11.sp)
                        }
                    }

                    if (gps == null) {
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            OutlinedTextField(
                                value = manualLat,
                                onValueChange = { manualLat = it },
                                label = { Text("Lat") },
                                singleLine = true,
                                modifier = Modifier.weight(1f)
                            )
                            OutlinedTextField(
                                value = manualLng,
                                onValueChange = { manualLng = it },
                                label = { Text("Lng") },
                                singleLine = true,
                                modifier = Modifier.weight(1f)
                            )
                        }
                    }
                }

                EvidenceSlotCard(
                    title = state.t("1. Nahaufnahme Fahrzeug & Kennzeichen *", "1. Close-up Vehicle & Plate *"),
                    evidence = closeupPhoto,
                    onCamera = { launchCameraFor(PickerSlot.CLOSEUP) },
                    onGallery = { launchGalleryFor(PickerSlot.CLOSEUP) },
                    state = state
                )

                EvidenceSlotCard(
                    title = state.t("2. Umgebung (Parklinien / Schild) *", "2. Wide View (Lines / Warning Sign) *"),
                    evidence = widePhoto,
                    onCamera = { launchCameraFor(PickerSlot.WIDE) },
                    onGallery = { launchGalleryFor(PickerSlot.WIDE) },
                    state = state
                )

                Text(
                    state.t("Optional: Zusatz-/Schadensfotos (${damagePhotos.size}/2)", "Optional: Extra/Damage Photos (${damagePhotos.size}/2)"),
                    color = TextMuted,
                    fontSize = 12.sp
                )
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedButton(
                        onClick = { launchCameraFor(PickerSlot.DAMAGE) },
                        enabled = damagePhotos.size < 2,
                        modifier = Modifier.weight(1f)
                    ) {
                        Icon(Icons.Filled.CameraAlt, contentDescription = null)
                        Text("  " + state.t("Kamera", "Camera"), fontSize = 12.sp)
                    }
                    OutlinedButton(
                        onClick = { launchGalleryFor(PickerSlot.DAMAGE) },
                        enabled = damagePhotos.size < 2,
                        modifier = Modifier.weight(1f)
                    ) {
                        Icon(Icons.Filled.PhotoLibrary, contentDescription = null)
                        Text("  " + state.t("Galerie", "Gallery"), fontSize = 12.sp)
                    }
                }

                errorMsg?.let { Text(it, color = CrimsonRed, fontSize = 12.sp) }

                Button(
                    onClick = {
                        errorMsg = null
                        if (closeupPhoto == null || widePhoto == null) {
                            errorMsg = state.t(
                                "Bitte mindestens 2 Pflichtfotos (Nahaufnahme + Umgebung) aufnehmen.",
                                "Please capture at least 2 required photos (close-up + wide view)."
                            )
                            return@Button
                        }
                        step = 2
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = AmberAccent, contentColor = Color.Black),
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(50.dp),
                    shape = RoundedCornerShape(14.dp)
                ) {
                    Text(state.t("Weiter zu Schritt 2", "Continue to Step 2"), fontWeight = FontWeight.Bold)
                }
            }
        } else if (step == 2) {
            // STEP 2: PLATE, LOCATION, ROLE
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(18.dp))
                    .background(NavyCard)
                    .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Text(
                    state.t("Schritt 2: Fahrzeug & Einsatzort", "Step 2: Vehicle & Location"),
                    color = Color.White,
                    fontWeight = FontWeight.Bold,
                    fontSize = 17.sp
                )

                Text("KFZ-Kennzeichen *", color = TextMuted, fontSize = 12.sp)
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(54.dp)
                        .clip(RoundedCornerShape(10.dp))
                        .background(Color.White)
                        .border(1.5.dp, AmberAccent, RoundedCornerShape(10.dp)),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Box(
                        modifier = Modifier
                            .width(44.dp)
                            .fillMaxHeight()
                            .background(EuBlue),
                        contentAlignment = Alignment.Center
                    ) {
                        Column(horizontalAlignment = Alignment.CenterHorizontally) {
                            Text("★", color = Color(0xFFFFD500), fontSize = 11.sp)
                            Text(
                                if (isForeignPlate) "INT" else "D",
                                color = Color.White,
                                fontWeight = FontWeight.ExtraBold,
                                fontSize = 12.sp
                            )
                        }
                    }

                    BasicTextField(
                        value = licensePlate,
                        onValueChange = { raw ->
                            licensePlate = if (isForeignPlate) {
                                raw.uppercase()
                            } else {
                                raw.uppercase().replace(" ", "-").replace("--", "-")
                            }
                        },
                        singleLine = true,
                        textStyle = TextStyle(
                            color = Color.Black,
                            fontSize = 20.sp,
                            fontWeight = FontWeight.ExtraBold,
                            fontFamily = FontFamily.Monospace
                        ),
                        decorationBox = { inner ->
                            Box(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(horizontal = 12.dp),
                                contentAlignment = Alignment.CenterStart
                            ) {
                                if (licensePlate.isEmpty()) {
                                    Text(
                                        if (isForeignPlate) "W-12345X" else "B-AB-1234",
                                        color = Color(0xFF94A3B8),
                                        fontSize = 18.sp,
                                        fontFamily = FontFamily.Monospace
                                    )
                                }
                                inner()
                            }
                        },
                        modifier = Modifier.weight(1f)
                    )
                }

                TextButton(onClick = {
                    isForeignPlate = !isForeignPlate
                    licensePlate = ""
                }) {
                    Icon(Icons.Filled.Refresh, contentDescription = null, tint = AmberAccent)
                    Text(
                        " " + if (isForeignPlate) state.t("Deutsches (D)", "German (D)") else state.t("Ausländisches (INT)", "Foreign (INT)"),
                        color = AmberAccent,
                        fontSize = 12.sp
                    )
                }

                OutlinedTextField(
                    value = vehicleDesc,
                    onValueChange = { vehicleDesc = it },
                    label = { Text(state.t("Fahrzeugmodell / Farbe", "Vehicle Model / Color")) },
                    placeholder = { Text("z. B. VW Golf, Schwarz") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )

                Text(state.t("Grund der Meldung", "Reason"), color = TextMuted, fontSize = 12.sp)
                presets.forEach { reason ->
                    FilterChip(
                        selected = selectedReason == reason,
                        onClick = { selectedReason = reason },
                        label = { Text(reason, fontSize = 12.sp) },
                        colors = FilterChipDefaults.filterChipColors(
                            selectedContainerColor = AmberAccent,
                            selectedLabelColor = Color.Black
                        )
                    )
                }

                OutlinedTextField(
                    value = state.streetAddress,
                    onValueChange = { state.updateStreetAddress(it) },
                    label = { Text(state.t("Adresse in Berlin *", "Berlin Street Address *")) },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = state.spotDescription,
                    onValueChange = { state.updateSpotDescription(it) },
                    label = { Text(state.t("Stellplatz / Ort *", "Parking Spot / Location *")) },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )

                Box(modifier = Modifier.fillMaxWidth()) {
                    OutlinedTextField(
                        value = "Berlin — ${state.bezirk}",
                        onValueChange = {},
                        readOnly = true,
                        label = { Text(state.t("Bezirk", "District")) },
                        trailingIcon = { Icon(Icons.Filled.ArrowDropDown, contentDescription = null) },
                        modifier = Modifier.fillMaxWidth()
                    )
                    Box(modifier = Modifier.matchParentSize().clickable { bezirkMenuOpen = true })
                    DropdownMenu(expanded = bezirkMenuOpen, onDismissRequest = { bezirkMenuOpen = false }) {
                        BerlinBezirke.all.forEach { b ->
                            DropdownMenuItem(
                                text = { Text("Berlin — $b") },
                                onClick = {
                                    state.updateBezirk(b)
                                    bezirkMenuOpen = false
                                }
                            )
                        }
                    }
                }

                Text(state.t("Status / Berechtigung *", "Reporter Role *"), color = TextMuted, fontSize = 12.sp)
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    ReporterRole.entries.forEach { r ->
                        FilterChip(
                            selected = state.reporterRole == r,
                            onClick = { state.updateReporterRole(r) },
                            label = { Text(r.label(state), fontSize = 11.sp) },
                            colors = FilterChipDefaults.filterChipColors(
                                selectedContainerColor = AmberAccent,
                                selectedLabelColor = Color.Black
                            )
                        )
                    }
                }

                OutlinedTextField(
                    value = state.reporterName,
                    onValueChange = { state.updateReporterName(it) },
                    label = { Text(state.t("Ihr Name *", "Your Name *")) },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = state.reporterEmail,
                    onValueChange = { state.updateReporterEmail(it) },
                    label = { Text(state.t("Ihre E-Mail *", "Your Email *")) },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = state.reporterPhone,
                    onValueChange = { state.updateReporterPhone(it) },
                    label = { Text(state.t("Telefon *", "Phone *")) },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )

                errorMsg?.let { Text(it, color = CrimsonRed, fontSize = 12.sp) }

                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    OutlinedButton(onClick = { step = 1; errorMsg = null }) {
                        Text(state.t("Zurück", "Back"))
                    }
                    Button(
                        onClick = {
                            errorMsg = null
                            if (licensePlate.isBlank() ||
                                state.streetAddress.isBlank() ||
                                state.spotDescription.isBlank() ||
                                state.reporterName.isBlank() ||
                                state.reporterEmail.isBlank() ||
                                state.reporterPhone.isBlank()
                            ) {
                                errorMsg = state.t(
                                    "Bitte alle Pflichtfelder inkl. Kennzeichen, Adresse, E-Mail & Telefon ausfüllen.",
                                    "Please fill all required fields including plate, address, email & phone."
                                )
                                return@Button
                            }
                            step = 3
                        },
                        colors = ButtonDefaults.buttonColors(containerColor = AmberAccent, contentColor = Color.Black),
                        modifier = Modifier.weight(1f).height(50.dp),
                        shape = RoundedCornerShape(14.dp)
                    ) {
                        Text(state.t("Weiter zu Schritt 3", "Continue to Step 3"), fontWeight = FontWeight.Bold)
                    }
                }
            }
        } else {
            // STEP 3: CONTRACT, CLAUSE, SIGNATURE & SUBMIT
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(18.dp))
                    .background(NavyCard)
                    .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Text(
                    state.t("Schritt 3: Abtretung & Signatur", "Step 3: Assignment & Signature"),
                    color = Color.White,
                    fontWeight = FontWeight.Bold,
                    fontSize = 17.sp
                )

                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(12.dp))
                        .background(NavySurface)
                        .padding(12.dp),
                    verticalArrangement = Arrangement.spacedBy(4.dp)
                ) {
                    Text(
                        "${licensePlate.uppercase()} • ${vehicleDesc.ifBlank { "PKW" }}",
                        color = AmberAccent,
                        fontWeight = FontWeight.Bold,
                        fontFamily = FontFamily.Monospace
                    )
                    Text(
                        "${state.streetAddress} (${state.spotDescription}, Berlin-${state.bezirk})",
                        color = Color.White,
                        fontSize = 12.sp
                    )
                    Text(
                        "${state.reporterName} (${state.reporterRole.label(state)}) • ${state.reporterEmail}",
                        color = TextMuted,
                        fontSize = 11.sp
                    )
                }

                Text(
                    CONTRACT_TEXT_DE,
                    color = TextMuted,
                    fontSize = 11.sp,
                    lineHeight = 16.sp
                )

                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier.fillMaxWidth().clickable { confirmedSignage = !confirmedSignage }
                ) {
                    Checkbox(
                        checked = confirmedSignage,
                        onCheckedChange = { confirmedSignage = it },
                        colors = CheckboxDefaults.colors(checkedColor = AmberAccent)
                    )
                    Text(
                        state.t(
                            "Privatbeschilderung vorhanden & AGB / Sofortbeginn (§ 356 Abs. 4 BGB) akzeptiert.",
                            "Private signage clearly visible & Terms / immediate start accepted."
                        ),
                        color = Color.White,
                        fontSize = 12.sp
                    )
                }

                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(10.dp))
                        .background(AmberAccent.copy(alpha = 0.08f))
                        .clickable { truthfulAccepted = !truthfulAccepted }
                        .padding(6.dp)
                ) {
                    Checkbox(
                        checked = truthfulAccepted,
                        onCheckedChange = { truthfulAccepted = it },
                        colors = CheckboxDefaults.colors(checkedColor = AmberAccent)
                    )
                    Text(
                        state.t(
                            "Schutzklausel (§ 5 AGB): Ich bin berechtigt, das Fahrzeug hat keine Parkerlaubnis und bei Falschmeldung hafte ich für sämtliche Kosten.",
                            "Anti-False-Report Clause (§ 5 AGB): I am authorized, the car has no permit, and I am liable if this report is false."
                        ),
                        color = Color.White,
                        fontSize = 12.sp
                    )
                }

                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier.fillMaxWidth().clickable { sendCopyToReporter = !sendCopyToReporter }
                ) {
                    Checkbox(
                        checked = sendCopyToReporter,
                        onCheckedChange = { sendCopyToReporter = it },
                        colors = CheckboxDefaults.colors(checkedColor = AmberAccent)
                    )
                    Text(
                        state.t(
                            "Bestätigungskopie an ${state.reporterEmail} senden",
                            "Send confirmation copy to ${state.reporterEmail}"
                        ),
                        color = TextMuted,
                        fontSize = 12.sp
                    )
                }

                TextButton(onClick = onOpenLegal) {
                    Text(state.t("AGB & Datenschutz lesen", "Read Terms & Privacy"), color = AmberAccent)
                }

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        state.t("Digitale Unterschrift (Pflicht) *", "Digital Signature (Required) *"),
                        color = Color.White,
                        fontSize = 13.sp,
                        fontWeight = FontWeight.SemiBold
                    )
                    TextButton(onClick = {
                        strokes.clear()
                        signatureVersion++
                    }) {
                        Text(state.t("Löschen", "Clear"), color = AmberAccent, fontSize = 12.sp)
                    }
                }

                // signatureVersion read ensures recomposition
                val sv = signatureVersion
                if (sv >= 0) {
                    SignatureCanvasBox(
                        strokes = strokes,
                        placeholder = state.t("Hier mit dem Finger unterschreiben...", "Sign here with your finger..."),
                        onChanged = { signatureVersion++ }
                    )
                }

                errorMsg?.let { Text(it, color = CrimsonRed, fontSize = 12.sp) }

                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    OutlinedButton(onClick = { step = 2; errorMsg = null }, enabled = !submitting) {
                        Text(state.t("Zurück", "Back"))
                    }

                    Button(
                        onClick = {
                            scope.launch {
                                errorMsg = null
                                val closeup = closeupPhoto
                                val wide = widePhoto
                                if (closeup == null || wide == null) {
                                    step = 1
                                    return@launch
                                }
                                if (!confirmedSignage) {
                                    errorMsg = state.t("Bitte Beschilderung & AGB bestätigen.", "Please confirm signage & Terms.")
                                    return@launch
                                }
                                if (!truthfulAccepted) {
                                    errorMsg = state.t(
                                        "Bitte die Schutzklausel gegen Falschmeldungen bestätigen.",
                                        "Please accept the anti-false-report liability clause."
                                    )
                                    return@launch
                                }
                                val sigDataUrl = renderSignaturePngDataUrl(strokes)
                                if (sigDataUrl == null) {
                                    errorMsg = state.t("Bitte im weißen Feld unterschreiben.", "Please sign inside the white box.")
                                    return@launch
                                }

                                val fLat = gps?.lat ?: manualLat.replace(",", ".").toDoubleOrNull() ?: 52.52
                                val fLng = gps?.lng ?: manualLng.replace(",", ".").toDoubleOrNull() ?: 13.405

                                val allItems = listOf(closeup, wide) + damagePhotos
                                val encoded = mutableListOf<String>()
                                val meta = mutableListOf<PhotoMetadataPayload>()
                                val pdfItems = mutableListOf<PdfPhotoItem>()

                                allItems.forEach { item ->
                                    val pLat = item.gpsLat ?: fLat
                                    val pLng = item.gpsLng ?: fLng
                                    val dataUrl = LocationAndPhotoHelper.stampAndEncodeJpegDataUrl(
                                        context,
                                        item.bitmap,
                                        pLat,
                                        pLng,
                                        item.capturedAtMillis
                                    )
                                    if (dataUrl != null) {
                                        encoded += dataUrl
                                        meta += PhotoMetadataPayload(
                                            kind = item.kind,
                                            capturedAt = LocationAndPhotoHelper.formatIsoUtc(item.capturedAtMillis),
                                            gpsLat = pLat,
                                            gpsLng = pLng,
                                            gpsAccuracyM = item.gpsAccuracyM ?: gps?.accuracyM,
                                            source = item.source
                                        )
                                        pdfItems += PdfPhotoItem(
                                            kindLabel = item.kind.label(state),
                                            bitmap = item.bitmap,
                                            lat = pLat,
                                            lng = pLng,
                                            timestampMillis = item.capturedAtMillis
                                        )
                                    }
                                }

                                if (encoded.size < 2) {
                                    errorMsg = state.t("Fehler bei der Fotoverarbeitung.", "Photo processing failed.")
                                    return@launch
                                }

                                submitting = true
                                val nowMillis = System.currentTimeMillis()
                                val req = CreateCaseRequest(
                                    streetAddress = state.streetAddress,
                                    spotDescription = state.spotDescription,
                                    bezirk = state.bezirk,
                                    reporterRole = state.reporterRole,
                                    reporterName = state.reporterName,
                                    reporterEmail = state.reporterEmail,
                                    reporterPhone = state.reporterPhone,
                                    sendCopyToReporter = sendCopyToReporter,
                                    licensePlate = licensePlate.uppercase(),
                                    vehicleDescription = vehicleDesc.trim().ifEmpty { "PKW" },
                                    violationNotes = selectedReason,
                                    assignmentSignatureDataUrl = sigDataUrl,
                                    signedAt = LocationAndPhotoHelper.formatIsoUtc(nowMillis),
                                    contractVersion = "Abtretung-398-BGB-2026-v2",
                                    photos = encoded,
                                    photoMetadata = meta,
                                    gpsLat = fLat,
                                    gpsLng = fLng,
                                    gpsAccuracyM = gps?.accuracyM,
                                    truthfulDeclarationAccepted = true,
                                    falseReportClauseVersion = "2026-v2"
                                )

                                runCatching {
                                    APIClient(state.serverBaseUrl).submitCase(req)
                                }.onSuccess { created ->
                                    val receipt = CompletedCaseReceipt(
                                        caseNumber = created.caseNumber,
                                        licensePlate = licensePlate.uppercase(),
                                        vehicleDescription = vehicleDesc.trim().ifEmpty { "PKW" },
                                        streetAddress = state.streetAddress,
                                        spotDescription = state.spotDescription,
                                        bezirk = state.bezirk,
                                        reporterRoleLabel = state.reporterRole.label(state),
                                        reporterName = state.reporterName,
                                        reporterEmail = state.reporterEmail,
                                        reporterPhone = state.reporterPhone,
                                        contractText = CONTRACT_TEXT_DE,
                                        auditLog = created.auditLog,
                                        signatureDataUrl = sigDataUrl,
                                        photos = pdfItems,
                                        createdAtMillis = nowMillis
                                    )
                                    generatedPdfFile = CasePdfGenerator.createConfirmationPdf(context, receipt)
                                    completedReceipt = receipt
                                }.onFailure { err ->
                                    errorMsg = err.localizedMessage ?: "Fehler beim Senden."
                                }
                                submitting = false
                            }
                        },
                        enabled = !submitting,
                        colors = ButtonDefaults.buttonColors(containerColor = EmeraldGreen, contentColor = Color.Black),
                        modifier = Modifier.weight(1f).height(50.dp),
                        shape = RoundedCornerShape(14.dp)
                    ) {
                        if (submitting) {
                            CircularProgressIndicator(color = Color.Black, strokeWidth = 2.dp)
                        } else {
                            Text(
                                state.t("Jetzt melden (0 €)", "Dispatch Now (€0)"),
                                fontWeight = FontWeight.ExtraBold
                            )
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun EvidenceSlotCard(
    title: String,
    evidence: CapturedEvidence?,
    onCamera: () -> Unit,
    onGallery: () -> Unit,
    state: AppState
) {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(12.dp))
            .background(NavySurface)
            .padding(12.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp)
    ) {
        Text(title, color = Color.White, fontWeight = FontWeight.SemiBold, fontSize = 13.sp)

        if (evidence != null) {
            Image(
                bitmap = evidence.bitmap.asImageBitmap(),
                contentDescription = title,
                contentScale = ContentScale.Crop,
                modifier = Modifier
                    .fillMaxWidth()
                    .height(140.dp)
                    .clip(RoundedCornerShape(10.dp))
            )
            Text(
                text = "GPS: ${evidence.gpsLat?.let { String.format(Locale.US, "%.5f", it) } ?: "-"}, ${evidence.gpsLng?.let { String.format(Locale.US, "%.5f", it) } ?: "-"} • ${LocationAndPhotoHelper.formatDeDateTime(evidence.capturedAtMillis)}",
                color = EmeraldGreen,
                fontFamily = FontFamily.Monospace,
                fontSize = 10.sp
            )
        }

        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Button(
                onClick = onCamera,
                colors = ButtonDefaults.buttonColors(containerColor = AmberAccent, contentColor = Color.Black),
                modifier = Modifier.weight(1f)
            ) {
                Icon(Icons.Filled.CameraAlt, contentDescription = null)
                Text("  " + state.t("Foto", "Camera"), fontSize = 12.sp, fontWeight = FontWeight.Bold)
            }
            OutlinedButton(
                onClick = onGallery,
                modifier = Modifier.weight(1f)
            ) {
                Icon(Icons.Filled.PhotoLibrary, contentDescription = null)
                Text("  " + state.t("Galerie", "Gallery"), fontSize = 12.sp)
            }
        }
    }
}
