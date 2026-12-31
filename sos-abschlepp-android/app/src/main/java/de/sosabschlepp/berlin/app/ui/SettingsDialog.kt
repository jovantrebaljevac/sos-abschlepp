package de.sosabschlepp.berlin.app.ui

import androidx.compose.foundation.background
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
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Logout
import androidx.compose.material.icons.filled.DeleteForever
import androidx.compose.material.icons.filled.Description
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import de.sosabschlepp.berlin.app.model.AppLang
import de.sosabschlepp.berlin.app.network.APIClient
import de.sosabschlepp.berlin.app.state.AppState
import de.sosabschlepp.berlin.app.ui.theme.AmberAccent
import de.sosabschlepp.berlin.app.ui.theme.CrimsonRed
import de.sosabschlepp.berlin.app.ui.theme.EmeraldGreen
import de.sosabschlepp.berlin.app.ui.theme.NavyBg
import de.sosabschlepp.berlin.app.ui.theme.NavyCard
import de.sosabschlepp.berlin.app.ui.theme.TextMuted
import kotlinx.coroutines.launch

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun SettingsDialog(
    state: AppState,
    onDismiss: () -> Unit
) {
    val scope = rememberCoroutineScope()
    var pingResult by remember { mutableStateOf<String?>(null) }
    var testing by remember { mutableStateOf(false) }
    var showLegal by remember { mutableStateOf(false) }
    var showDeleteConfirm by remember { mutableStateOf(false) }
    var deleting by remember { mutableStateOf(false) }
    var deleteError by remember { mutableStateOf<String?>(null) }

    Dialog(
        onDismissRequest = onDismiss,
        properties = DialogProperties(usePlatformDefaultWidth = false)
    ) {
        Scaffold(
            containerColor = NavyBg,
            topBar = {
                TopAppBar(
                    title = {
                        Text(state.t("Einstellungen", "Settings"), fontWeight = FontWeight.Bold)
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
                    .verticalScroll(rememberScrollState())
                    .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(16.dp)
            ) {
                if (state.isAuthenticated) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(14.dp))
                            .background(NavyCard)
                            .padding(14.dp),
                        verticalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        Text(
                            state.t("Konto / Account", "Account"),
                            color = AmberAccent,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Bold
                        )
                        Text(state.reporterName, color = Color.White, fontWeight = FontWeight.Bold, fontSize = 15.sp)
                        Text("${state.reporterEmail} • ${state.accountId}", color = TextMuted, fontSize = 12.sp)

                        OutlinedButton(
                            onClick = {
                                state.logout()
                                onDismiss()
                            },
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Icon(Icons.AutoMirrored.Filled.Logout, contentDescription = null)
                            Spacer(Modifier.height(0.dp))
                            Text("  " + state.t("Abmelden", "Sign Out"))
                        }

                        Button(
                            onClick = { showDeleteConfirm = true },
                            enabled = !deleting,
                            colors = ButtonDefaults.buttonColors(
                                containerColor = CrimsonRed.copy(alpha = 0.2f),
                                contentColor = CrimsonRed
                            ),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            if (deleting) {
                                CircularProgressIndicator(color = CrimsonRed, strokeWidth = 2.dp)
                            } else {
                                Icon(Icons.Filled.DeleteForever, contentDescription = null)
                                Text("  " + state.t("Konto dauerhaft löschen", "Delete Account Permanently"))
                            }
                        }

                        deleteError?.let {
                            Text(it, color = CrimsonRed, fontSize = 12.sp)
                        }
                    }
                }

                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(14.dp))
                        .background(NavyCard)
                        .padding(14.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Text(
                        state.t("Sprache / Language", "Language"),
                        color = AmberAccent,
                        fontSize = 12.sp,
                        fontWeight = FontWeight.Bold
                    )
                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        FilterChip(
                            selected = state.lang == AppLang.DE,
                            onClick = { state.updateLang(AppLang.DE) },
                            label = { Text("Deutsch (DE)") },
                            colors = FilterChipDefaults.filterChipColors(
                                selectedContainerColor = AmberAccent,
                                selectedLabelColor = Color.Black
                            )
                        )
                        FilterChip(
                            selected = state.lang == AppLang.EN,
                            onClick = { state.updateLang(AppLang.EN) },
                            label = { Text("English (EN)") },
                            colors = FilterChipDefaults.filterChipColors(
                                selectedContainerColor = AmberAccent,
                                selectedLabelColor = Color.Black
                            )
                        )
                    }
                }

                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(14.dp))
                        .background(NavyCard)
                        .padding(14.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Text(
                        state.t("Server-Verbindung (MacBook / Berlin VPS)", "Server Connection"),
                        color = AmberAccent,
                        fontSize = 12.sp,
                        fontWeight = FontWeight.Bold
                    )
                    OutlinedTextField(
                        value = state.serverBaseUrl,
                        onValueChange = { state.updateServerBaseUrl(it) },
                        singleLine = true,
                        label = { Text("Server URL") },
                        textStyle = androidx.compose.ui.text.TextStyle(fontFamily = FontFamily.Monospace),
                        modifier = Modifier.fillMaxWidth()
                    )
                    Text(
                        text = state.t(
                            "Standard: https://sos-abschlepp.netlify.app (Berlin & weltweit 24/7)",
                            "Default: https://sos-abschlepp.netlify.app (Berlin & worldwide 24/7)"
                        ),
                        color = TextMuted,
                        fontSize = 11.sp
                    )
                    OutlinedButton(
                        onClick = { state.updateServerBaseUrl("https://sos-abschlepp.netlify.app") },
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Text(state.t("Cloud-Server setzen (24/7)", "Use Cloud Server (24/7)"), fontSize = 12.sp)
                    }
                    Button(
                        onClick = {
                            scope.launch {
                                testing = true
                                pingResult = null
                                runCatching { APIClient(state.serverBaseUrl).ping() }
                                    .onSuccess { ok ->
                                        pingResult = if (ok) {
                                            state.t("OK — Server verbunden!", "OK — Server connected!")
                                        } else {
                                            state.t("Server nicht erreichbar.", "Server unreachable.")
                                        }
                                    }
                                    .onFailure { err ->
                                        pingResult = err.localizedMessage ?: "Fehler"
                                    }
                                testing = false
                            }
                        },
                        enabled = !testing,
                        colors = ButtonDefaults.buttonColors(containerColor = AmberAccent, contentColor = Color.Black),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Text(
                            if (testing) state.t("Prüfe...", "Testing...")
                            else state.t("Verbindung testen", "Test Server Connection"),
                            fontWeight = FontWeight.Bold
                        )
                    }
                    pingResult?.let { msg ->
                        Text(
                            text = msg,
                            color = if (msg.contains("OK")) EmeraldGreen else CrimsonRed,
                            fontSize = 12.sp
                        )
                    }
                }

                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(14.dp))
                        .background(NavyCard)
                        .padding(14.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Text(
                        state.t("Rechtliches", "Legal Information"),
                        color = AmberAccent,
                        fontSize = 12.sp,
                        fontWeight = FontWeight.Bold
                    )
                    OutlinedButton(
                        onClick = { showLegal = true },
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Icon(Icons.Filled.Description, contentDescription = null)
                        Text(
                            "  " + state.t(
                                "AGB, Widerrufsrecht, Datenschutz & Impressum",
                                "Terms (AGB), Withdrawal, Privacy & Impressum"
                            ),
                            fontSize = 12.sp
                        )
                    }
                    Text(
                        text = "SOS Abschlepp App • v1.3.2",
                        color = TextMuted,
                        fontSize = 11.sp
                    )
                }
            }
        }
    }

    if (showLegal) {
        LegalDialog(state = state, onDismiss = { showLegal = false })
    }

    if (showDeleteConfirm) {
        AlertDialog(
            onDismissRequest = { showDeleteConfirm = false },
            title = { Text(state.t("Konto wirklich löschen?", "Delete Account Permanently?")) },
            text = {
                Text(
                    state.t(
                        "Alle gespeicherten Kontodaten werden gemäß DSGVO dauerhaft entfernt.",
                        "All stored account details will be permanently removed under GDPR."
                    )
                )
            },
            confirmButton = {
                TextButton(onClick = {
                    showDeleteConfirm = false
                    scope.launch {
                        deleting = true
                        deleteError = null
                        runCatching {
                            APIClient(state.serverBaseUrl).deleteAccount(state.reporterEmail, state.accountId)
                        }.onSuccess {
                            state.deleteLocalAccount()
                            onDismiss()
                        }.onFailure { err ->
                            deleteError = err.localizedMessage ?: "Fehler"
                        }
                        deleting = false
                    }
                }) {
                    Text(state.t("Endgültig löschen", "Delete Forever"), color = CrimsonRed)
                }
            },
            dismissButton = {
                TextButton(onClick = { showDeleteConfirm = false }) {
                    Text(state.t("Abbrechen", "Cancel"))
                }
            }
        )
    }
}
