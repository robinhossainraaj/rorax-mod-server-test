package com.rorax.mods.ui.theme

import androidx.compose.material3.ColorScheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.ui.graphics.Color

// RORAX MODS design tokens — generated from the ui-android skill.
// Brand seed direction: acid lime primary on near-black surfaces (dark-first).
// Light theme derived by inverting the same hue family.

val LightColors = lightColorScheme(
    primary = Color(0xFF55620E),
    onPrimary = Color(0xFFF6F7EC),
    primaryContainer = Color(0xFFE6EACB),
    onPrimaryContainer = Color(0xFF3E4709),
    secondary = Color(0xFF41558F),
    onSecondary = Color(0xFFF0F2FF),
    secondaryContainer = Color(0xFFD7DEFB),
    onSecondaryContainer = Color(0xFF1E2A52),
    tertiary = Color(0xFF0E7490),
    onTertiary = Color(0xFFE8FAFD),
    tertiaryContainer = Color(0xFFC4EBF2),
    onTertiaryContainer = Color(0xFF083540),
    background = Color(0xFFF7F8F2),
    onBackground = Color(0xFF171B12),
    surface = Color(0xFFF7F8F2),
    onSurface = Color(0xFF171B12),
    surfaceVariant = Color(0xFFE9ECDF),
    onSurfaceVariant = Color(0xFF5B6152),
    surfaceTint = Color(0xFF55620E),
    inverseSurface = Color(0xFF1B1E15),
    inverseOnSurface = Color(0xFFF7F8F2),
    surfaceContainerLowest = Color(0xFFFCFDF8),
    surfaceContainerLow = Color(0xFFF7F8F0),
    surfaceContainer = Color(0xFFF1F3E6),
    surfaceContainerHigh = Color(0xFFE9EBDD),
    surfaceContainerHighest = Color(0xFFE2E4D4),
    error = Color(0xFFC62828),
    onError = Color(0xFFFCE8E8),
    errorContainer = Color(0xFFF5C6C6),
    onErrorContainer = Color(0xFF7A1414),
    outline = Color(0xFF71755F),
    outlineVariant = Color(0xFFD0D3C0),
    scrim = Color(0xFF000000),
)

val DarkColors = darkColorScheme(
    primary = Color(0xFFC7F542),
    onPrimary = Color(0xFF151B06),
    primaryContainer = Color(0xFF3B4218),
    onPrimaryContainer = Color(0xFFC7F542),
    secondary = Color(0xFFA8B8FF),
    onSecondary = Color(0xFF0B1026),
    secondaryContainer = Color(0xFF2A3358),
    onSecondaryContainer = Color(0xFFE3E8FF),
    tertiary = Color(0xFF5BC8E8),
    onTertiary = Color(0xFF04222B),
    tertiaryContainer = Color(0xFF0B3A48),
    onTertiaryContainer = Color(0xFFC8EDF7),
    background = Color(0xFF0A0B0E),
    onBackground = Color(0xFFF2F4EC),
    surface = Color(0xFF0E1014),
    onSurface = Color(0xFFF2F4EC),
    surfaceVariant = Color(0xFF181B22),
    onSurfaceVariant = Color(0xFFB9BFC9),
    surfaceTint = Color(0xFFC7F542),
    inverseSurface = Color(0xFFF2F4EC),
    inverseOnSurface = Color(0xFF0E1014),
    surfaceContainerLowest = Color(0xFF090B0E),
    surfaceContainerLow = Color(0xFF0C0F13),
    surfaceContainer = Color(0xFF0F1217),
    surfaceContainerHigh = Color(0xFF14171D),
    surfaceContainerHighest = Color(0xFF191C23),
    error = Color(0xFFFF6B6B),
    onError = Color(0xFF2A0707),
    errorContainer = Color(0xFF4A1414),
    onErrorContainer = Color(0xFFFFDAD4),
    outline = Color(0xFF2A2E37),
    outlineVariant = Color(0xFF1F232B),
    scrim = Color(0xFF000000),
)

fun roraxColorScheme(isDark: Boolean): ColorScheme = if (isDark) DarkColors else LightColors
