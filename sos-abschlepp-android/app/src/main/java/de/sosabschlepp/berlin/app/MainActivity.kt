package de.sosabschlepp.berlin.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.CameraAlt
import androidx.compose.material.icons.filled.Phone
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import de.sosabschlepp.berlin.app.state.AppState
import de.sosabschlepp.berlin.app.ui.AuthScreen
import de.sosabschlepp.berlin.app.ui.LegalDialog
import de.sosabschlepp.berlin.app.ui.LookupScreen
import de.sosabschlepp.berlin.app.ui.ReportScreen
import de.sosabschlepp.berlin.app.ui.SettingsDialog
import de.sosabschlepp.berlin.app.ui.theme.AmberAccent
import de.sosabschlepp.berlin.app.ui.theme.NavyBg
import de.sosabschlepp.berlin.app.ui.theme.NavyCard
import de.sosabschlepp.berlin.app.ui.theme.SoSAbschleppTheme
import de.sosabschlepp.berlin.app.ui.theme.TextMuted

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val appState = AppState(this)
        setContent {
            SoSAbschleppTheme {
                SoSAbschleppRoot(state = appState)
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun SoSAbschleppRoot(state: AppState) {
    if (!state.isAuthenticated) {
        AuthScreen(state = state)
        return
    }

    var showSettings by remember { mutableStateOf(false) }
    var showLegal by remember { mutableStateOf(false) }

    Scaffold(
        containerColor = NavyBg,
        topBar = {
            TopAppBar(
                title = {
                    Text(
                        text = if (state.selectedTab == 0) {
                            state.t("SoS Abschlepp • Melden", "SoS Abschlepp • Report")
                        } else {
                            state.t("SoS Abschlepp • Abgeschleppt?", "SoS Abschlepp • Towed?")
                        },
                        fontWeight = FontWeight.Bold
                    )
                },
                actions = {
                    IconButton(onClick = { showSettings = true }) {
                        Icon(Icons.Filled.Settings, contentDescription = "Settings", tint = AmberAccent)
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(
                    containerColor = NavyCard,
                    titleContentColor = Color.White
                )
            )
        },
        bottomBar = {
            NavigationBar(containerColor = NavyCard) {
                NavigationBarItem(
                    selected = state.selectedTab == 0,
                    onClick = { state.selectedTab = 0 },
                    icon = { Icon(Icons.Filled.CameraAlt, contentDescription = null) },
                    label = { Text(state.t("Melden", "Report")) },
                    colors = NavigationBarItemDefaults.colors(
                        selectedIconColor = AmberAccent,
                        selectedTextColor = AmberAccent,
                        unselectedIconColor = TextMuted,
                        unselectedTextColor = TextMuted
                    )
                )
                NavigationBarItem(
                    selected = state.selectedTab == 1,
                    onClick = { state.selectedTab = 1 },
                    icon = { Icon(Icons.Filled.Phone, contentDescription = null) },
                    label = { Text(state.t("Abgeschleppt?", "Towed?")) },
                    colors = NavigationBarItemDefaults.colors(
                        selectedIconColor = AmberAccent,
                        selectedTextColor = AmberAccent,
                        unselectedIconColor = TextMuted,
                        unselectedTextColor = TextMuted
                    )
                )
            }
        }
    ) { padding ->
        Box(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
        ) {
            if (state.selectedTab == 0) {
                ReportScreen(state = state, onOpenLegal = { showLegal = true })
            } else {
                LookupScreen(state = state)
            }
        }
    }

    if (showSettings) {
        SettingsDialog(state = state, onDismiss = { showSettings = false })
    }
    if (showLegal) {
        LegalDialog(state = state, onDismiss = { showLegal = false })
    }
}
