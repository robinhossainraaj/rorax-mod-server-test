package com.rorax.mods.screens

import android.content.Context
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material3.Icon
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedCard
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import com.rorax.mods.Api
import com.rorax.mods.ui.theme.AppTheme
import androidx.compose.foundation.layout.size

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun SettingsScreen() {
    val context = LocalContext.current
    val prefs = remember { context.getSharedPreferences("aincrad", Context.MODE_PRIVATE) }

    var base by remember { mutableStateOf(prefs.getString("baseUrl", Api.baseUrl) ?: Api.baseUrl) }
    var secure by remember { mutableStateOf(prefs.getBoolean("secure_mode", true)) }
    var emulator by remember { mutableStateOf(prefs.getBoolean("emulator_mode", false)) }
    var stream by remember { mutableStateOf(prefs.getBoolean("stream_mode", false)) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
    ) {
        TopAppBar(
            title = { Text(text = "Settings", style = MaterialTheme.typography.headlineSmall) }
        )

        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(horizontal = 12.dp, vertical = 16.dp)
        ) {
            OutlinedCard {
                Column(
                    modifier = Modifier.padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    OutlinedTextField(
                        value = base,
                        onValueChange = { base = it },
                        label = { Text("Server URL") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    TextButton(
                        onClick = {
                            val trimmed = base.trimEnd('/')
                            Api.baseUrl = trimmed
                            prefs.edit().putString("baseUrl", trimmed).apply()
                        }
                    ) {
                        Text("Save server URL")
                    }
                }
            }

            Spacer(Modifier.height(16.dp))

            OutlinedCard {
                Column(
                    modifier = Modifier.padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    SettingRow(
                        label = "Secure mode",
                        checked = secure,
                        onCheckedChange = { secure = it; prefs.edit().putBoolean("secure_mode", it).apply() }
                    )
                    SettingRow(
                        label = "Emulator mode",
                        checked = emulator,
                        onCheckedChange = { emulator = it; prefs.edit().putBoolean("emulator_mode", it).apply() }
                    )
                    SettingRow(
                        label = "Stream mode",
                        checked = stream,
                        onCheckedChange = { stream = it; prefs.edit().putBoolean("stream_mode", it).apply() }
                    )
                }
            }
        }
    }
}

@Composable
private fun SettingRow(
    label: String,
    checked: Boolean,
    onCheckedChange: (Boolean) -> Unit
) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Text(
            text = label,
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.onSurface,
            modifier = Modifier.weight(1f)
        )
        Switch(
            checked = checked,
            onCheckedChange = onCheckedChange
        )
    }
}
