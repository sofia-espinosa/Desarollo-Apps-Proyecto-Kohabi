import Encabezado from '@/components/Encabezado'
import { crearFormStyles } from '@/constants/formStyles'
import { Colores } from '@/constants/theme'
import { useColors, useEstilos } from '@/lib/tema'
import { enviarCodigoService, restablecerPasswordService } from '@/services'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useState } from 'react'
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

const RecuperarScreen = () => {
    const colors = useColors()
    const styles = useEstilos(crearEstilos)
    const formStyles = useEstilos(crearFormStyles)
    const router = useRouter()
    const params = useLocalSearchParams<{ email?: string }>()

    const [email, setEmail] = useState(params.email ?? '')
    const [codigo, setCodigo] = useState('')
    const [password, setPassword] = useState('')
    const [enviado, setEnviado] = useState(false)
    const [enviando, setEnviando] = useState(false)

    //Acciones
    const enviarCodigo = async () => {
        if (email.trim() === '') {
            alert('Escribe tu correo')
            return
        }
        setEnviando(true)
        try {
            await enviarCodigoService(email.trim())
            setEnviado(true)
        } catch (e: any) {
            alert(e.message ?? 'No pudimos enviar el código')
        }
        setEnviando(false)
    }

    const restablecer = async () => {
        if (codigo.trim() === '') {
            alert('Escribe el código que te llegó al correo')
            return
        }
        if (password.length < 6) {
            alert('La contraseña debe tener al menos 6 caracteres')
            return
        }
        setEnviando(true)
        try {
            await restablecerPasswordService(email.trim(), codigo.trim(), password)
            alert('Listo, tu contraseña quedó cambiada')
            router.replace('/(tabs)/home')
        } catch (e: any) {
            alert(e.message ?? 'No pudimos cambiar tu contraseña')
            setEnviando(false)
        }
    }

    return (
        <SafeAreaView style={{ flex: 1 }}>
            <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
                <ScrollView contentContainerStyle={formStyles.contenido} keyboardShouldPersistTaps="handled">
                    <Encabezado title="Recuperar contraseña" />

                    <Text style={formStyles.etiqueta}>Correo</Text>
                    <TextInput
                        placeholder='tucorreo@mail.com'
                        placeholderTextColor={colors.textMuted}
                        value={email}
                        onChangeText={setEmail}
                        editable={!enviado}
                        keyboardType='email-address'
                        autoCapitalize='none'
                        autoCorrect={false}
                        style={[formStyles.input, enviado && { color: colors.textMuted }]}
                    />

                    {!enviado ? (
                        <>
                            <Text style={styles.ayuda}>Te enviaremos un código para crear una contraseña nueva.</Text>
                            <Pressable
                                onPress={enviarCodigo}
                                disabled={enviando}
                                style={({ pressed }) => [formStyles.button, { opacity: pressed || enviando ? 0.7 : 1 }]}>
                                {enviando
                                    ? <ActivityIndicator color={colors.white} />
                                    : <Text style={formStyles.buttonText}>Enviar código</Text>}
                            </Pressable>
                        </>
                    ) : (
                        <>
                            <Text style={styles.ayuda}>Revisa tu correo, también la carpeta de spam.</Text>

                            <Text style={formStyles.etiqueta}>Código</Text>
                            <TextInput
                                placeholder='123456'
                                placeholderTextColor={colors.textMuted}
                                value={codigo}
                                onChangeText={(texto) => setCodigo(texto.replace(/\D/g, ''))}
                                keyboardType='number-pad'
                                maxLength={10}
                                style={formStyles.input}
                            />

                            <Text style={formStyles.etiqueta}>Contraseña nueva</Text>
                            <TextInput
                                placeholder='Al menos 6 caracteres'
                                placeholderTextColor={colors.textMuted}
                                value={password}
                                onChangeText={setPassword}
                                secureTextEntry={true}
                                autoCapitalize='none'
                                style={formStyles.input}
                            />

                            <Pressable
                                onPress={restablecer}
                                disabled={enviando}
                                style={({ pressed }) => [formStyles.button, { opacity: pressed || enviando ? 0.7 : 1 }]}>
                                {enviando
                                    ? <ActivityIndicator color={colors.white} />
                                    : <Text style={formStyles.buttonText}>Cambiar contraseña</Text>}
                            </Pressable>

                            <Pressable onPress={enviarCodigo} disabled={enviando} style={styles.reenviar}>
                                <Text style={styles.link}>Reenviar código</Text>
                            </Pressable>
                        </>
                    )}
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    )
}

const crearEstilos = (colors: Colores) => StyleSheet.create({
    ayuda: {
        fontSize: 12,
        color: colors.textMuted,
        marginTop: 6,
    },
    reenviar: {
        alignSelf: 'center',
        marginTop: 16,
    },
    link: {
        color: colors.primary,
        fontWeight: '600',
    },
})

export default RecuperarScreen
