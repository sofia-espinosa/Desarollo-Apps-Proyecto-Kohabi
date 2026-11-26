import Avatar from '@/components/Avatar'
import Encabezado from '@/components/Encabezado'
import SelectorFecha from '@/components/SelectorFecha'
import { crearFormStyles } from '@/constants/formStyles'
import { Colores, radius } from '@/constants/theme'
import { useColors, useEstilos } from '@/lib/tema'
import { crearPagoService, getGastosService, getPagosService } from '@/services/gastos'
import { getContextoService } from '@/services/hogar'
import { Contexto } from '@/types'
import { calcularSaldos } from '@/utils/calculos'
import { fechaConHoraActual, formatMonto, simboloMoneda } from '@/utils/format'
import { Ionicons } from '@expo/vector-icons'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useEffect, useState } from 'react'
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

type Sentido = 'pague' | 'recibi'

const PagoScreen = () => {
    const colors = useColors()
    const styles = useEstilos(crearEstilos)
    const formStyles = useEstilos(crearFormStyles)
    const router = useRouter()
    const params = useLocalSearchParams<{ miembro?: string }>()

    const [contexto, setContexto] = useState<Contexto | null>(null)
    const [saldos, setSaldos] = useState<Record<string, number>>({})
    const [sentido, setSentido] = useState<Sentido>('pague')
    const [miembro, setMiembro] = useState(params.miembro ?? '')
    const [monto, setMonto] = useState('')
    const [fecha, setFecha] = useState(new Date())
    const [loading, setLoading] = useState(true)
    const [guardando, setGuardando] = useState(false)

    useEffect(() => {
        async function getDatos() {
            try {
                const ctx = await getContextoService()
                setContexto(ctx)
                if (ctx !== null && ctx.hogar !== null) {
                    const [gastos, pagos] = await Promise.all([getGastosService(), getPagosService(ctx.hogar.id)])
                    const calculados = calcularSaldos(gastos, pagos, ctx.userId)
                    setSaldos(calculados)
                    if (params.miembro !== undefined && (calculados[params.miembro] ?? 0) > 0) {
                        setSentido('recibi')
                    }
                }
            } catch (e: any) {
                alert(e.message ?? 'No pudimos cargar los saldos')
            }
            setLoading(false)
        }
        getDatos()
    }, [params.miembro])

    if (loading) {
        return <View style={formStyles.centrado}>
            <ActivityIndicator size={'large'} color={colors.primary} />
        </View>
    }

    if (contexto === null || contexto.hogar === null) {
        return <SafeAreaView style={{ flex: 1, padding: 16 }}>
            <Encabezado title="Pago o aporte" />
            <Text style={formStyles.vacio}>Los pagos entre miembros aparecen cuando perteneces a un hogar</Text>
        </SafeAreaView>
    }

    const { miembros, hogar, userId } = contexto
    const otros = miembros.filter((m) => m.id !== userId)
    const amount = parseInt(monto.replace(/\D/g, ''), 10) || 0
    const elegido = otros.find((m) => m.id === miembro)

    const pendiente = (id: string) => {
        const saldo = saldos[id] ?? 0
        return sentido === 'pague' ? Math.max(-saldo, 0) : Math.max(saldo, 0)
    }

    const textoSaldo = (id: string) => {
        const saldo = saldos[id] ?? 0
        if (saldo > 0) return `Te debe ${formatMonto(saldo)}`
        if (saldo < 0) return `Le debes ${formatMonto(-saldo)}`
        return 'Al día'
    }

    //Acciones
    const guardar = async () => {
        if (elegido === undefined) {
            alert(sentido === 'pague' ? 'Elige a quién le pagaste' : 'Elige quién te pagó')
            return
        }
        if (amount <= 0) {
            alert('Escribe el monto')
            return
        }
        setGuardando(true)
        try {
            if (sentido === 'pague') {
                await crearPagoService(hogar.id, userId, elegido.id, amount, fechaConHoraActual(fecha))
            } else {
                await crearPagoService(hogar.id, elegido.id, userId, amount, fechaConHoraActual(fecha))
            }
            router.back()
        } catch (e: any) {
            alert(e.message ?? 'No pudimos registrar el pago')
            setGuardando(false)
        }
    }

    return (
        <SafeAreaView style={{ flex: 1 }}>
            <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
                <ScrollView contentContainerStyle={formStyles.contenido} keyboardShouldPersistTaps="handled">
                    <Encabezado title="Pago o aporte" />

                    {/*Sentido del pago*/}
                    <View style={styles.selector}>
                        <Pressable
                            onPress={() => setSentido('pague')}
                            style={[styles.opcion, sentido === 'pague' && styles.opcionActiva]}>
                            <Text style={[styles.opcionTexto, sentido === 'pague' && styles.opcionTextoActivo]}>Yo pagué</Text>
                        </Pressable>
                        <Pressable
                            onPress={() => setSentido('recibi')}
                            style={[styles.opcion, sentido === 'recibi' && styles.opcionActiva]}>
                            <Text style={[styles.opcionTexto, sentido === 'recibi' && styles.opcionTextoActivo]}>Me pagaron</Text>
                        </Pressable>
                    </View>

                    {/*Miembro*/}
                    <Text style={formStyles.etiqueta}>{sentido === 'pague' ? '¿A quién le pagaste?' : '¿Quién te pagó?'}</Text>
                    {otros.length === 0 && <Text style={styles.ayuda}>Aún no hay otros miembros en el hogar</Text>}
                    {otros.length > 0 && <View style={styles.lista}>
                        {otros.map((m) => {
                            const activo = miembro === m.id
                            return (
                                <Pressable
                                    key={m.id}
                                    onPress={() => setMiembro(m.id)}
                                    style={({ pressed }) => [styles.fila, { opacity: pressed ? 0.7 : 1 }]}>
                                    <Avatar name={m.name} color={m.color} />
                                    <View style={{ flex: 1 }}>
                                        <Text style={styles.nombre} numberOfLines={1}>{m.name}</Text>
                                        <Text style={styles.ayuda}>{textoSaldo(m.id)}</Text>
                                    </View>
                                    <Ionicons
                                        name={activo ? 'radio-button-on' : 'radio-button-off'}
                                        size={22}
                                        color={activo ? colors.primary : colors.textMuted} />
                                </Pressable>
                            )
                        })}
                    </View>}

                    {/*Monto*/}
                    <Text style={formStyles.etiqueta}>Monto</Text>
                    <TextInput
                        placeholder={simboloMoneda() + '0'}
                        placeholderTextColor={colors.textMuted}
                        value={amount > 0 ? formatMonto(amount) : ''}
                        onChangeText={setMonto}
                        keyboardType='number-pad'
                        style={formStyles.input}
                    />
                    {elegido !== undefined && pendiente(elegido.id) > 0 && (
                        <Pressable onPress={() => setMonto(pendiente(elegido.id).toString())} style={styles.sugerencia}>
                            <Text style={styles.link}>Usar lo pendiente: {formatMonto(pendiente(elegido.id))}</Text>
                        </Pressable>
                    )}

                    <Text style={formStyles.etiqueta}>Fecha</Text>
                    <SelectorFecha fecha={fecha} onChange={setFecha} />

                    <Pressable
                        onPress={guardar}
                        disabled={guardando}
                        style={({ pressed }) => [formStyles.button, { opacity: pressed || guardando ? 0.7 : 1 }]}>
                        {guardando
                            ? <ActivityIndicator color={colors.white} />
                            : <Text style={formStyles.buttonText}>Registrar pago</Text>}
                    </Pressable>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    )
}

const crearEstilos = (colors: Colores) => StyleSheet.create({
    selector: {
        flexDirection: 'row',
        backgroundColor: colors.border,
        borderRadius: radius.md,
        padding: 4,
        marginTop: 8,
    },
    opcion: {
        flex: 1,
        alignItems: 'center',
        paddingVertical: 10,
        borderRadius: radius.sm,
    },
    opcionActiva: {
        backgroundColor: colors.card,
    },
    opcionTexto: {
        color: colors.textMuted,
        fontWeight: '500',
    },
    opcionTextoActivo: {
        color: colors.primary,
        fontWeight: '700',
    },
    lista: {
        backgroundColor: colors.card,
        borderRadius: radius.md,
        paddingHorizontal: 12,
        paddingVertical: 4,
    },
    fila: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingVertical: 10,
    },
    nombre: {
        fontWeight: '500',
        color: colors.text,
    },
    ayuda: {
        fontSize: 12,
        color: colors.textMuted,
        marginTop: 2,
    },
    sugerencia: {
        alignSelf: 'flex-start',
        marginTop: 10,
    },
    link: {
        color: colors.primary,
        fontWeight: '600',
    },
})

export default PagoScreen
