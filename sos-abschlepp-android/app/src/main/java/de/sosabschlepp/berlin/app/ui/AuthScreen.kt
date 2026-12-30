package de.sosabschlepp.berlin.app.ui

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowDropDown
import androidx.compose.material.icons.filled.Description
import androidx.compose.material.icons.filled.DirectionsCar
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Checkbox
import androidx.compose.material3.CheckboxDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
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
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import de.sosabschlepp.berlin.app.R
import de.sosabschlepp.berlin.app.model.AppLang
import de.sosabschlepp.berlin.app.model.BerlinBezirke
import de.sosabschlepp.berlin.app.model.RegisterAccountRequest
import de.sosabschlepp.berlin.app.model.ReporterRole
import de.sosabschlepp.berlin.app.network.APIClient
import de.sosabschlepp.berlin.app.state.AppState
import de.sosabschlepp.berlin.app.ui.theme.AmberAccent
import de.sosabschlepp.berlin.app.ui.theme.CrimsonRed
import de.sosabschlepp.berlin.app.ui.theme.EmeraldGreen
import de.sosabschlepp.berlin.app.ui.theme.NavyBg
import de.sosabschlepp.berlin.app.ui.theme.NavyCard
import de.sosabschlepp.berlin.app.ui.theme.TextMuted
import de.sosabschlepp.berlin.app.util.LocationAndPhotoHelper
import kotlinx.coroutines.launch

