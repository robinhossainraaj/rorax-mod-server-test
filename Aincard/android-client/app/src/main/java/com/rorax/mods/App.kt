package com.rorax.mods

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.provider.Settings
import android.widget.Toast
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Gamepad
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.Settings
import com.rorax.mods.screens.GamesScreen
import com.rorax.mods.screens.LoginScreen
import com.rorax.mods.screens.ProfileScreen
import com.rorax.mods.screens.SettingsScreen
import com.rorax.mods.services.FloaterService
import com.rorax.mods.ui.theme.AppTheme

@Composable
fun AppRoot() {
    var user by remember { mutableStateOf<String?>(null) }
    var expiry by remember { mutableStateOf("") }
    var screen by remember { mutableStateOf("games") }
    val context = LocalContext.current

    if (user == null) {
        LoginScreen(onOk = { u, e ->
            user = u
            expiry = e
            screen = "games"
        })
        return
    }

    val activeUser = user ?: ""

    Scaffold(
        bottomBar = {
            NavigationBar {
                val items = listOf(
                    "games" to "Games",
                    "profile" to "Profile",
                    "settings" to "Settings"
                )
                items.forEach { (route, label) ->
                    NavigationBarItem(
                        selected = screen == route,
                        onClick = { screen = route },
                        icon = {
                            Icon(
                                imageVector = when (route) {
                                    "games" -> Icons.Filled.Gamepad
                                    "profile" -> Icons.Filled.Person
                                    else -> Icons.Filled.Settings
                                },
                                contentDescription = label,
                                tint = if (screen == route) {
                                    MaterialTheme.colorScheme.primary
                                } else {
                                    MaterialTheme.colorScheme.onSurfaceVariant
                                }
                            )
                        },
                        label = { Text(label) }
                    )
                }
            }
        }
    ) { innerPadding ->
        Box(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
                .background(MaterialTheme.colorScheme.background)
        ) {
            when (screen) {
                "games" -> GamesScreen(onLaunch = { game -> launchGame(context, game) })
                "profile" -> ProfileScreen(
                    user = activeUser,
                    expiry = expiry,
                    hwid = Api.hwid(context),
                    onOpenSettings = { screen = "settings" }
                )
                "settings" -> SettingsScreen()
                else -> GamesScreen(onLaunch = { game -> launchGame(context, game) })
            }
        }
    }
}

private fun launchGame(context: Context, game: Game) {
    if (!Settings.canDrawOverlays(context)) {
        Toast.makeText(context, "Please grant overlay permission", Toast.LENGTH_LONG).show()
        val intent = Intent(
            Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
            Uri.parse("package:${context.packageName}")
        ).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        context.startActivity(intent)
        return
    }
    val intent = Intent(context, FloaterService::class.java).apply {
        putExtra("game", game.name)
        putExtra("packageName", game.packageName)
    }
    context.startForegroundService(intent)
}
