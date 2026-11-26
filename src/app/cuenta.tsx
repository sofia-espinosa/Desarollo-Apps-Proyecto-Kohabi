import Avatar from '@/components/Avatar'
import Encabezado from '@/components/Encabezado'
import { crearFormStyles } from '@/constants/formStyles'
import { Colores, IconName, radius } from '@/constants/theme'
import { useColors, useEstilos } from '@/lib/tema'
import { crearCuentaService, editarCuentaService, getCuentaService } from '@/services/cuentas'
import { getContextoService, getProporcionesService } from '@/services/hogar'
import { Contexto, ModoCuenta } from '@/types'
import { dividirGasto, modosCuenta } from '@/utils/division'
import { formatMonto, parseFecha, simboloMoneda, toFechaISO } from '@/utils/format'
import { Ionicons } from '@expo/vector-icons'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useEffect, useState } from 'react'
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

const iconos: IconName[] = ['home-outline', 'flash-outline', 'water-outline', 'flame-outline', 'wifi-outline', 'tv-outline', 'phone-portrait-outline', 'receipt-outline']

const sufijos: Record<ModoCuenta, string> = {
    iguales: '',
    porcentajes: '%',
    partes: 'partes',
    sueldo: '',
}

const enMes = (anio: number, mes: number, dia: number) =>
    new Date(anio, mes, Math.min(dia, new Date(anio, mes + 1, 0).getDate()))

const proximaFecha = (dia: number) => {
    const hoy = new Date()
    const esteMes = enMes(hoy.getFullYear(), hoy.getMonth(), dia)
    return esteMes.getDate() >= hoy.getDate() ? esteMes : enMes(hoy.getFullYear(), hoy.getMonth() + 1, dia)
}

