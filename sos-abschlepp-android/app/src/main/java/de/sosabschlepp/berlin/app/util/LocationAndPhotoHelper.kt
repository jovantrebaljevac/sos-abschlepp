package de.sosabschlepp.berlin.app.util

import android.Manifest
import android.annotation.SuppressLint
import android.content.Context
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.location.Geocoder
import android.location.Location
import android.location.LocationListener
import android.location.LocationManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.CancellationSignal
import android.os.Looper
import android.util.Base64
import androidx.core.content.ContextCompat
import androidx.exifinterface.media.ExifInterface
import de.sosabschlepp.berlin.app.model.BerlinBezirke
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.withContext
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.FileOutputStream
import java.net.HttpURLConnection
import java.net.URL
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.TimeZone
import kotlin.coroutines.resume
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.floor
import kotlin.math.ln
import kotlin.math.max
import kotlin.math.tan

data class GpsReading(
    val lat: Double,
    val lng: Double,
    val accuracyM: Double?
)

object LocationAndPhotoHelper {

    fun hasLocationPermission(context: Context): Boolean {
        val fine = ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_FINE_LOCATION) ==
            PackageManager.PERMISSION_GRANTED
        val coarse = ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_COARSE_LOCATION) ==
            PackageManager.PERMISSION_GRANTED
        return fine || coarse
    }

    @SuppressLint("MissingPermission")
    fun requestBestLocation(
        context: Context,
        onResult: (GpsReading?) -> Unit
    ) {
        if (!hasLocationPermission(context)) {
            onResult(null)
            return
        }

        val lm = context.getSystemService(Context.LOCATION_SERVICE) as? LocationManager
        if (lm == null) {
            onResult(null)
            return
        }

        val providers = listOf(LocationManager.GPS_PROVIDER, LocationManager.NETWORK_PROVIDER)
            .filter { runCatching { lm.isProviderEnabled(it) }.getOrDefault(false) }

        val bestLast = providers
            .mapNotNull { runCatching { lm.getLastKnownLocation(it) }.getOrNull() }
            .minByOrNull { it.accuracy }

        if (bestLast != null && System.currentTimeMillis() - bestLast.time < 120_000L) {
            onResult(
                GpsReading(
                    bestLast.latitude,
                    bestLast.longitude,
                    if (bestLast.hasAccuracy()) bestLast.accuracy.toDouble() else null
                )
            )
            return
        }

        val activeProvider = providers.firstOrNull()
        if (activeProvider == null) {
            onResult(bestLast?.let {
                GpsReading(it.latitude, it.longitude, if (it.hasAccuracy()) it.accuracy.toDouble() else null)
            })
            return
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            val signal = CancellationSignal()
            lm.getCurrentLocation(
                activeProvider,
                signal,
                ContextCompat.getMainExecutor(context)
            ) { loc ->
                if (loc != null) {
                    onResult(GpsReading(loc.latitude, loc.longitude, if (loc.hasAccuracy()) loc.accuracy.toDouble() else null))
                } else if (bestLast != null) {
                    onResult(GpsReading(bestLast.latitude, bestLast.longitude, if (bestLast.hasAccuracy()) bestLast.accuracy.toDouble() else null))
                } else {
                    onResult(null)
                }
            }
        } else {
            @Suppress("DEPRECATION")
            lm.requestSingleUpdate(
                activeProvider,
                object : LocationListener {
                    override fun onLocationChanged(location: Location) {
                        onResult(
                            GpsReading(
                                location.latitude,
                                location.longitude,
                                if (location.hasAccuracy()) location.accuracy.toDouble() else null
                            )
                        )
                    }

                    @Deprecated("Deprecated in Java")
                    override fun onStatusChanged(provider: String?, status: Int, extras: Bundle?) {}
                },
                Looper.getMainLooper()
            )
        }
    }

    fun decodeScaledBitmap(context: Context, uri: Uri, maxDim: Int = 960): Bitmap? {
        return runCatching {
            val raw = context.contentResolver.openInputStream(uri)?.use {
                BitmapFactory.decodeStream(it)
            } ?: return null

            val ratio = max(raw.width, raw.height).toFloat() / maxDim.toFloat()
            if (ratio <= 1f) return raw
            val w = (raw.width / ratio).toInt().coerceAtLeast(1)
            val h = (raw.height / ratio).toInt().coerceAtLeast(1)
            Bitmap.createScaledBitmap(raw, w, h, true)
        }.getOrNull()
    }

    /**
     * Scales JPEG, embeds EXIF GPS + capture timestamp via AndroidX ExifInterface,
     * and returns a data:image/jpeg;base64,... string ready for SOS Abschlepp API.
     */
    fun stampAndEncodeJpegDataUrl(
        context: Context,
        bitmap: Bitmap,
        latitude: Double,
        longitude: Double,
        timestampMillis: Long
    ): String? {
        return runCatching {
            val maxDim = 960f
            val scale = max(bitmap.width, bitmap.height) / maxDim
            val target = if (scale > 1f) {
                Bitmap.createScaledBitmap(
                    bitmap,
                    (bitmap.width / scale).toInt().coerceAtLeast(1),
                    (bitmap.height / scale).toInt().coerceAtLeast(1),
                    true
                )
            } else {
                bitmap
            }

            val tmpFile = File.createTempFile("sos_ev_", ".jpg", context.cacheDir)
            try {
                FileOutputStream(tmpFile).use { fos ->
                    target.compress(Bitmap.CompressFormat.JPEG, 68, fos)
                }

                val exif = ExifInterface(tmpFile.absolutePath)
                val exifDate = SimpleDateFormat("yyyy:MM:dd HH:mm:ss", Locale.US).apply {
                    timeZone = TimeZone.getTimeZone("Europe/Berlin")
                }.format(Date(timestampMillis))
                exif.setAttribute(ExifInterface.TAG_DATETIME_ORIGINAL, exifDate)
                exif.setAttribute(ExifInterface.TAG_DATETIME_DIGITIZED, exifDate)
                exif.setLatLong(latitude, longitude)
                exif.saveAttributes()

                val bytes = tmpFile.readBytes()
                val b64 = Base64.encodeToString(bytes, Base64.NO_WRAP)
                "data:image/jpeg;base64,$b64"
            } finally {
                tmpFile.delete()
            }
        }.getOrNull()
    }

    fun encodeRawPngDataUrl(bitmap: Bitmap): String {
        val baos = ByteArrayOutputStream()
        bitmap.compress(Bitmap.CompressFormat.PNG, 100, baos)
        val b64 = Base64.encodeToString(baos.toByteArray(), Base64.NO_WRAP)
        return "data:image/png;base64,$b64"
    }

    fun formatIsoUtc(millis: Long): String {
        return SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", Locale.US).apply {
            timeZone = TimeZone.getTimeZone("UTC")
        }.format(Date(millis))
    }

    fun formatDeDateTime(millis: Long): String {
        return SimpleDateFormat("dd.MM.yyyy HH:mm:ss", Locale.GERMANY).apply {
            timeZone = TimeZone.getTimeZone("Europe/Berlin")
        }.format(Date(millis))
    }

    fun formatDeDate(millis: Long): String {
        return SimpleDateFormat("dd.MM.yyyy", Locale.GERMANY).apply {
            timeZone = TimeZone.getTimeZone("Europe/Berlin")
        }.format(Date(millis))
    }

    fun defaultPhoneOrSaved(saved: String): String {
        val t = saved.trim()
        return if (t.isNotEmpty()) "$t " else "+49 "
    }

    fun normalizeEditablePhone(input: String): String {
        val cleaned = input.trim()
        val digitsOnly = cleaned.replace(Regex("[^0-9]"), "")
        if (cleaned == "+49" || digitsOnly.length < 5) return ""
        return cleaned
    }

    fun formatGermanPlateInput(raw: String, prev: String = ""): String {
        var cleaned = raw.uppercase()
            .replace(Regex("\\s+"), "-")
            .replace(Regex("[^A-ZÄÖÜ0-9-]"), "")
            .replace(Regex("-{2,}"), "-")
        if (cleaned.length > prev.length) {
            cleaned = cleaned.replace(
                Regex("^([A-ZÄÖÜ]{1,3}-[A-ZÄÖÜ]{1,2})(\\d)"),
                "$1-$2"
            )
        }
        return cleaned
    }

    suspend fun reverseGeocodeBerlin(
        context: Context,
        lat: Double,
        lng: Double
    ): Pair<String, String>? = withContext(Dispatchers.IO) {
        if (!Geocoder.isPresent()) return@withContext null
        val geocoder = Geocoder(context, Locale.GERMANY)
        val addr = runCatching {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                suspendCancellableCoroutine { cont ->
                    geocoder.getFromLocation(lat, lng, 1) { list ->
                        cont.resume(list.firstOrNull())
                    }
                }
            } else {
                @Suppress("DEPRECATION")
                geocoder.getFromLocation(lat, lng, 1)?.firstOrNull()
            }
        }.getOrNull() ?: return@withContext null

        val street = listOfNotNull(addr.thoroughfare, addr.subThoroughfare)
            .joinToString(" ")
            .trim()
        val cityPart = listOfNotNull(addr.postalCode, addr.locality ?: "Berlin")
            .joinToString(" ")
            .trim()
        val fullAddress = listOf(street, cityPart)
            .filter { it.isNotBlank() }
            .joinToString(", ")
            .ifBlank { addr.getAddressLine(0) ?: "" }
            .trim()

        if (fullAddress.isBlank()) return@withContext null

        val searchHaystack = listOfNotNull(addr.subLocality, addr.subAdminArea, addr.getAddressLine(0))
            .joinToString(" ")
            .lowercase(Locale.GERMANY)
        val matchedBezirk = BerlinBezirke.all.firstOrNull { b ->
            searchHaystack.contains(b.lowercase(Locale.GERMANY))
        } ?: BerlinBezirke.all.firstOrNull { b ->
            b.lowercase(Locale.GERMANY).split("-").any { part ->
                part.length > 3 && searchHaystack.contains(part)
            }
        } ?: "Mitte"

        fullAddress to matchedBezirk
    }

    suspend fun loadMapPreviewBitmap(
        lat: Double,
        lng: Double,
        zoom: Int = 16
    ): Bitmap? = withContext(Dispatchers.IO) {
        val n = (1 shl zoom).toDouble()
        val xFloat = (lng + 180.0) / 360.0 * n
        val latRad = Math.toRadians(lat)
        val yFloat = (1.0 - ln(tan(latRad) + 1.0 / cos(latRad)) / PI) / 2.0 * n
        val centerTileX = floor(xFloat).toInt()
        val centerTileY = floor(yFloat).toInt()
        val offsetX = ((xFloat - centerTileX) * 256.0).toInt()
        val offsetY = ((yFloat - centerTileY) * 256.0).toInt()

        val outW = 640
        val outH = 340
        val result = Bitmap.createBitmap(outW, outH, Bitmap.Config.ARGB_8888)
        val canvas = Canvas(result)
        canvas.drawColor(android.graphics.Color.rgb(15, 23, 42))

        val startLeft = outW / 2 - (256 + offsetX)
        val startTop = outH / 2 - (256 + offsetY)
        var tilesLoaded = 0

        for (dy in -1..1) {
            for (dx in -1..1) {
                val tx = centerTileX + dx
                val ty = centerTileY + dy
                val urls = listOf(
                    "https://tile.openstreetmap.org/$zoom/$tx/$ty.png",
                    "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/$zoom/$ty/$tx"
                )
                var tileBmp: Bitmap? = null
                for (tileUrl in urls) {
                    tileBmp = runCatching {
                        val conn = (URL(tileUrl).openConnection() as HttpURLConnection).apply {
                            connectTimeout = 5000
                            readTimeout = 5000
                            setRequestProperty("User-Agent", "SoSAbschleppBerlin/1.3.2 (https://sos-abschlepp.netlify.app)")
                        }
                        try {
                            if (conn.responseCode in 200..299) {
                                conn.inputStream.use { BitmapFactory.decodeStream(it) }
                            } else null
                        } finally {
                            conn.disconnect()
                        }
                    }.getOrNull()
                    if (tileBmp != null) break
                }
                if (tileBmp != null) {
                    val left = startLeft + (dx + 1) * 256f
                    val top = startTop + (dy + 1) * 256f
                    canvas.drawBitmap(tileBmp, left, top, null)
                    tilesLoaded++
                }
            }
        }

        if (tilesLoaded > 0) result else null
    }
}
