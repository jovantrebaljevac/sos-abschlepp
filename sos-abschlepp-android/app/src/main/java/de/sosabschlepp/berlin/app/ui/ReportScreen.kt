package de.sosabschlepp.berlin.app.ui

import android.Manifest
import android.annotation.SuppressLint
import android.content.Intent
import android.graphics.Bitmap
import android.net.Uri
import android.webkit.WebView
import android.webkit.WebViewClient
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
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowDropDown
import androidx.compose.material.icons.filled.CameraAlt
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.LocationOn
import androidx.compose.material.icons.filled.MyLocation
import androidx.compose.material.icons.filled.OpenInNew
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
import androidx.compose.material3.IconButton
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.material3.CircularProgressIndicator as ProgressIndicatorAlias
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
import androidx.compose.ui.text.TextRange
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.TextFieldValue
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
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
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.floor
import kotlin.math.ln
import kotlin.math.tan

private enum class PickerSlot { CLOSEUP, WIDE_FRONT, WIDE_BACK, WIDE_LEFT, WIDE_RIGHT, DAMAGE }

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
    var wideFront by remember { mutableStateOf<CapturedEvidence?>(null) }
    var wideBack by remember { mutableStateOf<CapturedEvidence?>(null) }
    var wideLeft by remember { mutableStateOf<CapturedEvidence?>(null) }
    var wideRight by remember { mutableStateOf<CapturedEvidence?>(null) }
    val damagePhotos = remember { mutableStateListOf<CapturedEvidence>() }

    var activeSlot by remember { mutableStateOf(PickerSlot.CLOSEUP) }
    var pendingCameraUri by remember { mutableStateOf<Uri?>(null) }

    var isForeignPlate by remember { mutableStateOf(false) }
    var plateField by remember { mutableStateOf(TextFieldValue("")) }
    val licensePlate = plateField.text
    var vehicleModel by remember { mutableStateOf("") }
    var vehicleColor by remember { mutableStateOf("") }
    var incidentAddress by remember { mutableStateOf("") }
    var incidentSpot by remember { mutableStateOf("") }
    var phoneLocal by remember { mutableStateOf(LocationAndPhotoHelper.stripDePhonePrefix(state.reporterPhone)) }
    var geocodingBusy by remember { mutableStateOf(false) }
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

    fun locateCurrentAddress(force: Boolean = false) {
        val lat = gps?.lat ?: manualLat.replace(",", ".").toDoubleOrNull() ?: 52.52
        val lng = gps?.lng ?: manualLng.replace(",", ".").toDoubleOrNull() ?: 13.405
        if (!force && incidentAddress.isNotBlank()) return
        scope.launch {
            geocodingBusy = true
            val res = LocationAndPhotoHelper.reverseGeocodeBerlin(context, lat, lng)
            if (res != null) {
                incidentAddress = res.first
                state.updateBezirk(res.second)
            }
            geocodingBusy = false
        }
    }

    fun refreshGps() {
        LocationAndPhotoHelper.requestBestLocation(context) { reading ->
            if (reading != null) {
                gps = reading
                manualLat = String.format(Locale.US, "%.5f", reading.lat)
                manualLng = String.format(Locale.US, "%.5f", reading.lng)
                if (incidentAddress.isBlank()) {
                    locateCurrentAddress(force = true)
                }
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
            PickerSlot.WIDE_FRONT -> EvidencePhotoKind.WIDE_FRONT
            PickerSlot.WIDE_BACK -> EvidencePhotoKind.WIDE_BACK
            PickerSlot.WIDE_LEFT -> EvidencePhotoKind.WIDE_LEFT
            PickerSlot.WIDE_RIGHT -> EvidencePhotoKind.WIDE_RIGHT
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
            PickerSlot.WIDE_FRONT -> wideFront = ev
            PickerSlot.WIDE_BACK -> wideBack = ev
            PickerSlot.WIDE_LEFT -> wideLeft = ev
            PickerSlot.WIDE_RIGHT -> wideRight = ev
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
                    wideFront = null
                    wideBack = null
                    wideLeft = null
                    wideRight = null
                    damagePhotos.clear()
                    plateField = TextFieldValue("")
                    vehicleModel = ""
                    vehicleColor = ""
                    incidentSpot = ""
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
                1 to state.t("1. Fotos & Karte", "1. Photos & Map"),
                2 to state.t("2. Kennzeichen / Ort", "2. Plate & Place"),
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
                    state.t("Schritt 1: Beweisfotos & Standortkarte", "Step 1: Evidence Photos & Map"),
                    color = Color.White,
                    fontWeight = FontWeight.Bold,
                    fontSize = 17.sp
                )

                val mapLat = gps?.lat ?: manualLat.replace(",", ".").toDoubleOrNull() ?: 52.52
                val mapLng = gps?.lng ?: manualLng.replace(",", ".").toDoubleOrNull() ?: 13.405

                // Map Card without raw coordinates
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(12.dp))
                        .background(NavySurface)
                        .padding(10.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween,
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Icon(Icons.Filled.LocationOn, contentDescription = null, tint = if (gps != null) EmeraldGreen else AmberAccent)
                            Text(
                                text = if (gps != null) {
                                    state.t(" Standort auf Karte erfasst", " Location pinned on map")
                                } else {
                                    state.t(" Standortkarte (wird geortet…)", " Location map (locating…)")
                                },
                                color = if (gps != null) EmeraldGreen else AmberAccent,
                                fontSize = 12.sp,
                                fontWeight = FontWeight.Bold
                            )
                        }
                        Row(horizontalArrangement = Arrangement.spacedBy(2.dp)) {
                            TextButton(onClick = {
                                val geoUri = Uri.parse("geo:${mapLat},${mapLng}?q=${mapLat},${mapLng}(SoS+Abschlepp)")
                                context.startActivity(Intent(Intent.ACTION_VIEW, geoUri))
                            }) {
                                Icon(Icons.Filled.OpenInNew, contentDescription = null, tint = AmberAccent, modifier = Modifier.size(14.dp))
                                Text(" " + state.t("Karte", "Map"), color = AmberAccent, fontSize = 11.sp)
                            }
                            TextButton(onClick = { refreshGps() }) {
                                Text(state.t("Orten", "Locate"), color = AmberAccent, fontSize = 11.sp)
                            }
                        }
                    }

                    EmbeddedOsmMapPreview(
                        lat = mapLat,
                        lng = mapLng,
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(165.dp)
                            .clip(RoundedCornerShape(10.dp))
                    )
                }

                EvidenceSlotCard(
                    title = state.t("1. Nahaufnahme Fahrzeug & Kennzeichen *", "1. Close-up Vehicle & Plate *"),
                    evidence = closeupPhoto,
                    onCamera = { launchCameraFor(PickerSlot.CLOSEUP) },
                    onGallery = { launchGalleryFor(PickerSlot.CLOSEUP) },
                    state = state
                )

                Text(
                    state.t(
                        "2. Fahrzeug & Beschilderung (4 Pflichtfotos: Vorne, Hinten, Links, Rechts) *",
                        "2. Vehicle & Signage (4 Mandatory Photos: Front, Back, Left, Right) *"
                    ),
                    color = Color.White,
                    fontWeight = FontWeight.SemiBold,
                    fontSize = 13.sp
                )

                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                    CompactEvidenceSlotCard(
                        title = state.t("Vorne & Schild *", "Front & Sign *"),
                        evidence = wideFront,
                        onCamera = { launchCameraFor(PickerSlot.WIDE_FRONT) },
                        onGallery = { launchGalleryFor(PickerSlot.WIDE_FRONT) },
                        state = state,
                        modifier = Modifier.weight(1f)
                    )
                    CompactEvidenceSlotCard(
                        title = state.t("Hinten & Linien *", "Back & Lines *"),
                        evidence = wideBack,
                        onCamera = { launchCameraFor(PickerSlot.WIDE_BACK) },
                        onGallery = { launchGalleryFor(PickerSlot.WIDE_BACK) },
                        state = state,
                        modifier = Modifier.weight(1f)
                    )
                }

                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                    CompactEvidenceSlotCard(
                        title = state.t("Links (Seite) *", "Left Side *"),
                        evidence = wideLeft,
                        onCamera = { launchCameraFor(PickerSlot.WIDE_LEFT) },
                        onGallery = { launchGalleryFor(PickerSlot.WIDE_LEFT) },
                        state = state,
                        modifier = Modifier.weight(1f)
                    )
                    CompactEvidenceSlotCard(
                        title = state.t("Rechts (Seite) *", "Right Side *"),
                        evidence = wideRight,
                        onCamera = { launchCameraFor(PickerSlot.WIDE_RIGHT) },
                        onGallery = { launchGalleryFor(PickerSlot.WIDE_RIGHT) },
                        state = state,
                        modifier = Modifier.weight(1f)
                    )
                }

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
                        if (closeupPhoto == null || wideFront == null || wideBack == null || wideLeft == null || wideRight == null) {
                            errorMsg = state.t(
                                "Bitte Nahaufnahme sowie alle 4 Umgebungsfotos (Vorne, Hinten, Links, Rechts) aufnehmen.",
                                "Please capture close-up plus all 4 angle photos (Front, Back, Left, Right)."
                            )
                            return@Button
                        }
                        if (incidentAddress.isBlank()) {
                            locateCurrentAddress(force = true)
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
                        value = plateField,
                        onValueChange = { next ->
                            val formatted = if (isForeignPlate) {
                                next.text.uppercase()
                            } else {
                                LocationAndPhotoHelper.formatGermanPlateInput(next.text, plateField.text)
                            }
                            plateField = TextFieldValue(
                                text = formatted,
                                selection = TextRange(formatted.length)
                            )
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
                    plateField = TextFieldValue("")
                }) {
                    Icon(Icons.Filled.Refresh, contentDescription = null, tint = AmberAccent)
                    Text(
                        " " + if (isForeignPlate) state.t("Deutsches (D)", "German (D)") else state.t("Ausländisches (INT)", "Foreign (INT)"),
                        color = AmberAccent,
                        fontSize = 12.sp
                    )
                }

                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                    OutlinedTextField(
                        value = vehicleModel,
                        onValueChange = { vehicleModel = it },
                        label = { Text(state.t("Fahrzeugmodell", "Vehicle Model")) },
                        placeholder = { Text("VW Golf") },
                        singleLine = true,
                        modifier = Modifier.weight(1f)
                    )
                    OutlinedTextField(
                        value = vehicleColor,
                        onValueChange = { vehicleColor = it },
                        label = { Text(state.t("Farbe", "Color")) },
                        placeholder = { Text("Schwarz") },
                        singleLine = true,
                        modifier = Modifier.weight(1f)
                    )
                }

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
                    value = incidentAddress,
                    onValueChange = { incidentAddress = it },
                    label = { Text(state.t("Adresse in Berlin *", "Berlin Street Address *")) },
                    trailingIcon = {
                        IconButton(onClick = { locateCurrentAddress(force = true) }) {
                            if (geocodingBusy) {
                                ProgressIndicatorAlias(modifier = Modifier.size(18.dp), strokeWidth = 2.dp, color = AmberAccent)
                            } else {
                                Icon(Icons.Filled.MyLocation, contentDescription = "Locate Address", tint = AmberAccent)
                            }
                        }
                    },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = incidentSpot,
                    onValueChange = { incidentSpot = it },
                    label = { Text(state.t("Stellplatz / Ort (z. B. Garage Nr. 4) *", "Parking Spot / Location *")) },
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
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    ReporterRole.entries.forEach { r ->
                        val selected = state.reporterRole == r
                        Box(
                            modifier = Modifier
                                .weight(1f)
                                .clip(RoundedCornerShape(10.dp))
                                .background(if (selected) AmberAccent else Color.Transparent)
                                .border(
                                    1.dp,
                                    if (selected) AmberAccent else Color(0xFF475569),
                                    RoundedCornerShape(10.dp)
                                )
                                .clickable { state.updateReporterRole(r) }
                                .padding(vertical = 10.dp, horizontal = 4.dp),
                            contentAlignment = Alignment.Center
                        ) {
                            Text(
                                text = r.label(state),
                                color = if (selected) Color.Black else Color.White,
                                fontSize = 12.sp,
                                fontWeight = FontWeight.Bold,
                                maxLines = 1,
                                softWrap = false,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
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
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email),
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = phoneLocal,
                    onValueChange = {
                        val stripped = LocationAndPhotoHelper.stripDePhonePrefix(it)
                        phoneLocal = stripped
                        state.updateReporterPhone(LocationAndPhotoHelper.formatDePhone(stripped))
                    },
                    label = { Text(state.t("Telefon *", "Phone *")) },
                    prefix = {
                        Text("+49 ", color = AmberAccent, fontWeight = FontWeight.Bold)
                    },
                    placeholder = { Text("176 1234567") },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone),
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
                                incidentAddress.isBlank() ||
                                incidentSpot.isBlank() ||
                                state.reporterName.isBlank() ||
                                state.reporterEmail.isBlank() ||
                                LocationAndPhotoHelper.formatDePhone(phoneLocal).isBlank()
                            ) {
                                errorMsg = state.t(
                                    "Bitte alle Pflichtfelder inkl. Kennzeichen, Adresse, Stellplatz, E-Mail & Telefon ausfüllen.",
                                    "Please fill all required fields including plate, address, spot, email & phone."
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

                val summaryVehicle = listOf(vehicleModel.trim(), vehicleColor.trim())
                    .filter { it.isNotEmpty() }
                    .joinToString(" • ")
                    .ifEmpty { "PKW" }
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(12.dp))
                        .background(NavySurface)
                        .padding(12.dp),
                    verticalArrangement = Arrangement.spacedBy(4.dp)
                ) {
                    Text(
                        "${licensePlate.uppercase()} • $summaryVehicle",
                        color = AmberAccent,
                        fontWeight = FontWeight.Bold,
                        fontFamily = FontFamily.Monospace
                    )
                    Text(
                        "$incidentAddress ($incidentSpot, Berlin-${state.bezirk})",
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
                                val wf = wideFront
                                val wb = wideBack
                                val wl = wideLeft
                                val wr = wideRight
                                if (closeup == null || wf == null || wb == null || wl == null || wr == null) {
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

                                val allItems = listOf(closeup, wf, wb, wl, wr) + damagePhotos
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

                                if (encoded.size < 5) {
                                    errorMsg = state.t("Fehler bei der Fotoverarbeitung.", "Photo processing failed.")
                                    return@launch
                                }

                                submitting = true
                                val nowMillis = System.currentTimeMillis()
                                val combinedVehicle = listOf(vehicleModel.trim(), vehicleColor.trim())
                                    .filter { it.isNotEmpty() }
                                    .joinToString(" • ")
                                    .ifEmpty { "PKW" }
                                val formattedPhone = LocationAndPhotoHelper.formatDePhone(phoneLocal)
                                val req = CreateCaseRequest(
                                    streetAddress = incidentAddress,
                                    spotDescription = incidentSpot,
                                    bezirk = state.bezirk,
                                    reporterRole = state.reporterRole,
                                    reporterName = state.reporterName,
                                    reporterEmail = state.reporterEmail,
                                    reporterPhone = formattedPhone,
                                    sendCopyToReporter = sendCopyToReporter,
                                    licensePlate = licensePlate.uppercase(),
                                    vehicleModel = vehicleModel.trim(),
                                    vehicleColor = vehicleColor.trim(),
                                    vehicleDescription = combinedVehicle,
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
                                        vehicleDescription = combinedVehicle,
                                        streetAddress = incidentAddress,
                                        spotDescription = incidentSpot,
                                        bezirk = state.bezirk,
                                        reporterRoleLabel = state.reporterRole.label(state),
                                        reporterName = state.reporterName,
                                        reporterEmail = state.reporterEmail,
                                        reporterPhone = formattedPhone,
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
                text = state.t(
                    "Standort & Zeitstempel ✓ • ${LocationAndPhotoHelper.formatDeDateTime(evidence.capturedAtMillis)}",
                    "Location & timestamp ✓ • ${LocationAndPhotoHelper.formatDeDateTime(evidence.capturedAtMillis)}"
                ),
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

@Composable
private fun CompactEvidenceSlotCard(
    title: String,
    evidence: CapturedEvidence?,
    onCamera: () -> Unit,
    onGallery: () -> Unit,
    state: AppState,
    modifier: Modifier = Modifier
) {
    Column(
        modifier = modifier
            .clip(RoundedCornerShape(12.dp))
            .background(NavySurface)
            .border(
                1.dp,
                if (evidence != null) EmeraldGreen.copy(alpha = 0.45f) else Color.Transparent,
                RoundedCornerShape(12.dp)
            )
            .padding(10.dp),
        verticalArrangement = Arrangement.spacedBy(6.dp)
    ) {
        Text(
            title,
            color = Color.White,
            fontWeight = FontWeight.SemiBold,
            fontSize = 11.sp,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis
        )

        if (evidence != null) {
            Image(
                bitmap = evidence.bitmap.asImageBitmap(),
                contentDescription = title,
                contentScale = ContentScale.Crop,
                modifier = Modifier
                    .fillMaxWidth()
                    .height(82.dp)
                    .clip(RoundedCornerShape(8.dp))
            )
            Text(
                text = state.t("Standort & Zeit ✓", "Pinned & timed ✓"),
                color = EmeraldGreen,
                fontSize = 10.sp,
                fontWeight = FontWeight.Bold
            )
        }

        Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.fillMaxWidth()) {
            Button(
                onClick = onCamera,
                colors = ButtonDefaults.buttonColors(containerColor = AmberAccent, contentColor = Color.Black),
                modifier = Modifier.weight(1f).height(34.dp),
                contentPadding = androidx.compose.foundation.layout.PaddingValues(horizontal = 4.dp, vertical = 0.dp)
            ) {
                Text(state.t("Foto", "Cam"), fontSize = 11.sp, fontWeight = FontWeight.Bold, maxLines = 1)
            }
            OutlinedButton(
                onClick = onGallery,
                modifier = Modifier.weight(1f).height(34.dp),
                contentPadding = androidx.compose.foundation.layout.PaddingValues(horizontal = 4.dp, vertical = 0.dp)
            ) {
                Text(state.t("Galerie", "File"), fontSize = 11.sp, maxLines = 1)
            }
        }
    }
}

@SuppressLint("SetJavaScriptEnabled")
@Composable
private fun EmbeddedOsmMapPreview(
    lat: Double,
    lng: Double,
    modifier: Modifier = Modifier
) {
    val html = remember(lat, lng) {
        val zoom = 16
        val n = (1 shl zoom).toDouble()
        val xFloat = (lng + 180.0) / 360.0 * n
        val latRad = Math.toRadians(lat)
        val yFloat = (1.0 - ln(tan(latRad) + 1.0 / cos(latRad)) / PI) / 2.0 * n
        val tileX = floor(xFloat).toInt()
        val tileY = floor(yFloat).toInt()
        val offsetX = ((xFloat - tileX) * 256.0).toInt()
        val offsetY = ((yFloat - tileY) * 256.0).toInt()
        """
        <!DOCTYPE html>
        <html>
        <head>
          <meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"/>
          <style>
            html,body{margin:0;padding:0;width:100%;height:100%;overflow:hidden;background:#0b1120;}
            #wrap{position:relative;width:100%;height:100%;overflow:hidden;}
            #grid{position:absolute;width:768px;height:768px;left:calc(50% - ${256 + offsetX}px);top:calc(50% - ${256 + offsetY}px);display:grid;grid-template-columns:256px 256px 256px;}
            #grid img{width:256px;height:256px;display:block;filter:brightness(0.88) contrast(1.06);}
            #pin{position:absolute;left:50%;top:50%;transform:translate(-50%,-92%);z-index:5;pointer-events:none;filter:drop-shadow(0 3px 6px rgba(0,0,0,0.7));}
          </style>
        </head>
        <body>
          <div id="wrap">
            <div id="grid">
              <img src="https://tile.openstreetmap.org/$zoom/${tileX - 1}/${tileY - 1}.png"/>
              <img src="https://tile.openstreetmap.org/$zoom/$tileX/${tileY - 1}.png"/>
              <img src="https://tile.openstreetmap.org/$zoom/${tileX + 1}/${tileY - 1}.png"/>
              <img src="https://tile.openstreetmap.org/$zoom/${tileX - 1}/$tileY.png"/>
              <img src="https://tile.openstreetmap.org/$zoom/$tileX/$tileY.png"/>
              <img src="https://tile.openstreetmap.org/$zoom/${tileX + 1}/$tileY.png"/>
              <img src="https://tile.openstreetmap.org/$zoom/${tileX - 1}/${tileY + 1}.png"/>
              <img src="https://tile.openstreetmap.org/$zoom/$tileX/${tileY + 1}.png"/>
              <img src="https://tile.openstreetmap.org/$zoom/${tileX + 1}/${tileY + 1}.png"/>
            </div>
            <svg id="pin" width="34" height="44" viewBox="0 0 24 32" fill="none">
              <path d="M12 0C5.37 0 0 5.37 0 12c0 8.5 12 20 12 20s12-11.5 12-20c0-6.63-5.37-12-12-12z" fill="#F59E0B" stroke="#0F172A" stroke-width="2"/>
              <circle cx="12" cy="12" r="4.5" fill="#0F172A"/>
            </svg>
          </div>
        </body>
        </html>
        """.trimIndent()
    }

    AndroidView(
        factory = { ctx ->
            WebView(ctx).apply {
                settings.javaScriptEnabled = false
                settings.loadsImagesAutomatically = true
                settings.userAgentString = "SoSAbschleppBerlinApp/1.0"
                webViewClient = WebViewClient()
                setBackgroundColor(android.graphics.Color.parseColor("#0B1120"))
            }
        },
        update = { webView ->
            webView.loadDataWithBaseURL("https://tile.openstreetmap.org", html, "text/html", "UTF-8", null)
        },
        modifier = modifier
    )
}
