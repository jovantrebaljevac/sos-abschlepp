package de.sosabschlepp.berlin.app.ui

import android.graphics.Bitmap
import android.graphics.Paint as AndroidPaint
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.gestures.detectDragGestures
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import de.sosabschlepp.berlin.app.util.LocationAndPhotoHelper

data class SignatureStroke(
    val points: MutableList<Offset> = mutableListOf()
)

@Composable
fun SignatureCanvasBox(
    strokes: MutableList<SignatureStroke>,
    placeholder: String,
    onChanged: () -> Unit,
    modifier: Modifier = Modifier
) {
    var drawVersion by remember { mutableIntStateOf(0) }
    var canvasWidth by remember { mutableIntStateOf(600) }
    var canvasHeight by remember { mutableIntStateOf(220) }

    Box(
        modifier = modifier
            .fillMaxWidth()
            .height(170.dp)
            .clip(RoundedCornerShape(14.dp))
            .background(Color.White)
            .border(1.dp, Color(0xFFCBD5E1), RoundedCornerShape(14.dp))
    ) {
        Canvas(
            modifier = Modifier
                .fillMaxSize()
                .pointerInput(Unit) {
                    detectDragGestures(
                        onDragStart = { start ->
                            canvasWidth = size.width.coerceAtLeast(1)
                            canvasHeight = size.height.coerceAtLeast(1)
                            strokes.add(SignatureStroke(mutableListOf(start)))
                            drawVersion++
                            onChanged()
                        },
                        onDrag = { change, _ ->
                            change.consume()
                            strokes.lastOrNull()?.points?.add(change.position)
                            drawVersion++
                            onChanged()
                        }
                    )
                }
        ) {
            // Read drawVersion to trigger recomposition on stroke updates
            val v = drawVersion
            if (v >= 0) {
                strokes.forEach { stroke ->
                    if (stroke.points.size >= 2) {
                        val p = Path().apply {
                            moveTo(stroke.points.first().x, stroke.points.first().y)
                            for (i in 1 until stroke.points.size) {
                                lineTo(stroke.points[i].x, stroke.points[i].y)
                            }
                        }
                        drawPath(
                            path = p,
                            color = Color(0xFF0F172A),
                            style = Stroke(
                                width = 7f,
                                cap = StrokeCap.Round,
                                join = StrokeJoin.Round
                            )
                        )
                    }
                }
            }
        }

        if (strokes.isEmpty()) {
            Text(
                text = placeholder,
                color = Color(0xFF94A3B8),
                fontSize = 13.sp,
                modifier = Modifier
                    .align(Alignment.Center)
                    .padding(horizontal = 16.dp)
            )
        }
    }
}

fun renderSignaturePngDataUrl(strokes: List<SignatureStroke>): String? {
    val totalPoints = strokes.sumOf { it.points.size }
    if (totalPoints < 4) return null

    var minX = Float.MAX_VALUE
    var maxX = 0f
    var minY = Float.MAX_VALUE
    var maxY = 0f
    strokes.forEach { s ->
        s.points.forEach { pt ->
            if (pt.x < minX) minX = pt.x
            if (pt.x > maxX) maxX = pt.x
            if (pt.y < minY) minY = pt.y
            if (pt.y > maxY) maxY = pt.y
        }
    }

    val srcW = (maxX - minX).coerceAtLeast(10f)
    val srcH = (maxY - minY).coerceAtLeast(10f)
    val outW = 600
    val outH = 220
    val pad = 24f
    val scale = minOf((outW - pad * 2f) / srcW, (outH - pad * 2f) / srcH)
    val offsetX = (outW - srcW * scale) / 2f - minX * scale
    val offsetY = (outH - srcH * scale) / 2f - minY * scale

    val bmp = Bitmap.createBitmap(outW, outH, Bitmap.Config.ARGB_8888)
    val canvas = android.graphics.Canvas(bmp)
    canvas.drawColor(android.graphics.Color.WHITE)

    val paint = AndroidPaint(AndroidPaint.ANTI_ALIAS_FLAG).apply {
        color = android.graphics.Color.rgb(15, 23, 42)
        strokeWidth = 6f
        style = AndroidPaint.Style.STROKE
        strokeCap = AndroidPaint.Cap.ROUND
        strokeJoin = AndroidPaint.Join.ROUND
    }

    strokes.forEach { stroke ->
        if (stroke.points.size >= 2) {
            val path = android.graphics.Path()
            val p0 = stroke.points.first()
            path.moveTo(p0.x * scale + offsetX, p0.y * scale + offsetY)
            for (i in 1 until stroke.points.size) {
                val pi = stroke.points[i]
                path.lineTo(pi.x * scale + offsetX, pi.y * scale + offsetY)
            }
            canvas.drawPath(path, paint)
        }
    }

    return LocationAndPhotoHelper.encodeRawPngDataUrl(bmp)
}
