package de.sosabschlepp.berlin.app.ui

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowDropDown
import androidx.compose.material.icons.filled.Description
import androidx.compose.material.icons.filled.LocalShipping
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.filled.Visibility
import androidx.compose.material.icons.filled.VisibilityOff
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
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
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
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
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

private enum class AuthMode { LOGIN, REGISTER }

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AuthScreen(state: AppState) {
    val scope = rememberCoroutineScope()
    var mode by remember { mutableStateOf(AuthMode.LOGIN) }
    var email by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var passwordVisible by remember { mutableStateOf(false) }
    var stayLoggedIn by remember { mutableStateOf(true) }

    var fullName by remember { mutableStateOf("") }
    var phone by remember { mutableStateOf("+49 ") }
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
    var activeLegalTab by remember { mutableStateOf<LegalTab?>(null) }

    LaunchedEffect(Unit) {
        if (email.isEmpty()) email = state.reporterEmail
        if (fullName.isEmpty()) fullName = state.reporterName
        if (state.reporterPhone.isNotBlank()) phone = state.reporterPhone
        if (streetAddress.isEmpty()) streetAddress = state.streetAddress
        if (spotDescription.isEmpty()) spotDescription = state.spotDescription
    }

    val fieldColors = OutlinedTextFieldDefaults.colors(
        focusedBorderColor = AmberAccent,
        unfocusedBorderColor = Color(0xFF475569),
        focusedLabelColor = AmberAccent,
        unfocusedLabelColor = TextMuted,
        cursorColor = AmberAccent
    )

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
        },
        bottomBar = {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(NavyCard)
                    .navigationBarsPadding()
            ) {
                HorizontalDivider(thickness = 1.dp, color = AmberAccent.copy(alpha = 0.45f))
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 12.dp, vertical = 12.dp),
                    horizontalArrangement = Arrangement.SpaceEvenly,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    listOf(
                        LegalTab.IMPRESSUM to state.t("Impressum", "Legal Notice"),
                        LegalTab.DATENSCHUTZ to state.t("Datenschutz", "Privacy"),
                        LegalTab.AGB to state.t("AGB", "Terms"),
                        LegalTab.KONTAKT to state.t("Kontakt", "Contact")
                    ).forEach { (tab, label) ->
                        Text(
                            text = label,
                            color = Color.White,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Medium,
                            maxLines = 1,
                            softWrap = false,
                            overflow = TextOverflow.Ellipsis,
                            modifier = Modifier
                                .clip(RoundedCornerShape(6.dp))
                                .clickable { activeLegalTab = tab }
                                .padding(horizontal = 6.dp, vertical = 4.dp)
                        )
                    }
                }
            }
        }
    ) { padding ->
        BoxWithConstraints(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .imePadding()
        ) {
            val minViewportHeight = maxHeight
            val logoBlock: @Composable () -> Unit = {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(vertical = 8.dp)
                        .clip(RoundedCornerShape(14.dp))
                        .background(Color.Black)
                        .border(1.dp, AmberAccent.copy(alpha = 0.25f), RoundedCornerShape(14.dp))
                        .padding(vertical = 8.dp, horizontal = 12.dp),
                    contentAlignment = Alignment.Center
                ) {
                    Image(
                        painter = painterResource(R.drawable.sos_logo),
                        contentDescription = "SOS Abschlepp Logo",
                        contentScale = ContentScale.Fit,
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(128.dp)
                    )
                }
            }
            val taglineAndBarBlock: @Composable () -> Unit = {
                Column(
                    modifier = Modifier.fillMaxWidth(),
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Box(
                        modifier = Modifier.fillMaxWidth(),
                        contentAlignment = Alignment.Center
                    ) {
                        Text(
                            text = state.t(
                                "Falschparker kostenlos abschleppen lassen",
                                "Have illegal parkers towed for free"
                            ),
                            color = AmberAccent,
                            fontSize = 14.sp,
                            fontWeight = FontWeight.Bold
                        )
                    }
                    val barTitle = when {
                        showResetFlow -> state.t("Passwort zurücksetzen", "Reset Password")
                        mode == AuthMode.LOGIN -> state.t("Login", "Login")
                        else -> state.t("Registrieren", "Register")
                    }
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(12.dp))
                            .background(AmberAccent)
                            .padding(horizontal = 16.dp, vertical = 11.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Text(
                            text = barTitle,
                            color = Color.Black,
                            fontSize = 18.sp,
                            fontWeight = FontWeight.ExtraBold
                        )
                        Icon(
                            imageVector = Icons.Filled.LocalShipping,
                            contentDescription = null,
                            tint = Color.Black.copy(alpha = 0.78f),
                            modifier = Modifier.size(22.dp)
                        )
                    }
                }
            }

            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .verticalScroll(rememberScrollState())
            ) {
                if (mode == AuthMode.LOGIN) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .heightIn(min = minViewportHeight)
                            .padding(horizontal = 20.dp, vertical = 10.dp),
                        verticalArrangement = Arrangement.SpaceBetween
                    ) {
                        Spacer(Modifier.height(2.dp))
                        logoBlock()
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(vertical = 8.dp),
                            verticalArrangement = Arrangement.spacedBy(12.dp)
                        ) {
                            taglineAndBarBlock()
                Column(
                    modifier = Modifier.fillMaxWidth(),
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    OutlinedTextField(
                        value = email,
                        onValueChange = { email = it },
                        label = { Text(state.t("E-Mail-Adresse", "Email Address")) },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email),
                        singleLine = true,
                        colors = fieldColors,
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.fillMaxWidth()
                    )

                    if (!showResetFlow) {
                        OutlinedTextField(
                            value = password,
                            onValueChange = { password = it },
                            label = { Text(state.t("Passwort", "Password")) },
                            visualTransformation = if (passwordVisible) VisualTransformation.None else PasswordVisualTransformation(),
                            trailingIcon = {
                                IconButton(onClick = { passwordVisible = !passwordVisible }) {
                                    Icon(
                                        imageVector = if (passwordVisible) Icons.Filled.VisibilityOff else Icons.Filled.Visibility,
                                        contentDescription = state.t("Passwort anzeigen", "Toggle password visibility"),
                                        tint = TextMuted
                                    )
                                }
                            },
                            singleLine = true,
                            colors = fieldColors,
                            shape = RoundedCornerShape(12.dp),
                            modifier = Modifier.fillMaxWidth()
                        )

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.End
                        ) {
                            Text(
                                text = state.t("Passwort vergessen?", "Forgot password?"),
                                color = AmberAccent,
                                fontSize = 12.sp,
                                fontWeight = FontWeight.Medium,
                                modifier = Modifier
                                    .clip(RoundedCornerShape(6.dp))
                                    .clickable {
                                        errorMsg = null
                                        resetStatusMsg = null
                                        showResetFlow = true
                                    }
                                    .padding(horizontal = 4.dp, vertical = 2.dp)
                            )
                        }

                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            modifier = Modifier
                                .fillMaxWidth()
                                .clickable { stayLoggedIn = !stayLoggedIn }
                        ) {
                            Checkbox(
                                checked = stayLoggedIn,
                                onCheckedChange = { stayLoggedIn = it },
                                colors = CheckboxDefaults.colors(
                                    checkedColor = AmberAccent,
                                    checkmarkColor = Color.Black,
                                    uncheckedColor = TextMuted
                                )
                            )
                            Text(
                                text = state.t("Angemeldet bleiben", "Stay signed in"),
                                color = Color.White,
                                fontSize = 14.sp
                            )
                        }

                        errorMsg?.let {
                            Text(it, color = CrimsonRed, fontSize = 12.sp)
                        }

                        Spacer(Modifier.height(4.dp))

                        Box(
                            modifier = Modifier.fillMaxWidth(),
                            contentAlignment = Alignment.Center
                        ) {
                            Button(
                                onClick = {
                                    scope.launch {
                                        errorMsg = null
                                        if (email.isBlank() || password.isEmpty()) {
                                            errorMsg = state.t(
                                                "Bitte E-Mail und Passwort eingeben.",
                                                "Please enter email and password."
                                            )
                                            return@launch
                                        }
                                        loading = true
                                        runCatching {
                                            APIClient(state.serverBaseUrl).loginAccount(email.trim(), password)
                                        }.onSuccess { acc ->
                                            state.applyAuthenticatedAccount(acc, stayLoggedIn = stayLoggedIn)
                                        }.onFailure { err ->
                                            errorMsg = err.localizedMessage ?: "Fehler"
                                        }
                                        loading = false
                                    }
                                },
                                enabled = !loading,
                                colors = ButtonDefaults.buttonColors(
                                    containerColor = AmberAccent,
                                    contentColor = Color.Black
                                ),
                                modifier = Modifier
                                    .fillMaxWidth(0.68f)
                                    .height(50.dp),
                                shape = RoundedCornerShape(25.dp)
                            ) {
                                if (loading) {
                                    CircularProgressIndicator(
                                        color = Color.Black,
                                        strokeWidth = 2.dp,
                                        modifier = Modifier.size(22.dp)
                                    )
                                } else {
                                    Text(
                                        text = state.t("ANMELDEN", "SIGN IN"),
                                        fontWeight = FontWeight.ExtraBold,
                                        fontSize = 15.sp,
                                        letterSpacing = 0.8.sp
                                    )
                                }
                            }
                        }

                        Spacer(Modifier.height(8.dp))

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.Center,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(
                                text = state.t("Noch kein Konto? ", "No account yet? "),
                                color = TextMuted,
                                fontSize = 13.sp
                            )
                            Text(
                                text = state.t("JETZT REGISTRIEREN!", "REGISTER NOW!"),
                                color = AmberAccent,
                                fontSize = 13.sp,
                                fontWeight = FontWeight.ExtraBold,
                                textDecoration = TextDecoration.Underline,
                                modifier = Modifier
                                    .clip(RoundedCornerShape(6.dp))
                                    .clickable {
                                        errorMsg = null
                                        mode = AuthMode.REGISTER
                                    }
                                    .padding(horizontal = 4.dp, vertical = 2.dp)
                            )
                        }
                    } else {
                        // Forgot Password Flow
                        Text(
                            state.t(
                                "Wir senden Ihnen einen 6-stelligen Reset-Code per E-Mail.",
                                "We will send a 6-digit reset code to your email."
                            ),
                            color = TextMuted,
                            fontSize = 12.sp
                        )

                        if (resetCodeSent) {
                            OutlinedTextField(
                                value = resetCode,
                                onValueChange = { resetCode = it },
                                label = { Text(state.t("6-stelliger Reset-Code *", "6-digit Reset Code *")) },
                                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                                singleLine = true,
                                colors = fieldColors,
                                shape = RoundedCornerShape(12.dp),
                                modifier = Modifier.fillMaxWidth()
                            )
                            OutlinedTextField(
                                value = resetNewPassword,
                                onValueChange = { resetNewPassword = it },
                                label = { Text(state.t("Neues Passwort (min. 6 Zeichen) *", "New Password (min. 6 chars) *")) },
                                visualTransformation = PasswordVisualTransformation(),
                                singleLine = true,
                                colors = fieldColors,
                                shape = RoundedCornerShape(12.dp),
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
                                Text(state.t("Zurück", "Back"), color = Color.White)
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
                                                state.applyAuthenticatedAccount(acc, stayLoggedIn = stayLoggedIn)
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
                                    else state.t("Reset-Code senden", "Send Reset Code"),
                                    fontWeight = FontWeight.Bold
                                )
                            }
                        }
                    }
                }
                        }
                        Spacer(Modifier.height(2.dp))
                    }
                } else {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(horizontal = 20.dp, vertical = 12.dp),
                        verticalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        logoBlock()
                        taglineAndBarBlock()
                // REGISTRATION VIEW (opened via "JETZT REGISTRIEREN!")
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(18.dp))
                        .background(NavyCard)
                        .padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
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
                        colors = fieldColors,
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = email,
                        onValueChange = { email = it },
                        label = { Text(state.t("E-Mail-Adresse *", "Email Address *")) },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email),
                        singleLine = true,
                        colors = fieldColors,
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = phone,
                        onValueChange = { phone = it },
                        label = { Text(state.t("Handynummer (z. B. +49 / +41) *", "Mobile Number (e.g. +49 / +41) *")) },
                        placeholder = { Text("+49 176 1234567") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone),
                        singleLine = true,
                        colors = fieldColors,
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = password,
                        onValueChange = { password = it },
                        label = { Text(state.t("Passwort (min. 6 Zeichen) *", "Password (min. 6 chars) *")) },
                        visualTransformation = if (passwordVisible) VisualTransformation.None else PasswordVisualTransformation(),
                        trailingIcon = {
                            IconButton(onClick = { passwordVisible = !passwordVisible }) {
                                Icon(
                                    imageVector = if (passwordVisible) Icons.Filled.VisibilityOff else Icons.Filled.Visibility,
                                    contentDescription = state.t("Passwort anzeigen", "Toggle password visibility"),
                                    tint = TextMuted
                                )
                            }
                        },
                        singleLine = true,
                        colors = fieldColors,
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = streetAddress,
                        onValueChange = { streetAddress = it },
                        label = { Text(state.t("Wohnadresse (Straße & Hausnr.) *", "Home Address (Street & No.) *")) },
                        singleLine = true,
                        colors = fieldColors,
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = spotDescription,
                        onValueChange = { spotDescription = it },
                        label = { Text(state.t("Wohnort / PLZ (z. B. 10627 Berlin) *", "City / ZIP (e.g. 10627 Berlin) *")) },
                        singleLine = true,
                        colors = fieldColors,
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
                            colors = fieldColors,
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
                            colors = CheckboxDefaults.colors(
                                checkedColor = AmberAccent,
                                checkmarkColor = Color.Black
                            )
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

                    TextButton(onClick = { activeLegalTab = LegalTab.AGB }) {
                        Icon(Icons.Filled.Description, contentDescription = null, tint = AmberAccent)
                        Text("  " + state.t("AGB & Datenschutz lesen", "Read Terms & Privacy"), color = AmberAccent)
                    }

                    errorMsg?.let { Text(it, color = CrimsonRed, fontSize = 12.sp) }

                    Button(
                        onClick = {
                            scope.launch {
                                errorMsg = null
                                val normalizedPhone = LocationAndPhotoHelper.normalizeEditablePhone(phone)
                                if (fullName.isBlank() || email.isBlank() || normalizedPhone.isBlank() ||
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
                                            reporterPhone = normalizedPhone,
                                            reporterRole = role,
                                            streetAddress = streetAddress.trim(),
                                            spotDescription = spotDescription.trim(),
                                            bezirk = bezirk
                                        )
                                    )
                                }.onSuccess { acc ->
                                    state.applyAuthenticatedAccount(acc, stayLoggedIn = true)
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
                        shape = RoundedCornerShape(25.dp)
                    ) {
                        if (loading) {
                            CircularProgressIndicator(color = Color.Black, strokeWidth = 2.dp, modifier = Modifier.size(22.dp))
                        } else {
                            Text(
                                state.t("REGISTRIEREN & ANMELDEN", "REGISTER & SIGN IN"),
                                fontWeight = FontWeight.ExtraBold
                            )
                        }
                    }

                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(top = 4.dp),
                        horizontalArrangement = Arrangement.Center,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = state.t("Bereits ein Konto? ", "Already have an account? "),
                            color = TextMuted,
                            fontSize = 13.sp
                        )
                        Text(
                            text = state.t("ZUM LOGIN", "SIGN IN"),
                            color = AmberAccent,
                            fontSize = 13.sp,
                            fontWeight = FontWeight.ExtraBold,
                            textDecoration = TextDecoration.Underline,
                            modifier = Modifier
                                .clip(RoundedCornerShape(6.dp))
                                .clickable {
                                    errorMsg = null
                                    mode = AuthMode.LOGIN
                                }
                                .padding(horizontal = 4.dp, vertical = 2.dp)
                        )
                    }
                }
                }
            }
        }
        }
    }

    if (showSettings) {
        SettingsDialog(state = state, onDismiss = { showSettings = false })
    }
    activeLegalTab?.let { tab ->
        LegalDialog(
            state = state,
            initialTab = tab,
            onDismiss = { activeLegalTab = null }
        )
    }
}