const CuentaScreen = () => {
    const colors = useColors()
    const styles = useEstilos(crearEstilos)
    const formStyles = useEstilos(crearFormStyles)
    const router = useRouter()
    const { id } = useLocalSearchParams<{ id?: string }>()
    const editando = id !== undefined

    const [contexto, setContexto] = useState<Contexto | null>(null)
    const [name, setName] = useState('')
    const [icon, setIcon] = useState<IconName>('receipt-outline')
    const [monto, setMonto] = useState('')
    const [dia, setDia] = useState('')
    const [dividir, setDividir] = useState(true)
    const [modo, setModo] = useState<ModoCuenta>('iguales')
    const [valores, setValores] = useState<Record<string, string>>({})
    const [proporciones, setProporciones] = useState<Record<string, string>>({})
    const [loading, setLoading] = useState(true)
    const [guardando, setGuardando] = useState(false)
    const [inicio, setInicio] = useState<Date | null>(null)

    useEffect(() => {
        async function getDatos() {
            try {
                const ctx = await getContextoService()
                setContexto(ctx)
                if (ctx === null) return
                const todos = Object.fromEntries(ctx.miembros.map((m) => [m.id, '1']))
                if (id === undefined) {
                    setValores(todos)
                    return
                }
                const cuenta = await getCuentaService(id)
                const fecha = parseFecha(cuenta.due_date)
                setName(cuenta.name)
                setIcon(cuenta.icon as IconName)
                setMonto(cuenta.amount.toString())
                setDia(cuenta.due_day.toString())
                setInicio(fecha)
                if (cuenta.split_mode === null) {
                    setDividir(false)
                    setValores(todos)
                    return
                }
                const conCasillas = cuenta.split_mode === 'iguales' || cuenta.split_mode === 'sueldo'
                const base = Object.fromEntries(ctx.miembros.map((m) => [m.id, conCasillas ? '0' : '']))
                setModo(cuenta.split_mode)
                setValores({ ...base, ...cuenta.split_values })
                if (cuenta.split_mode === 'sueldo' && ctx.hogar !== null) {
                    setProporciones(await getProporcionesService(ctx.hogar.id))
                }
            } catch (e: any) {
                alert(e.message ?? 'No pudimos cargar la cuenta')
                if (id !== undefined) router.back()
            } finally {
                setLoading(false)
            }
        }
        getDatos()
    }, [id, router])

    if (loading) {
        return <View style={formStyles.centrado}>
            <ActivityIndicator size={'large'} color={colors.primary} />
        </View>
    }

    if (contexto === null || contexto.hogar === null) {
        return <SafeAreaView style={{ flex: 1, padding: 16 }}>
            <Encabezado title={editando ? 'Editar cuenta fija' : 'Nueva cuenta fija'} />
            <Text style={formStyles.vacio}>Las cuentas fijas aparecen cuando perteneces a un hogar</Text>
        </SafeAreaView>
    }

    const { miembros, hogar, userId } = contexto
    const amount = parseInt(monto.replace(/\D/g, ''), 10) || 0
    const incluidos = Object.keys(valores).filter((id) => (parseFloat(valores[id]) || 0) > 0)
    const conCasillas = modo === 'iguales' || modo === 'sueldo'
    const division = dividirGasto(
        amount,
        modo,
        conCasillas ? incluidos : miembros.map((m) => m.id),
        modo === 'sueldo' ? proporciones : valores,
        userId,
    )

    //Acciones
    const cambiarModo = async (nuevo: ModoCuenta) => {
        setModo(nuevo)
        const todos = Object.fromEntries(miembros.map((m) => [m.id, '1']))
        setValores(nuevo === 'iguales' || nuevo === 'sueldo' ? todos : {})
        if (nuevo === 'sueldo') {
            try {
                setProporciones(await getProporcionesService(hogar.id))
            } catch (e: any) {
                alert(e.message ?? 'No pudimos calcular la división por sueldo')
            }
        }
    }

    const alternarMiembro = (id: string) => {
        setValores({ ...valores, [id]: valores[id] === '1' ? '0' : '1' })
    }

    const guardar = async () => {
        const numeroDia = parseInt(dia, 10)
        if (name.trim() === '' || amount <= 0) {
            alert('Completa el nombre y el monto')
            return
        }
        if (isNaN(numeroDia) || numeroDia < 1 || numeroDia > 31) {
            alert('El día de pago debe estar entre 1 y 31')
            return
        }
        if (dividir && incluidos.length === 0) {
            alert('Elige al menos un miembro para dividir la cuenta')
            return
        }
        if (dividir && division.error !== '') {
            alert(division.error)
            return
        }

        const cuenta = {
            name: name.trim(),
            icon,
            amount,
            due_date: toFechaISO(inicio !== null
                ? enMes(inicio.getFullYear(), inicio.getMonth(), numeroDia)
                : proximaFecha(numeroDia)),
            due_day: numeroDia,
            split_mode: dividir ? modo : null,
            split_values: dividir ? Object.fromEntries(incluidos.map((miembro) => [miembro, valores[miembro]])) : {},
        }

        setGuardando(true)
        try {
            if (id !== undefined) {
                await editarCuentaService(id, cuenta)
            } else {
                await crearCuentaService(hogar.id, cuenta)
            }
            router.back()
        } catch (e: any) {
            alert(e.message ?? 'No pudimos guardar la cuenta')
            setGuardando(false)
        }
    }

    return (
        <SafeAreaView style={{ flex: 1 }}>
            <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
                <ScrollView contentContainerStyle={formStyles.contenido} keyboardShouldPersistTaps="handled">
                    <Encabezado title={editando ? 'Editar cuenta fija' : 'Nueva cuenta fija'} />

                    {/*Datos de la cuenta*/}
                    <Text style={formStyles.etiqueta}>Nombre</Text>
                    <TextInput
                        placeholder='Luz, Internet, Arriendo...'
                        placeholderTextColor={colors.textMuted}
                        value={name}
                        onChangeText={setName}
                        style={formStyles.input}
                    />

                    <Text style={formStyles.etiqueta}>Ícono</Text>
                    <View style={formStyles.opciones}>
                        {iconos.map((nombre) => (
                            <Pressable
                                key={nombre}
                                onPress={() => setIcon(nombre)}
                                style={[styles.icono, icon === nombre && formStyles.opcionActiva]}>
                                <Ionicons name={nombre} size={20} color={icon === nombre ? colors.white : colors.textMuted} />
                            </Pressable>
                        ))}
                    </View>

                    <View style={styles.dos}>
                        <View style={{ flex: 1 }}>
                            <Text style={formStyles.etiqueta}>Monto</Text>
                            <TextInput
                                placeholder={simboloMoneda() + '0'}
                                placeholderTextColor={colors.textMuted}
                                value={amount > 0 ? formatMonto(amount) : ''}
                                onChangeText={setMonto}
                                keyboardType='number-pad'
                                style={formStyles.input}
                            />
                        </View>
                        <View style={{ flex: 1 }}>
                            <Text style={formStyles.etiqueta}>Día de pago</Text>
                            <TextInput
                                placeholder='1 al 31'
                                placeholderTextColor={colors.textMuted}
                                value={dia}
                                onChangeText={setDia}
                                keyboardType='number-pad'
                                maxLength={2}
                                style={formStyles.input}
                            />
                        </View>
                    </View>
                    <Text style={styles.ayuda}>
                        {editando
                            ? 'Los cambios se aplican desde este mes. Los pagos de meses anteriores se mantienen.'
                            : 'Se repite todos los meses ese día. Si el monto cambia, lo ajustas al pagarla.'}
                    </Text>

                    {/*División entre miembros*/}
                    <View style={styles.interruptor}>
                        <Text style={styles.interruptorTexto}>Dividir entre miembros</Text>
                        <Switch
                            value={dividir}
                            onValueChange={setDividir}
                            trackColor={{ true: colors.primary, false: colors.border }}
                            thumbColor={colors.white}
                        />
                    </View>

                    {dividir && (
                        <>
                            <View style={formStyles.opciones}>
                                {modosCuenta.map((m) => (
                                    <Pressable
                                        key={m.key}
                                        onPress={() => cambiarModo(m.key)}
                                        style={[formStyles.opcion, modo === m.key && formStyles.opcionActiva]}>
                                        <Text style={[formStyles.opcionTexto, modo === m.key && formStyles.opcionTextoActivo]}>{m.label}</Text>
                                    </Pressable>
                                ))}
                            </View>

                            <View style={styles.division}>
                                {miembros.map((miembro) => {
                                    const parte = division.divisiones.find((d) => d.user_id === miembro.id)
                                    return (
                                        <View key={miembro.id} style={styles.fila}>
                                            <Avatar name={miembro.name} color={miembro.color} />
                                            <Text style={styles.nombre} numberOfLines={1}>{miembro.id === userId ? 'Yo' : miembro.name}</Text>
                                            {conCasillas
                                                ? <Pressable onPress={() => alternarMiembro(miembro.id)} hitSlop={8}>
                                                    <Ionicons
                                                        name={valores[miembro.id] === '1' ? 'checkbox' : 'square-outline'}
                                                        size={24}
                                                        color={valores[miembro.id] === '1' ? colors.primary : colors.textMuted} />
                                                </Pressable>
                                                : <View style={styles.valor}>
                                                    <TextInput
                                                        placeholder='0'
                                                        placeholderTextColor={colors.textMuted}
                                                        value={valores[miembro.id] ?? ''}
                                                        onChangeText={(texto) => setValores({ ...valores, [miembro.id]: texto })}
                                                        keyboardType='number-pad'
                                                        style={styles.valorInput}
                                                    />
                                                    <Text style={styles.sufijo}>{sufijos[modo]}</Text>
                                                </View>}
                                            <Text style={styles.parte}>{formatMonto(parte ? parte.amount : 0)}</Text>
                                        </View>
                                    )
                                })}
                                {division.error !== '' && amount > 0 && <Text style={styles.error}>{division.error}</Text>}
                            </View>
                        </>
                    )}

                    <Pressable
                        onPress={guardar}
                        disabled={guardando}
                        style={({ pressed }) => [formStyles.button, { opacity: pressed || guardando ? 0.7 : 1 }]}>
                        {guardando
                            ? <ActivityIndicator color={colors.white} />
                            : <Text style={formStyles.buttonText}>Guardar cuenta</Text>}
                    </Pressable>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    )
}

