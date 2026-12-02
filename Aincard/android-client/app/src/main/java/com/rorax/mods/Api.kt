package com.rorax.mods

import android.content.Context
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import org.json.JSONObject
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL

object Api {

    const val TELEGRAM_URL = "https://t.me/my_dad_raaj"

    /** Base URL of the backend. Change in the app Settings screen. */
    var baseUrl: String = "http://192.168.1.10:3000"

    fun hwid(context: Context): String =
        Settings.Secure.getString(context.contentResolver, Settings.Secure.ANDROID_ID) ?: "unknown"

    private fun request(path: String, method: String = "GET", body: String? = null): String {
        val url = URL(baseUrl.trimEnd('/') + path)
        val conn = url.openConnection() as HttpURLConnection
        conn.requestMethod = method
        conn.connectTimeout = 10_000
        conn.readTimeout = 10_000
        if (body != null) {
            conn.doOutput = true
            conn.setRequestProperty("Content-Type", "application/json")
            conn.outputStream.use { it.write(body.toByteArray(Charsets.UTF_8)) }
        }
        val code = conn.responseCode
        val stream = if (code in 200..299) conn.inputStream else conn.errorStream
        val text = stream?.bufferedReader(Charsets.UTF_8)?.use { it.readText() } ?: ""
        conn.disconnect()
        if (code !in 200..299) throw IOException("HTTP $code: ${text.take(200)}")
        return text
    }

    /** Runs a call on a background thread and posts the result back to main. */
    fun <T> async(call: () -> ApiResult<T>, callback: (ApiResult<T>) -> Unit) {
        Thread {
            val result = try {
                call()
            } catch (e: Exception) {
                ApiResult<T>(ok = false, error = e.message ?: "Connection error")
            }
            Handler(Looper.getMainLooper()).post { callback(result) }
        }.start()
    }

    fun login(key: String, hwid: String): ApiResult<UserInfo> {
        val payload = JSONObject().put("key", key).put("hwid", hwid).toString()
        val json = JSONObject(request("/login", "POST", payload))
        val status = json.optString("status", "")
        if (status.equals("success", ignoreCase = true)) {
            return ApiResult(
                ok = true,
                data = UserInfo(
                    user = json.optString("user", "unknown"),
                    expiry = json.optString("expiry", "N/A"),
                    message = json.optString("message", "")
                )
            )
        }
        return ApiResult(ok = false, error = json.optString("message", "Login failed"))
    }

    fun games(): ApiResult<List<Game>> {
        val json = JSONObject(request("/games"))
        val array = json.optJSONArray("games") ?: return ApiResult(ok = true, data = emptyList())
        val list = ArrayList<Game>()
        for (i in 0 until array.length()) {
            val o = array.optJSONObject(i) ?: continue
            list.add(
                Game(
                    name = o.optString("name"),
                    version = o.optString("version"),
                    packageName = o.optString("packageName"),
                    arch = o.optString("arch"),
                    versionCode = o.optString("versionCode"),
                    type = o.optString("type"),
                    image = o.optString("image"),
                    active = o.optBoolean("active", true),
                    emulator = o.optBoolean("emulator", false)
                )
            )
        }
        return ApiResult(ok = true, data = list)
    }
}
