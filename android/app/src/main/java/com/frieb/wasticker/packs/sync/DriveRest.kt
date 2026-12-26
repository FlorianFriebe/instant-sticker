package com.frieb.wasticker.packs.sync

import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder

/** The app's own folder in Drive as the sync needs it ([DriveRest]; a map in tests). */
interface DriveFiles {
  /** File name -> Drive file id of everything in the app folder. */
  fun list(): Map<String, String>

  fun download(fileId: String): ByteArray

  /** Creates a file in the app folder; returns its id. */
  fun create(name: String, bytes: ByteArray, mime: String): String

  /** Replaces the content of an existing file. */
  fun update(fileId: String, bytes: ByteArray, mime: String)

  fun delete(fileId: String)
}

/**
 * Google-Drive-Sync: the few Drive REST calls the sync needs, all inside the hidden app folder
 * ("appDataFolder": only this app sees it, the person's other Drive files stay invisible to it).
 * Plain HttpURLConnection with the access token from [DriveAuth]; blocking, call off the UI thread.
 */
class DriveRest(private val token: String) : DriveFiles {
  class AuthExpired : IOException("Google-Anmeldung abgelaufen.")

  override fun list(): Map<String, String> {
    val out = HashMap<String, String>()
    var page: String? = null
    do {
      val q = "spaces=appDataFolder&pageSize=1000&fields=nextPageToken,files(id,name)" +
        (page?.let { "&pageToken=" + URLEncoder.encode(it, "UTF-8") } ?: "")
      val json = JSONObject(String(call("GET", "$API/files?$q"), Charsets.UTF_8))
      val files = json.optJSONArray("files")
      for (i in 0 until (files?.length() ?: 0)) {
        val f = files!!.getJSONObject(i)
        out[f.getString("name")] = f.getString("id")
      }
      page = json.optString("nextPageToken", "").ifEmpty { null }
    } while (page != null)
    return out
  }

  override fun download(fileId: String): ByteArray = call("GET", "$API/files/$fileId?alt=media")

  override fun create(name: String, bytes: ByteArray, mime: String): String {
    val boundary = "instantsticker${System.nanoTime()}"
    val meta = JSONObject().put("name", name).put("parents", org.json.JSONArray().put("appDataFolder")).toString()
    val body = ByteArrayOutputStream().apply {
      write("--$boundary\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n$meta\r\n".toByteArray())
      write("--$boundary\r\nContent-Type: $mime\r\n\r\n".toByteArray())
      write(bytes)
      write("\r\n--$boundary--\r\n".toByteArray())
    }.toByteArray()
    val res =
      call("POST", "$UPLOAD/files?uploadType=multipart&fields=id", body, "multipart/related; boundary=$boundary")
    return JSONObject(String(res, Charsets.UTF_8)).getString("id")
  }

  override fun update(fileId: String, bytes: ByteArray, mime: String) {
    call("PATCH", "$UPLOAD/files/$fileId?uploadType=media&fields=id", bytes, mime)
  }

  override fun delete(fileId: String) {
    try {
      call("DELETE", "$API/files/$fileId")
    } catch (e: HttpError) {
      if (e.code != 404) throw e
    }
  }

  /** The Google account's e-mail, shown under the switch. */
  fun email(): String? = runCatching {
    JSONObject(String(call("GET", "$API/about?fields=user(emailAddress)"), Charsets.UTF_8))
      .optJSONObject("user")?.optString("emailAddress", "")?.ifEmpty { null }
  }.getOrNull()

  class HttpError(val code: Int, message: String) : IOException(message)

  private fun call(method: String, url: String, body: ByteArray? = null, contentType: String? = null): ByteArray {
    val conn = URL(url).openConnection() as HttpURLConnection
    try {
      // HttpURLConnection knows no PATCH; Google APIs accept the override header.
      conn.requestMethod = if (method == "PATCH") "POST" else method
      if (method == "PATCH") conn.setRequestProperty("X-HTTP-Method-Override", "PATCH")
      conn.connectTimeout = TIMEOUT_MS
      conn.readTimeout = TIMEOUT_MS
      conn.setRequestProperty("Authorization", "Bearer $token")
      if (body != null) {
        conn.doOutput = true
        conn.setRequestProperty("Content-Type", contentType ?: "application/octet-stream")
        conn.setFixedLengthStreamingMode(body.size)
        conn.outputStream.use { it.write(body) }
      }
      val code = conn.responseCode
      if (code == 401) throw AuthExpired()
      if (code !in 200..299) {
        val err = conn.errorStream?.use { String(it.readBytes(), Charsets.UTF_8) }.orEmpty()
        throw HttpError(code, "Google Drive antwortet mit $code. ${err.take(200)}")
      }
      return if (code == 204) ByteArray(0) else conn.inputStream.use { it.readBytes() }
    } finally {
      conn.disconnect()
    }
  }

  private companion object {
    const val API = "https://www.googleapis.com/drive/v3"
    const val UPLOAD = "https://www.googleapis.com/upload/drive/v3"
    const val TIMEOUT_MS = 30_000
  }
}
