package de.sosabschlepp.berlin.app.ui

import android.content.Intent
import android.net.Uri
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
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Call
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Gavel
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.Search
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Checkbox
import androidx.compose.material3.CheckboxDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.TextRange
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.TextFieldValue
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import de.sosabschlepp.berlin.app.model.ObjectionRequest
import de.sosabschlepp.berlin.app.model.YardInfoResponse
import de.sosabschlepp.berlin.app.network.APIClient
import de.sosabschlepp.berlin.app.state.AppState
import de.sosabschlepp.berlin.app.ui.theme.AmberAccent
import de.sosabschlepp.berlin.app.ui.theme.CrimsonRed
import de.sosabschlepp.berlin.app.ui.theme.EmeraldGreen
import de.sosabschlepp.berlin.app.ui.theme.EuBlue
import de.sosabschlepp.berlin.app.ui.theme.NavyBg
import de.sosabschlepp.berlin.app.ui.theme.NavyCard
import de.sosabschlepp.berlin.app.ui.theme.TextMuted
import de.sosabschlepp.berlin.app.util.LocationAndPhotoHelper
import kotlinx.coroutines.launch

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun LookupScreen(
    state: AppState,
    onCloseDialog: (() -> Unit)? = null
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()

    var isForeignPlate by remember { mutableStateOf(false) }
    var queryField by remember { mutableStateOf(TextFieldValue("")) }
    val query = queryField.text
    var ort by remember { mutableStateOf("Berlin") }
    var authorizedInterest by remember { mutableStateOf(false) }

    var info by remember { mutableStateOf<YardInfoResponse?>(null) }
    var searching by remember { mutableStateOf(false) }
    var lookupError by remember { mutableStateOf<String?>(null) }
    var showObjection by remember { mutableStateOf(false) }

    var driverName by remember { mutableStateOf("") }
    var driverEmail by remember { mutableStateOf("") }
    var driverPhone by remember { mutableStateOf("") }
    var objectionReason by remember { mutableStateOf("") }
    var objectionSending by remember { mutableStateOf(false) }
    var objectionResult by remember { mutableStateOf<String?>(null) }

    LaunchedEffect(Unit) {
        if (info == null) {
            runCatching { APIClient(state.serverBaseUrl).fetchYardInfo() }
                .onSuccess { info = it }
        }
    }

    Scaffold(
        containerColor = NavyBg,
        topBar = {
            TopAppBar(
                title = { Text(state.t("Fahrzeug-Abfrage", "Vehicle Lookup"), fontWeight = FontWeight.Bold) },
                actions = {
                    if (onCloseDialog != null) {
                        IconButton(onClick = onCloseDialog) {
                            Icon(Icons.Filled.Close, contentDescription = "Close", tint = AmberAccent)
                        }
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = NavyBg)
            )
        }
    ) { padding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .verticalScroll(rememberScrollState())
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            // Search Card
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(16.dp))
                    .background(NavyCard)
                    .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Text(
                    state.t("Auto abgeschleppt? Freischalten", "Car towed? Check status"),
                    color = AmberAccent,
                    fontWeight = FontWeight.Bold,
                    fontSize = 16.sp
                )
                Text(
                    state.t(
                        "Prüfen Sie per KFZ-Kennzeichen oder Vorgangs-ID, ob und wohin ein Fahrzeug umgesetzt wurde.",
                        "Check by license plate or Case ID whether and where a vehicle was relocated."
                    ),
                    color = TextMuted,
                    fontSize = 12.sp
                )

                Text(
                    "KFZ-Kennzeichen *",
                    color = Color.White,
                    fontSize = 12.sp,
                    fontWeight = FontWeight.SemiBold
                )

                // EU License Plate Bar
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
                        value = queryField,
                        onValueChange = { next ->
                            lookupError = null
                            val formatted = if (isForeignPlate) {
                                next.text.uppercase()
                            } else {
                                LocationAndPhotoHelper.formatGermanPlateInput(next.text, queryField.text)
                            }
                            queryField = TextFieldValue(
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
                                if (query.isEmpty()) {
                                    Text(
                                        if (isForeignPlate) "W-12345X / BER-2026-DEMO" else "B-SOS-2026",
                                        color = Color(0xFF94A3B8),
                                        fontSize = 18.sp,
                                        fontWeight = FontWeight.Bold,
                                        fontFamily = FontFamily.Monospace
                                    )
                                }
                                inner()
                            }
                        },
                        modifier = Modifier.weight(1f)
                    )
                }

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    TextButton(onClick = {
                        isForeignPlate = !isForeignPlate
                        queryField = TextFieldValue("")
                        lookupError = null
                    }) {
                        Icon(Icons.Filled.Refresh, contentDescription = null, tint = AmberAccent)
                        Text(
                            " " + if (isForeignPlate) {
                                state.t("Deutsches (D)", "German (D)")
                            } else {
                                state.t("Ausländisches (INT)", "Foreign (INT)")
                            },
                            color = AmberAccent,
                            fontSize = 12.sp
                        )
                    }

                    TextButton(onClick = {
                        isForeignPlate = false
                        queryField = TextFieldValue("B-SOS-2026", TextRange(10))
                        ort = "Berlin"
                        authorizedInterest = true
                    }) {
                        Text(
                            state.t("Demo (B-SOS-2026)", "Try demo (B-SOS-2026)"),
                            color = TextMuted,
                            fontSize = 12.sp
                        )
                    }
                }

                OutlinedTextField(
                    value = ort,
                    onValueChange = { ort = it },
                    label = { Text(state.t("Ort des Fahrzeugs *", "City / District *")) },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )

                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable { authorizedInterest = !authorizedInterest }
                ) {
                    Checkbox(
                        checked = authorizedInterest,
                        onCheckedChange = { authorizedInterest = it },
                        colors = CheckboxDefaults.colors(checkedColor = AmberAccent)
                    )
                    Text(
                        state.t(
                            "Ich bestätige, dass ich Halter, berechtigter Fahrer oder anderweitig zur Abfrage berechtigt bin.",
                            "I confirm I am the owner, authorized driver, or otherwise legally authorized to inquire."
                        ),
                        color = Color.White,
                        fontSize = 11.sp
                    )
                }

                lookupError?.let { Text(it, color = CrimsonRed, fontSize = 12.sp) }

                Button(
                    onClick = {
                        scope.launch {
                            lookupError = null
                            if (query.isBlank() || ort.isBlank()) {
                                lookupError = state.t(
                                    "Bitte Kennzeichen und Ort eingeben.",
                                    "Please enter license plate and city."
                                )
                                return@launch
                            }
                            if (!authorizedInterest) {
                                lookupError = state.t(
                                    "Bitte berechtigtes Interesse bestätigen.",
                                    "Please confirm legal interest."
                                )
                                return@launch
                            }
                            searching = true
                            runCatching {
                                APIClient(state.serverBaseUrl).fetchYardInfo(query, ort)
                            }.onSuccess { res ->
                                info = res
                            }.onFailure { err ->
                                lookupError = err.localizedMessage ?: "Fehler"
                            }
                            searching = false
                        }
                    },
                    enabled = !searching,
                    colors = ButtonDefaults.buttonColors(containerColor = AmberAccent, contentColor = Color.Black),
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(48.dp),
                    shape = RoundedCornerShape(12.dp)
                ) {
                    if (searching) {
                        CircularProgressIndicator(color = Color.Black, strokeWidth = 2.dp)
                    } else {
                        Icon(Icons.Filled.Search, contentDescription = null)
                        Text("  " + state.t("STATUS ABFRAGEN", "CHECK STATUS"), fontWeight = FontWeight.ExtraBold)
                    }
                }
            }

            // Result Card
            info?.let { res ->
                if (res.found == true) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(14.dp))
                            .background(EmeraldGreen.copy(alpha = 0.14f))
                            .border(1.dp, EmeraldGreen.copy(alpha = 0.4f), RoundedCornerShape(14.dp))
                            .padding(14.dp),
                        verticalArrangement = Arrangement.spacedBy(4.dp)
                    ) {
                        Text(
                            state.t("Fahrzeug gefunden", "Vehicle Found"),
                            color = EmeraldGreen,
                            fontWeight = FontWeight.Bold,
                            fontSize = 14.sp
                        )
                        Text(
                            "${res.licensePlate ?: query} • ${res.caseNumber ?: ""}",
                            color = Color.White,
                            fontFamily = FontFamily.Monospace,
                            fontWeight = FontWeight.Bold
                        )
                        res.statusLabelDe?.let { Text("Status: $it", color = Color.White, fontSize = 13.sp) }
                        res.towedFromAddress?.let {
                            Text("Abgeschleppt von: $it", color = TextMuted, fontSize = 12.sp)
                        }
                    }
                } else if (res.found == false && query.isNotBlank()) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(14.dp))
                            .background(NavyCard)
                            .padding(14.dp)
                    ) {
                        Text(
                            state.t(
                                "Kein aktiver Vorgang zu \"$query\" gefunden. Nutzen Sie bei Unsicherheit bitte die 24/7 Hotline unten.",
                                "No active case found for \"$query\". If unsure, please call our 24/7 hotline below."
                            ),
                            color = TextMuted,
                            fontSize = 12.sp
                        )
                    }
                }

                // Yard & Pricing Card
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(16.dp))
                        .background(NavyCard)
                        .padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Text(res.yardName, color = AmberAccent, fontWeight = FontWeight.Bold, fontSize = 15.sp)
                    Text(res.yardAddress, color = Color.White, fontSize = 13.sp)
                    Text(res.yardHours, color = TextMuted, fontSize = 12.sp)
                    Text(
                        state.t(
                            "Richtwerte: PKW ab ${res.baseFeeEur ?: 265} € • Verwahrung ${res.dailyStorageEur ?: 22} €/Tag • Nacht/WE +45 €",
                            "Standard rates: Tow from €${res.baseFeeEur ?: 265} • Storage €${res.dailyStorageEur ?: 22}/day • Night/Wknd +€45"
                        ),
                        color = TextMuted,
                        fontSize = 12.sp
                    )
                    Button(
                        onClick = {
                            val telUri = Uri.parse("tel:${res.yardPhone.replace(" ", "")}")
                            context.startActivity(Intent(Intent.ACTION_DIAL, telUri))
                        },
                        colors = ButtonDefaults.buttonColors(containerColor = EmeraldGreen, contentColor = Color.Black),
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(12.dp)
                    ) {
                        Icon(Icons.Filled.Call, contentDescription = null)
                        Text("  24/7 Hotline: ${res.yardPhone}", fontWeight = FontWeight.Bold)
                    }
                }
            }

            // Objection / Widerspruch Dialog trigger
            OutlinedButton(
                onClick = { showObjection = true },
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(12.dp)
            ) {
                Icon(Icons.Filled.Gavel, contentDescription = null, tint = AmberAccent)
                Text(
                    "  " + state.t("Widerspruch / Beschwerde einreichen", "Submit Driver Objection"),
                    color = AmberAccent,
                    fontWeight = FontWeight.Bold,
                    fontSize = 13.sp
                )
            }
        }
    }

    if (showObjection) {
        Dialog(onDismissRequest = { showObjection = false }) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(18.dp))
                    .background(NavyCard)
                    .border(1.dp, AmberAccent.copy(alpha = 0.45f), RoundedCornerShape(18.dp))
                    .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        state.t("Widerspruch zum Abschleppvorgang", "Towing Objection"),
                        color = AmberAccent,
                        fontWeight = FontWeight.Bold,
                        fontSize = 15.sp
                    )
                    IconButton(onClick = { showObjection = false }) {
                        Icon(Icons.Filled.Close, contentDescription = "Close", tint = TextMuted)
                    }
                }
                OutlinedTextField(
                    value = driverName,
                    onValueChange = { driverName = it },
                    label = { Text(state.t("Ihr Name *", "Your Name *")) },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = driverEmail,
                    onValueChange = { driverEmail = it },
                    label = { Text(state.t("Ihre E-Mail *", "Your Email *")) },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email),
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = driverPhone,
                    onValueChange = { driverPhone = LocationAndPhotoHelper.stripDePhonePrefix(it) },
                    label = { Text(state.t("Telefon", "Phone")) },
                    prefix = {
                        Text("+49 ", color = AmberAccent, fontWeight = FontWeight.Bold)
                    },
                    placeholder = { Text("176 1234567") },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone),
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = objectionReason,
                    onValueChange = { objectionReason = it },
                    label = { Text(state.t("Begründung *", "Reason *")) },
                    minLines = 3,
                    modifier = Modifier.fillMaxWidth()
                )

                objectionResult?.let { msg ->
                    Text(msg, color = EmeraldGreen, fontSize = 12.sp)
                }

                Button(
                    onClick = {
                        scope.launch {
                            objectionSending = true
                            objectionResult = null
                            runCatching {
                                APIClient(state.serverBaseUrl).submitObjection(
                                    ObjectionRequest(
                                        caseNumberOrPlate = query.ifBlank { "UNBEKANNT" },
                                        driverName = driverName.trim(),
                                        driverEmail = driverEmail.trim(),
                                        driverPhone = LocationAndPhotoHelper.formatDePhone(driverPhone),
                                        reason = objectionReason.trim()
                                    )
                                )
                            }.onSuccess { res ->
                                objectionResult = "${res.objectionId}: ${res.message}"
                                objectionReason = ""
                            }.onFailure { err ->
                                objectionResult = err.localizedMessage ?: "Fehler"
                            }
                            objectionSending = false
                        }
                    },
                    enabled = !objectionSending && driverName.isNotBlank() && driverEmail.isNotBlank() && objectionReason.isNotBlank(),
                    colors = ButtonDefaults.buttonColors(containerColor = AmberAccent, contentColor = Color.Black),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text(
                        if (objectionSending) state.t("Sende...", "Sending...")
                        else state.t("Widerspruch absenden", "Submit Objection"),
                        fontWeight = FontWeight.Bold
                    )
                }
            }
        }
    }
}
