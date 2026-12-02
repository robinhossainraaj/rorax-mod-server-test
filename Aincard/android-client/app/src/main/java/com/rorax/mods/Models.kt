package com.rorax.mods

data class Game(
    val name: String = "",
    val version: String = "",
    val packageName: String = "",
    val arch: String = "",
    val versionCode: String = "",
    val type: String = "",
    val image: String = "",
    val active: Boolean = true,
    val emulator: Boolean = false
)

data class UserInfo(
    val user: String = "",
    val expiry: String = "",
    val message: String = ""
)

data class ApiResult<T>(
    val ok: Boolean,
    val data: T? = null,
    val error: String? = null
)
