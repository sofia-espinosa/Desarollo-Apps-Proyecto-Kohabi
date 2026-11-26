import { configurarNotificaciones } from '@/lib/recordatorios'
import { TemaProvider, useTema } from '@/lib/tema'
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import * as SystemUI from 'expo-system-ui'
import { useEffect } from 'react'

configurarNotificaciones()

const Navegacion = () => {
    const { colors, oscuro } = useTema()

    useEffect(() => {
        SystemUI.setBackgroundColorAsync(colors.background).catch(() => {})
    }, [colors.background])

    const base = oscuro ? DarkTheme : DefaultTheme
    const tema = {
        ...base,
        colors: {
            ...base.colors,
            primary: colors.primary,
            background: colors.background,
            card: colors.card,
            text: colors.text,
            border: colors.border,
        },
    }

    return (
        <ThemeProvider value={tema}>
            <StatusBar style={oscuro ? 'light' : 'dark'} />
            <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }} />
        </ThemeProvider>
    )
}

const RootLayout = () => {
    return (
        <TemaProvider>
            <Navegacion />
        </TemaProvider>
    )
}

export default RootLayout
