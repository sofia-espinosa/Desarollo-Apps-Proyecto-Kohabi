import Encabezado from '@/components/Encabezado'
import { crearFormStyles } from '@/constants/formStyles'
import { Colores, IconName, radius } from '@/constants/theme'
import { PreferenciaTema, useEstilos, useTema } from '@/lib/tema'
import { cambiarPasswordService } from '@/services'
import { getContextoService } from '@/services/hogar'
import { borrarSueldoService, editarPerfilService, getSueldoService, guardarSueldoService } from '@/services/perfil'
import { formatNumero, simboloMoneda } from '@/utils/format'
import { Ionicons } from '@expo/vector-icons'
import { useRouter } from 'expo-router'
import { useEffect, useState } from 'react'
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

const aNumero = (texto: string) => parseInt(texto.replace(/\D/g, ''), 10) || 0

const apariencias: { key: PreferenciaTema, label: string, icon: IconName }[] = [
    { key: 'sistema', label: 'Sistema', icon: 'phone-portrait-outline' },
    { key: 'claro', label: 'Claro', icon: 'sunny-outline' },
    { key: 'oscuro', label: 'Oscuro', icon: 'moon-outline' },
]

const PerfilScreen = () => {
    const { colors, preferencia, cambiarPreferencia } = useTema()
    const styles = useEstilos(crearEstilos)
    const formStyles = useEstilos(crearFormStyles)
    const router = useRouter()

    const [userId, setUserId] = useState('')
    const [name, setName] = useState('')
    const [presupuesto, setPresupuesto] = useState('')
    const [sueldo, setSueldo] = useState('')
    const [password, setPassword] = useState('')
    const [verPassword, setVerPassword] = useState(false)
    const [loading, setLoading] = useState(true)
    const [guardando, setGuardando] = useState(false)

    useEffect(() => {
        async function getPerfil() {
            try {
                const contexto = await getContextoService()
                if (contexto !== null) {
                    setUserId(contexto.userId)
                    setName(contexto.perfil.name)
                    setPresupuesto(contexto.perfil.monthly_budget.toString())
                    const monto = await getSueldoService(contexto.userId)
                    setSueldo(monto === null ? '' : monto.toString())
                }
            } catch (e: any) {
                alert(e.message ?? 'No pudimos cargar tu perfil')
            }
            setLoading(false)
        }
        getPerfil()
    }, [])

    if (loading) {
        return <View style={formStyles.centrado}>
            <ActivityIndicator size={'large'} color={colors.primary} />
        </View>
    }

    const guardar = async () => {
        if (name.trim() === '') {
            alert('Escribe tu nombre')
            return
        }
        if (password !== '' && password.length < 6) {
            alert('La contraseña nueva debe tener al menos 6 caracteres')
            return
        }
        setGuardando(true)
        try {
            await editarPerfilService(userId, name.trim(), aNumero(presupuesto))
            if (aNumero(sueldo) > 0) {
                await guardarSueldoService(userId, aNumero(sueldo))
            } else {
                await borrarSueldoService(userId)
            }
            if (password !== '') {
                await cambiarPasswordService(password)
            }
            router.back()
        } catch (e: any) {
            alert(e.message ?? 'No pudimos guardar tu perfil')
            setGuardando(false)
        }
    }

    return (
        <SafeAreaView style={{ flex: 1 }}>
            <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
                <ScrollView contentContainerStyle={formStyles.contenido} keyboardShouldPersistTaps="handled">
                    <Encabezado title="Mi perfil" />

                    <Text style={formStyles.etiqueta}>Nombre</Text>
                    <TextInput
                        value={name}
                        onChangeText={setName}
                        placeholder='Tu nombre'
                        placeholderTextColor={colors.textMuted}
                        style={formStyles.input}
                    />

                    <Text style={formStyles.etiqueta}>Presupuesto mensual</Text>
                    <TextInput
                        value={aNumero(presupuesto) > 0 ? simboloMoneda() + formatNumero(aNumero(presupuesto)) : ''}
                        onChangeText={setPresupuesto}
                        placeholder={simboloMoneda() + '0'}
                        placeholderTextColor={colors.textMuted}
                        keyboardType='number-pad'
                        style={formStyles.input}
                    />
                    <Text style={styles.ayuda}>Se compara con lo que gastas en el mes en Mis gastos.</Text>

                    <Text style={formStyles.etiqueta}>Sueldo mensual</Text>
                    <TextInput
                        value={aNumero(sueldo) > 0 ? simboloMoneda() + formatNumero(aNumero(sueldo)) : ''}
                        onChangeText={setSueldo}
                        placeholder='Opcional'
                        placeholderTextColor={colors.textMuted}
                        keyboardType='number-pad'
                        style={formStyles.input}
                    />
                    <Text style={styles.ayuda}>
                        Es privado: nadie más del hogar lo ve. Solo se usa para dividir gastos según sueldo,
                        donde cada uno ve únicamente cuánto le toca.
                    </Text>

                    <Text style={formStyles.etiqueta}>Cambiar contraseña</Text>
                    <View style={styles.campo}>
                        <TextInput
                            value={password}
                            onChangeText={setPassword}
                            secureTextEntry={!verPassword}
                            autoCapitalize='none'
                            style={styles.campoInput}
                        />
                        <Pressable onPress={() => setVerPassword(!verPassword)} hitSlop={8}>
                            <Ionicons name={verPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.textMuted} />
                        </Pressable>
                    </View>

                    <Text style={formStyles.etiqueta}>Apariencia</Text>
                    <View style={formStyles.opciones}>
                        {apariencias.map((opcion) => (
                            <Pressable
                                key={opcion.key}
                                onPress={() => cambiarPreferencia(opcion.key)}
                                style={[formStyles.opcion, preferencia === opcion.key && formStyles.opcionActiva]}>
                                <Ionicons
                                    name={opcion.icon}
                                    size={14}
                                    color={preferencia === opcion.key ? colors.white : colors.textMuted} />
                                <Text style={[formStyles.opcionTexto, preferencia === opcion.key && formStyles.opcionTextoActivo]}>
                                    {opcion.label}
                                </Text>
                            </Pressable>
                        ))}
                    </View>

                    <Pressable
                        onPress={guardar}
                        disabled={guardando}
                        style={({ pressed }) => [formStyles.button, { opacity: pressed || guardando ? 0.7 : 1 }]}>
                        {guardando
                            ? <ActivityIndicator color={colors.white} />
                            : <Text style={formStyles.buttonText}>Guardar</Text>}
                    </Pressable>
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
    campo: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        backgroundColor: colors.card,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.md,
        paddingHorizontal: 12,
    },
    campoInput: {
        flex: 1,
        paddingVertical: 12,
        color: colors.text,
    },
})

export default PerfilScreen