private enum class AuthMode { REGISTER, LOGIN }

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AuthScreen(state: AppState) {
    val scope = rememberCoroutineScope()
    var mode by remember { mutableStateOf(AuthMode.REGISTER) }
    var email by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var fullName by remember { mutableStateOf("") }
    var phone by remember { mutableStateOf("") }
    var role by remember { mutableStateOf(ReporterRole.EIGENTUEMER) }
    var streetAddress by remember { mutableStateOf("") }
    var spotDescription by remember { mutableStateOf("") }
    var bezirk by remember { mutableStateOf("Mitte") }
    var bezirkMenuOpen by remember { mutableStateOf(false) }
    var acceptedTerms by remember { mutableStateOf(false) }

    var showResetFlow by remember { mutableStateOf(false) }
    var resetCodeSent by remember { mutableStateOf(false) }
    var resetCode by remember { mutableStateOf("") }
    var resetNewPassword by remember { mutableStateOf("") }
    var resetStatusMsg by remember { mutableStateOf<String?>(null) }

    var loading by remember { mutableStateOf(false) }
    var errorMsg by remember { mutableStateOf<String?>(null) }
    var showSettings by remember { mutableStateOf(false) }
    var showLegal by remember { mutableStateOf(false) }
    var showDriverLookup by remember { mutableStateOf(false) }

    LaunchedEffect(Unit) {
        if (email.isEmpty()) email = state.reporterEmail
        if (fullName.isEmpty()) fullName = state.reporterName
        if (phone.isEmpty()) phone = LocationAndPhotoHelper.stripDePhonePrefix(state.reporterPhone)
        if (streetAddress.isEmpty()) streetAddress = state.streetAddress
        if (spotDescription.isEmpty()) spotDescription = state.spotDescription
    }

    Scaffold(
        containerColor = NavyBg,
        topBar = {
            TopAppBar(
                title = {
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        FilterChip(
                            selected = state.lang == AppLang.DE,
                            onClick = { state.updateLang(AppLang.DE) },
                            label = { Text("DE", fontWeight = FontWeight.Bold) },
                            colors = FilterChipDefaults.filterChipColors(
                                selectedContainerColor = AmberAccent,
                                selectedLabelColor = Color.Black
                            )
                        )
                        FilterChip(
                            selected = state.lang == AppLang.EN,
                            onClick = { state.updateLang(AppLang.EN) },
                            label = { Text("EN", fontWeight = FontWeight.Bold) },
                            colors = FilterChipDefaults.filterChipColors(
                                selectedContainerColor = AmberAccent,
                                selectedLabelColor = Color.Black
                            )
                        )
                    }
                },
                actions = {
                    IconButton(onClick = { showSettings = true }) {
                        Icon(Icons.Filled.Settings, contentDescription = "Settings", tint = AmberAccent)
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
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            // Logo Banner
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(18.dp))
                    .background(NavyCard)
                    .padding(14.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Image(
                    painter = painterResource(R.drawable.sos_logo),
                    contentDescription = "SoS Abschlepp Logo",
                    contentScale = ContentScale.Fit,
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(145.dp)
                        .clip(RoundedCornerShape(12.dp))
                        .background(Color.Black)
                        .border(1.dp, AmberAccent.copy(alpha = 0.35f), RoundedCornerShape(12.dp))
                )
                Text(
                    text = state.t(
                        "Bitte melden Sie sich an oder registrieren Sie sich einmalig, damit Ihre § 398 BGB Abtretungs-PDFs und Einsatz-Updates Ihrem Konto zugeordnet werden.",
                        "Please sign in or register once so your § 398 BGB PDF contracts and dispatch updates are securely linked to your account."
                    ),
                    color = TextMuted,
                    fontSize = 12.sp,
                    lineHeight = 17.sp
                )
            }

            // Mode Picker: Left = Anmelden, Right = Registrieren
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                FilterChip(
                    selected = mode == AuthMode.LOGIN,
                    onClick = { mode = AuthMode.LOGIN; errorMsg = null },
                    label = {
                        Box(modifier = Modifier.fillMaxWidth(), contentAlignment = Alignment.Center) {
                            Text(
                                state.t("Anmelden", "Sign In"),
                                maxLines = 1,
                                softWrap = false,
                                overflow = TextOverflow.Ellipsis,
                                fontWeight = FontWeight.Bold
                            )
                        }
                    },
                    modifier = Modifier.weight(1f),
                    colors = FilterChipDefaults.filterChipColors(
                        selectedContainerColor = AmberAccent,
                        selectedLabelColor = Color.Black
                    )
                )
                FilterChip(
                    selected = mode == AuthMode.REGISTER,
                    onClick = { mode = AuthMode.REGISTER; errorMsg = null },
                    label = {
                        Box(modifier = Modifier.fillMaxWidth(), contentAlignment = Alignment.Center) {
                            Text(
                                state.t("Registrieren", "Register"),
                                maxLines = 1,
                                softWrap = false,
                                overflow = TextOverflow.Ellipsis,
                                fontWeight = FontWeight.Bold
                            )
                        }
                    },
                    modifier = Modifier.weight(1f),
                    colors = FilterChipDefaults.filterChipColors(
                        selectedContainerColor = AmberAccent,
                        selectedLabelColor = Color.Black
                    )
                )
            }

            if (mode == AuthMode.REGISTER) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(18.dp))
                        .background(NavyCard)
                        .padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Text(
                        state.t("Neues Konto registrieren", "Register New Account"),
                        color = Color.White,
                        fontSize = 18.sp,
                        fontWeight = FontWeight.Bold
                    )

                    Text(
                        state.t("Ihr Status / Besitzrecht *", "Your Status / Authorization *"),
                        color = TextMuted,
                        fontSize = 12.sp,
                        fontWeight = FontWeight.SemiBold
                    )
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        ReporterRole.entries.forEach { r ->
                            val selected = role == r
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
                                    .clickable { role = r }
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
                        value = fullName,
                        onValueChange = { fullName = it },
                        label = { Text(state.t("Vollständiger Name *", "Full Name *")) },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = email,
                        onValueChange = { email = it },
                        label = { Text(state.t("E-Mail-Adresse *", "Email Address *")) },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email),
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = phone,
                        onValueChange = { phone = LocationAndPhotoHelper.stripDePhonePrefix(it) },
                        label = { Text(state.t("Handynummer *", "Mobile Number *")) },
                        prefix = {
                            Text(
                                "+49 ",
                                color = AmberAccent,
                                fontWeight = FontWeight.Bold
                            )
                        },
                        placeholder = { Text("176 1234567") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone),
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = password,
                        onValueChange = { password = it },
                        label = { Text(state.t("Passwort (min. 6 Zeichen) *", "Password (min. 6 chars) *")) },
                        visualTransformation = PasswordVisualTransformation(),
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = streetAddress,
                        onValueChange = { streetAddress = it },
                        label = { Text(state.t("Wohnadresse (Straße & Hausnr.) *", "Home Address (Street & No.) *")) },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = spotDescription,
                        onValueChange = { spotDescription = it },
                        label = { Text(state.t("Wohnort / PLZ (z. B. 10627 Berlin) *", "City / ZIP (e.g. 10627 Berlin) *")) },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )

                    Box(modifier = Modifier.fillMaxWidth()) {
                        OutlinedTextField(
                            value = "Berlin — $bezirk",
                            onValueChange = {},
                            readOnly = true,
                            label = { Text(state.t("Bezirk", "District")) },
                            trailingIcon = {
                                Icon(Icons.Filled.ArrowDropDown, contentDescription = null)
                            },
                            modifier = Modifier
                                .fillMaxWidth()
                                .clickable { bezirkMenuOpen = true }
                        )
                        Box(
                            modifier = Modifier
                                .matchParentSize()
                                .clickable { bezirkMenuOpen = true }
                        )
                        DropdownMenu(
                            expanded = bezirkMenuOpen,
                            onDismissRequest = { bezirkMenuOpen = false }
                        ) {
                            BerlinBezirke.all.forEach { b ->
                                DropdownMenuItem(
                                    text = { Text("Berlin — $b") },
                                    onClick = {
                                        bezirk = b
                                        bezirkMenuOpen = false
                                    }
                                )
                            }
                        }
                    }

                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        modifier = Modifier
                            .fillMaxWidth()
                            .clickable { acceptedTerms = !acceptedTerms }
                    ) {
                        Checkbox(
                            checked = acceptedTerms,
                            onCheckedChange = { acceptedTerms = it },
                            colors = CheckboxDefaults.colors(checkedColor = AmberAccent)
                        )
                        Text(
                            text = state.t(
                                "Ich akzeptiere die AGB & Datenschutzhinweise (DSGVO) und bestätige meine Berechtigung für den angegebenen Stellplatz.",
                                "I accept the Terms (AGB) & Privacy Policy (GDPR) and confirm authorization for the registered space."
                            ),
                            fontSize = 12.sp,
                            color = Color.White
                        )
                    }

                    TextButton(onClick = { showLegal = true }) {
                        Icon(Icons.Filled.Description, contentDescription = null, tint = AmberAccent)
                        Text("  " + state.t("AGB & Datenschutz lesen", "Read Terms & Privacy"), color = AmberAccent)
                    }

                    errorMsg?.let { Text(it, color = CrimsonRed, fontSize = 12.sp) }

                    Button(
                        onClick = {
                            scope.launch {
                                errorMsg = null
                                if (fullName.isBlank() || email.isBlank() || phone.isBlank() ||
                                    password.length < 6 || streetAddress.isBlank() || spotDescription.isBlank()
                                ) {
                                    errorMsg = state.t(
                                        "Bitte alle Pflichtfelder ausfüllen (Passwort min. 6 Zeichen).",
                                        "Please fill all required fields (password min. 6 chars)."
                                    )
                                    return@launch
                                }
                                if (!acceptedTerms) {
                                    errorMsg = state.t(
                                        "Bitte AGB & Datenschutz akzeptieren.",
                                        "Please accept Terms & Privacy."
                                    )
                                    return@launch
                                }

                                loading = true
                                runCatching {
                                    APIClient(state.serverBaseUrl).registerAccount(
                                        RegisterAccountRequest(
                                            email = email.trim(),
                                            password = password,
                                            reporterName = fullName.trim(),
                                            reporterPhone = LocationAndPhotoHelper.formatDePhone(phone),
                                            reporterRole = role,
                                            streetAddress = streetAddress.trim(),
                                            spotDescription = spotDescription.trim(),
                                            bezirk = bezirk
                                        )
                                    )
                                }.onSuccess { acc ->
                                    state.applyAuthenticatedAccount(acc)
                                }.onFailure { err ->
                                    errorMsg = err.localizedMessage ?: "Fehler"
                                }
                                loading = false
                            }
                        },
                        enabled = !loading,
                        colors = ButtonDefaults.buttonColors(containerColor = AmberAccent, contentColor = Color.Black),
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(50.dp),
                        shape = RoundedCornerShape(14.dp)
                    ) {
                        if (loading) {
                            CircularProgressIndicator(color = Color.Black, strokeWidth = 2.dp)
                        } else {
                            Text(
                                state.t("Registrieren & Anmelden", "Register & Sign In"),
                                fontWeight = FontWeight.Bold
                            )
                        }
                    }
                }
            } else {
                // LOGIN + FORGOT PASSWORD CARD
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(18.dp))
                        .background(NavyCard)
                        .padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    Text(
                        state.t("Mit bestehendem Konto anmelden", "Sign In to Your Account"),
                        color = Color.White,
                        fontSize = 18.sp,
                        fontWeight = FontWeight.Bold
                    )

                    OutlinedTextField(
                        value = email,
                        onValueChange = { email = it },
                        label = { Text(state.t("E-Mail-Adresse *", "Email Address *")) },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email),
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )

                    if (!showResetFlow) {
                        OutlinedTextField(
                            value = password,
                            onValueChange = { password = it },
                            label = { Text(state.t("Passwort *", "Password *")) },
                            visualTransformation = PasswordVisualTransformation(),
                            singleLine = true,
                            modifier = Modifier.fillMaxWidth()
                        )
                        TextButton(onClick = {
                            errorMsg = null
                            resetStatusMsg = null
                            showResetFlow = true
                        }) {
                            Text(state.t("Passwort vergessen?", "Forgot password?"), color = AmberAccent)
                        }

                        errorMsg?.let { Text(it, color = CrimsonRed, fontSize = 12.sp) }

                        Button(
                            onClick = {
                                scope.launch {
                                    errorMsg = null
                                    if (email.isBlank() || password.isEmpty()) {
                                        errorMsg = state.t("Bitte E-Mail und Passwort eingeben.", "Please enter email and password.")
                                        return@launch
                                    }
                                    loading = true
                                    runCatching {
                                        APIClient(state.serverBaseUrl).loginAccount(email.trim(), password)
                                    }.onSuccess { acc ->
                                        state.applyAuthenticatedAccount(acc)
                                    }.onFailure { err ->
                                        errorMsg = err.localizedMessage ?: "Fehler"
                                    }
                                    loading = false
                                }
                            },
                            enabled = !loading,
                            colors = ButtonDefaults.buttonColors(containerColor = AmberAccent, contentColor = Color.Black),
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(50.dp),
                            shape = RoundedCornerShape(14.dp)
                        ) {
                            if (loading) {
                                CircularProgressIndicator(color = Color.Black, strokeWidth = 2.dp)
                            } else {
                                Text(state.t("Anmelden", "Sign In"), fontWeight = FontWeight.Bold)
                            }
                        }
                    } else {
                        Text(
                            state.t(
                                "Passwort zurücksetzen (6-stelliger E-Mail-Code)",
                                "Reset Password (6-digit email code)"
                            ),
                            color = AmberAccent,
                            fontSize = 13.sp,
                            fontWeight = FontWeight.Bold
                        )

                        if (resetCodeSent) {
                            OutlinedTextField(
                                value = resetCode,
                                onValueChange = { resetCode = it },
                                label = { Text(state.t("6-stelliger Reset-Code *", "6-digit Reset Code *")) },
                                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                                singleLine = true,
                                modifier = Modifier.fillMaxWidth()
                            )
                            OutlinedTextField(
                                value = resetNewPassword,
                                onValueChange = { resetNewPassword = it },
                                label = { Text(state.t("Neues Passwort (min. 6 Zeichen) *", "New Password (min. 6 chars) *")) },
                                visualTransformation = PasswordVisualTransformation(),
                                singleLine = true,
                                modifier = Modifier.fillMaxWidth()
                            )
                        }

                        resetStatusMsg?.let { Text(it, color = EmeraldGreen, fontSize = 12.sp) }
                        errorMsg?.let { Text(it, color = CrimsonRed, fontSize = 12.sp) }

                        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                            OutlinedButton(
                                onClick = {
                                    showResetFlow = false
                                    resetCodeSent = false
                                    resetStatusMsg = null
                                    errorMsg = null
                                }
                            ) {
                                Text(state.t("Zurück", "Back"))
                            }

                            Button(
                                onClick = {
                                    scope.launch {
                                        errorMsg = null
                                        loading = true
                                        if (!resetCodeSent) {
                                            runCatching {
                                                APIClient(state.serverBaseUrl).requestPasswordReset(email.trim())
                                            }.onSuccess { msg ->
                                                resetCodeSent = true
                                                resetStatusMsg = msg
                                            }.onFailure { err ->
                                                errorMsg = err.localizedMessage ?: "Fehler"
                                            }
                                        } else {
                                            runCatching {
                                                APIClient(state.serverBaseUrl).confirmPasswordReset(
                                                    email.trim(),
                                                    resetCode.trim(),
                                                    resetNewPassword
                                                )
                                            }.onSuccess { acc ->
                                                state.applyAuthenticatedAccount(acc)
                                            }.onFailure { err ->
                                                errorMsg = err.localizedMessage ?: "Fehler"
                                            }
                                        }
                                        loading = false
                                    }
                                },
                                enabled = !loading,
                                colors = ButtonDefaults.buttonColors(containerColor = AmberAccent, contentColor = Color.Black),
                                modifier = Modifier.weight(1f)
                            ) {
                                Text(
                                    if (resetCodeSent) state.t("Neues Passwort speichern", "Save New Password")
                                    else state.t("Reset-Code per E-Mail senden", "Send Reset Code via Email"),
                                    fontWeight = FontWeight.Bold
                                )
                            }
                        }
                    }
                }
            }

            OutlinedButton(
                onClick = { showDriverLookup = true },
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(12.dp)
            ) {
                Icon(Icons.Filled.DirectionsCar, contentDescription = null)
                Text(
                    "  " + state.t(
                        "Auto abgeschleppt? Zur Fahrzeug-Abfrage",
                        "Car towed? Open Driver Lookup"
                    ),
                    fontSize = 12.sp
                )
            }
        }
    }

    if (showSettings) {
        SettingsDialog(state = state, onDismiss = { showSettings = false })
    }
    if (showLegal) {
        LegalDialog(state = state, onDismiss = { showLegal = false })
    }
    if (showDriverLookup) {
        Dialog(
            onDismissRequest = { showDriverLookup = false },
            properties = DialogProperties(usePlatformDefaultWidth = false)
        ) {
            LookupScreen(state = state, onCloseDialog = { showDriverLookup = false })
        }
    }
}
