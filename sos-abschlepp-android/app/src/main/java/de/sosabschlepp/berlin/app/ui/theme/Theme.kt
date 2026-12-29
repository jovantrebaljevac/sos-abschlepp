package de.sosabschlepp.berlin.app.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

val NavyBg = Color(0xFF060913)
val NavyCard = Color(0xFF101829)
val NavySurface = Color(0xFF162034)
val AmberAccent = Color(0xFFF59E0B)
val EmeraldGreen = Color(0xFF22C55E)
val CrimsonRed = Color(0xFFEF4444)
val TextPrimary = Color(0xFFF8FAFC)
val TextMuted = Color(0xFF94A3B8)
val EuBlue = Color(0xFF003399)

private val SoSDarkColors = darkColorScheme(
    primary = AmberAccent,
    onPrimary = Color.Black,
    secondary = EmeraldGreen,
    onSecondary = Color.Black,
    background = NavyBg,
    onBackground = TextPrimary,
    surface = NavyCard,
    onSurface = TextPrimary,
    surfaceVariant = NavySurface,
    onSurfaceVariant = TextMuted,
    error = CrimsonRed
)

@Composable
fun SoSAbschleppTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = SoSDarkColors,
        content = content
    )
}
