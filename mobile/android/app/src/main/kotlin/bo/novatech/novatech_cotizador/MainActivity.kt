package bo.novatech.novatech_cotizador

import android.content.ActivityNotFoundException
import android.content.ClipData
import android.content.ContentValues
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import androidx.core.content.FileProvider
import io.flutter.embedding.android.FlutterActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodCall
import io.flutter.plugin.common.MethodChannel
import java.io.File

class ProveedorArchivos : FileProvider()

class MainActivity : FlutterActivity() {
    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)
        MethodChannel(flutterEngine.dartExecutor.binaryMessenger, "novatech/envio").setMethodCallHandler { c, r ->
            try {
                when (c.method) {
                    "guardar" -> r.success(guardar(archivo(c)))
                    "mensaje" -> r.success(mensaje(c.argument<String>("url")!!))
                    "pdf" -> r.success(pdf(archivo(c), c.argument<String>("numero")!!, c.argument<String>("texto")!!))
                    else -> r.notImplemented()
                }
            } catch (e: Exception) {
                r.error("envio", e.message, null)
            }
        }
    }

    private fun archivo(c: MethodCall): File {
        val carpeta = File(cacheDir, "envios")
        carpeta.mkdirs()
        return File(carpeta, c.argument<String>("nombre")!!).apply { writeBytes(c.argument<ByteArray>("bytes")!!) }
    }

    /** Copia el PDF en Descargas/NovaTech. Si ya estaba, lo reemplaza. */
    private fun guardar(archivo: File): String {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
            // En Android antiguos esa carpeta pide un permiso: se usa la carpeta propia de la app
            val carpeta = File(getExternalFilesDir(Environment.DIRECTORY_DOCUMENTS), "NovaTech")
            carpeta.mkdirs()
            return archivo.copyTo(File(carpeta, archivo.name), overwrite = true).path
        }
        val tabla = MediaStore.Downloads.EXTERNAL_CONTENT_URI
        val ruta = "${Environment.DIRECTORY_DOWNLOADS}/NovaTech/"
        val antes = contentResolver.query(
            tabla, arrayOf(MediaStore.Downloads._ID), "${MediaStore.Downloads.DISPLAY_NAME} = ? AND ${MediaStore.Downloads.RELATIVE_PATH} = ?",
            arrayOf(archivo.name, ruta), null,
        )?.use { if (it.moveToFirst()) Uri.withAppendedPath(tabla, it.getLong(0).toString()) else null }
        val destino = antes ?: contentResolver.insert(tabla, ContentValues().apply {
            put(MediaStore.Downloads.DISPLAY_NAME, archivo.name)
            put(MediaStore.Downloads.MIME_TYPE, "application/pdf")
            put(MediaStore.Downloads.RELATIVE_PATH, ruta)
        })!!
        contentResolver.openOutputStream(destino, "wt")!!.use { salida -> archivo.inputStream().use { it.copyTo(salida) } }
        return "Descargas/NovaTech"
    }

    /** Primero WhatsApp Business, que es el de la tienda. Falso si no hay ninguno. */
    private fun abrir(crear: () -> Intent): Boolean {
        for (app in listOf("com.whatsapp.w4b", "com.whatsapp")) {
            try {
                startActivity(crear().setPackage(app))
                return true
            } catch (_: ActivityNotFoundException) {
                // No está instalada: se prueba con la otra
            }
        }
        return false
    }

    /** Abre el chat con el texto escrito */
    private fun mensaje(url: String) = abrir { Intent(Intent.ACTION_VIEW, Uri.parse(url)) }

    /** Abre el chat de ese número con el PDF adjunto. WhatsApp siempre deja el toque final de «enviar» a la persona. */
    private fun pdf(archivo: File, numero: String, texto: String): Boolean {
        val uri = FileProvider.getUriForFile(this, "$packageName.archivos", archivo)
        return abrir {
            Intent(Intent.ACTION_SEND).apply {
                type = "application/pdf"
                putExtra(Intent.EXTRA_STREAM, uri)
                if (texto.isNotEmpty()) putExtra(Intent.EXTRA_TEXT, texto)
                if (numero.isNotEmpty()) putExtra("jid", "$numero@s.whatsapp.net")
                clipData = ClipData.newRawUri(archivo.name, uri)
                addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            }
        }
    }
}
