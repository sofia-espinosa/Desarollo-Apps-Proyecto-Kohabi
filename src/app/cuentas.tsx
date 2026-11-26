import Chip from '@/components/Chip'
import Encabezado from '@/components/Encabezado'
import PagarCuenta from '@/components/PagarCuenta'
import { crearFormStyles } from '@/constants/formStyles'
import { Colores, estadosCuenta, IconName, radius } from '@/constants/theme'
import { useRecarga } from '@/lib/recarga'
import { useColors, useEstilos } from '@/lib/tema'
import { borrarCuentaService, desmarcarCuentaService, getCuentasService } from '@/services/cuentas'
import { getContextoService } from '@/services/hogar'
import { Contexto, Cuenta } from '@/types'
import { estadoCuenta, fechaDelMes, pagoDelMes } from '@/utils/calculos'
import { formatMonto, formatDiaMes, toFechaISO } from '@/utils/format'
import { Ionicons } from '@expo/vector-icons'
import { useFocusEffect, useRouter } from 'expo-router'
import { useCallback, useState } from 'react'
import { ActivityIndicator, Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

const CuentasScreen = () => {
    const colors = useColors()
    const styles = useEstilos(crearEstilos)
    const formStyles = useEstilos(crearFormStyles)
    const router = useRouter()

    const [contexto, setContexto] = useState<Contexto | null>(null)
    const [list, setList] = useState<Cuenta[]>([])
    const [pagando, setPagando] = useState<Cuenta | null>(null)
    const [loading, setLoading] = useState(true)

    const getCuentas = async (household_id: string) => {
        try {
            setList(await getCuentasService(household_id))
        } catch (e: any) {
            alert(e.message ?? 'No pudimos cargar las cuentas')
        }
    }

    const iniciar = useCallback(async () => {
        try {
            const ctx = await getContextoService()
            setContexto(ctx)
            if (ctx !== null && ctx.hogar !== null) {
                setList(await getCuentasService(ctx.hogar.id))
            }
        } catch (e: any) {
            alert(e.message ?? 'No pudimos cargar las cuentas')
        }
        setLoading(false)
    }, [])

    useFocusEffect(useCallback(() => {
        iniciar()
    }, [iniciar]))

    const recarga = useRecarga(iniciar)

    if (loading) {
        return <View style={formStyles.centrado}>
            <ActivityIndicator size={'large'} color={colors.primary} />
        </View>
    }

    if (contexto === null || contexto.hogar === null) {
        return <SafeAreaView style={{ flex: 1, padding: 16 }}>
            <Encabezado title="Cuentas fijas" />
            <Text style={formStyles.vacio}>Las cuentas fijas aparecen cuando perteneces a un hogar</Text>
        </SafeAreaView>
    }

    const hogarId = contexto.hogar.id

    //Acciones
    const tocar = (cuenta: Cuenta) => {
        const pago = pagoDelMes(cuenta)
        if (pago === undefined) {
            setPagando(cuenta)
            return
        }
        const aviso = pago.expense_id !== null ? ' El gasto común que se creó al pagarla también se borra.' : ''
        Alert.alert('Marcar como pendiente', `¿Desmarcar el pago de ${cuenta.name} de este mes?${aviso}`, [
            { text: 'Cancelar', style: 'cancel' },
            {
                text: 'Desmarcar',
                style: 'destructive',
                onPress: async () => {
                    try {
                        await desmarcarCuentaService(pago.id)
                        getCuentas(hogarId)
                    } catch (e: any) {
                        alert(e.message ?? 'No pudimos actualizar la cuenta')
                    }
                },
            },
        ])
    }

    const opciones = (cuenta: Cuenta) => {
        Alert.alert(cuenta.name, '¿Qué quieres hacer?', [
            { text: 'Editar', onPress: () => router.push({ pathname: '/cuenta', params: { id: cuenta.id } }) },
            { text: 'Borrar', style: 'destructive', onPress: () => borrar(cuenta) },
            { text: 'Cancelar', style: 'cancel' },
        ])
    }

    const borrar = (cuenta: Cuenta) => {
        Alert.alert('Borrar cuenta', `¿Borrar "${cuenta.name}"? Los gastos que ya se registraron se mantienen.`, [
            { text: 'Cancelar', style: 'cancel' },
            {
                text: 'Borrar',
                style: 'destructive',
                onPress: async () => {
                    try {
                        await borrarCuentaService(cuenta.id)
                        getCuentas(hogarId)
                    } catch (e: any) {
                        alert(e.message ?? 'No pudimos borrar la cuenta')
                    }
                },
            },
        ])
    }

    const textoDivision = (cuenta: Cuenta) => {
        if (cuenta.split_mode === null) return 'Sin dividir'
        const cantidad = Object.keys(cuenta.split_values).length
        if (cantidad === 1) return 'La paga 1 persona'
        return cuenta.split_mode === 'sueldo' ? `Se divide entre ${cantidad} según sueldo` : `Se divide entre ${cantidad}`
    }

    return (
        <SafeAreaView style={{ flex: 1 }}>
            <FlatList
                data={list}
                keyExtractor={(item) => item.id}
                contentContainerStyle={formStyles.contenido}
                refreshControl={recarga}
                ListHeaderComponent={
                    <View>
                        <Encabezado title="Cuentas fijas" />
                        <Pressable
                            onPress={() => router.push('/cuenta')}
                            style={({ pressed }) => [formStyles.button, { marginTop: 8, opacity: pressed ? 0.7 : 1 }]}>
                            <Text style={formStyles.buttonText}>Nueva cuenta</Text>
                        </Pressable>
                        <Text style={styles.ayuda}>Toca una cuenta para pagarla este mes. Mantén presionado para editarla o borrarla.</Text>
                    </View>
                }
                renderItem={({ item }) => {
                    const estado = estadosCuenta(colors)[estadoCuenta(item)]
                    return (
                        <Pressable
                            onPress={() => tocar(item)}
                            onLongPress={() => opciones(item)}
                            style={({ pressed }) => [styles.item, { opacity: pressed ? 0.7 : 1 }]}>
                            <View style={styles.icono}>
                                <Ionicons name={item.icon as IconName} size={18} color={colors.primary} />
                            </View>
                            <View style={{ flex: 1 }}>
                                <Text style={styles.nombre}>{item.name}</Text>
                                <Text style={styles.detalle}>
                                    {formatDiaMes(toFechaISO(fechaDelMes(item)))} · {formatMonto(pagoDelMes(item)?.amount ?? item.amount)}
                                </Text>
                                <Text style={styles.detalle}>{textoDivision(item)}</Text>
                            </View>
                            <Chip label={estado.label} color={estado.color} background={estado.background} />
                        </Pressable>
                    )
                }}
                ListEmptyComponent={() => <Text style={formStyles.vacio}>No hay cuentas registradas</Text>}
            />

            {pagando !== null && (
                <PagarCuenta
                    cuenta={pagando}
                    contexto={contexto}
                    onClose={() => setPagando(null)}
                    onPagada={() => {
                        setPagando(null)
                        getCuentas(hogarId)
                    }}
                />
            )}
        </SafeAreaView>
    )
}

const crearEstilos = (colors: Colores) => StyleSheet.create({
    ayuda: {
        fontSize: 12,
        color: colors.textMuted,
        marginTop: 16,
        marginBottom: 10,
    },
    item: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        backgroundColor: colors.card,
        borderRadius: radius.md,
        padding: 12,
        marginBottom: 8,
        ...colors.sombra,
    },
    icono: {
        width: 36,
        height: 36,
        borderRadius: radius.sm,
        backgroundColor: colors.primarySoft,
        alignItems: 'center',
        justifyContent: 'center',
    },
    nombre: {
        fontSize: 15,
        fontWeight: '600',
        color: colors.text,
    },
    detalle: {
        fontSize: 12,
        color: colors.textMuted,
        marginTop: 2,
    },
})

export default CuentasScreen