const crearEstilos = (colors: Colores) => StyleSheet.create({
    icono: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: colors.border,
        alignItems: 'center',
        justifyContent: 'center',
    },
    dos: {
        flexDirection: 'row',
        gap: 8,
    },
    ayuda: {
        fontSize: 12,
        color: colors.textMuted,
        marginTop: 8,
    },
    interruptor: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginTop: 20,
        marginBottom: 10,
    },
    interruptorTexto: {
        fontWeight: '500',
        color: colors.text,
    },
    division: {
        backgroundColor: colors.card,
        borderRadius: radius.md,
        paddingHorizontal: 12,
        paddingVertical: 4,
        marginTop: 12,
    },
    fila: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        paddingVertical: 8,
    },
    nombre: {
        flex: 1,
        color: colors.text,
    },
    valor: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    valorInput: {
        minWidth: 64,
        textAlign: 'right',
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.sm,
        paddingHorizontal: 8,
        paddingVertical: 6,
        color: colors.text,
    },
    sufijo: {
        fontSize: 12,
        color: colors.textMuted,
        minWidth: 12,
    },
    parte: {
        minWidth: 76,
        textAlign: 'right',
        fontWeight: '600',
        color: colors.text,
    },
    error: {
        color: colors.danger,
        fontSize: 12,
        paddingBottom: 8,
    },
})

export default CuentaScreen
