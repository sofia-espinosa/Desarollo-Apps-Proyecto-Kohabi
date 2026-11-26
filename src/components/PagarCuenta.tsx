import Avatar from '@/components/Avatar'
import { crearFormStyles } from '@/constants/formStyles'
import { Colores, radius } from '@/constants/theme'
import { useColors, useEstilos } from '@/lib/tema'
import { pagarCuentaService } from '@/services/cuentas'
import { getProporcionesService } from '@/services/hogar'
import { Contexto, Cuenta } from '@/types'
import { fechaDelMes, periodoCuenta } from '@/utils/calculos'
import { dividirCuenta } from '@/utils/division'
import { formatMonto, nombreMes, simboloMoneda } from '@/utils/format'
import { useEffect, useState } from 'react'
import { ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'

type Props = {
    cuenta: Cuenta
    contexto: Contexto
    onClose: () => void
    onPagada: () => void
}

const PagarCuenta = ({ cuenta, contexto, onClose, onPagada }: Props) => {
    const colors = useColors()
    const styles = useEstilos(crearEstilos)
    const formStyles = useEstilos(crearFormStyles)
    const { miembros, userId } = contexto

    const [monto, setMonto] = useState(cuenta.amount.toString())
    const [pagador, setPagador] = useState(userId)
    const [guardando, setGuardando] = useState(false)
    const [proporciones, setProporciones] = useState<Record<string, string>>({})

    useEffect(() => {
        async function getProporciones() {
            try {
                setProporciones(await getProporcionesService(cuenta.household_id))
            } catch (e: any) {
                alert(e.message ?? 'No pudimos calcular la división por sueldo')
            }
        }
        if (cuenta.split_mode === 'sueldo') getProporciones()
    }, [cuenta])

    const amount = parseInt(monto.replace(/\D/g, ''), 10) || 0
    const division = dividirCuenta(cuenta, amount, miembros.map((m) => m.id), pagador, proporciones)
    const mes = nombreMes(fechaDelMes(cuenta))

    const pagar = async () => {
        if (amount <= 0) {
            alert('Ingresa el monto pagado')
            return
        }
        if (division.error !== '') {
            alert(division.error)
            return
        }
        setGuardando(true)
        try {
            await pagarCuentaService(cuenta, periodoCuenta(cuenta), pagador, amount, division.divisiones, `${cuenta.name} (${mes})`)
            onPagada()
        } catch (e: any) {
            alert(e.message ?? 'No pudimos registrar el pago')
        }
        setGuardando(false)
    }

    return (
        <Modal visible transparent animationType="slide" onRequestClose={onClose}>
            <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
                <Pressable style={styles.fondo} onPress={onClose} />
                <View style={styles.hoja}>
                    <ScrollView keyboardShouldPersistTaps="handled">
                        <Text style={styles.titulo}>Pagar {cuenta.name}</Text>
                        <Text style={styles.detalle}>Cuenta de {mes}</Text>

                        {/*Monto y pagador*/}
                        <Text style={formStyles.etiqueta}>Monto</Text>
                        <TextInput
                            value={amount > 0 ? formatMonto(amount) : ''}
                            onChangeText={setMonto}
                            placeholder={simboloMoneda() + '0'}
                            placeholderTextColor={colors.textMuted}
                            keyboardType='number-pad'
                            style={formStyles.input}
                        />

                        <Text style={formStyles.etiqueta}>¿Quién pagó?</Text>
                        <View style={formStyles.opciones}>
                            {miembros.map((miembro) => (
                                <Pressable
                                    key={miembro.id}
                                    onPress={() => setPagador(miembro.id)}
                                    style={[formStyles.opcion, styles.persona, pagador === miembro.id && formStyles.opcionActiva]}>
                                    <Avatar name={miembro.name} color={miembro.color} size={22} />
                                    <Text style={[formStyles.opcionTexto, pagador === miembro.id && formStyles.opcionTextoActivo]}>
                                        {miembro.id === userId ? 'Yo' : miembro.name}
                                    </Text>
                                </Pressable>
                            ))}
                        </View>

                        {/*Resumen de la división*/}
                        {cuenta.split_mode !== null && (
                            <View style={styles.division}>
                                {division.divisiones.map((parte) => {
                                    const miembro = miembros.find((m) => m.id === parte.user_id)
                                    if (miembro === undefined) return null
                                    return (
                                        <View key={parte.user_id} style={styles.fila}>
                                            <Avatar name={miembro.name} color={miembro.color} />
                                            <Text style={styles.nombre}>{miembro.id === userId ? 'Yo' : miembro.name}</Text>
                                            <Text style={styles.parte}>{formatMonto(parte.amount)}</Text>
                                        </View>
                                    )
                                })}
                                {division.error !== '' && <Text style={styles.error}>{division.error}</Text>}
                            </View>
                        )}
                        <Text style={styles.ayuda}>
                            {cuenta.split_mode !== null
                                ? 'Se registra como gasto común y se suma a los saldos del hogar.'
                                : 'Esta cuenta no se divide: solo queda marcada como pagada.'}
                        </Text>

                        <Pressable
                            onPress={pagar}
                            disabled={guardando}
                            style={({ pressed }) => [formStyles.button, { marginTop: 16, opacity: pressed || guardando ? 0.7 : 1 }]}>
                            {guardando
                                ? <ActivityIndicator color={colors.white} />
                                : <Text style={formStyles.buttonText}>Registrar pago</Text>}
                        </Pressable>
                    </ScrollView>
                </View>
            </KeyboardAvoidingView>
        </Modal>
    )
}

const crearEstilos = (colors: Colores) => StyleSheet.create({
    fondo: {
        flex: 1,
        backgroundColor: colors.overlay,
    },
    hoja: {
        maxHeight: '85%',
        backgroundColor: colors.background,
        borderTopLeftRadius: radius.lg,
        borderTopRightRadius: radius.lg,
        padding: 20,
        paddingBottom: 32,
    },
    titulo: {
        fontSize: 20,
        fontWeight: '700',
        color: colors.text,
    },
    detalle: {
        fontSize: 13,
        color: colors.textMuted,
        marginTop: 2,
    },
    persona: {
        paddingLeft: 6,
    },
    division: {
        backgroundColor: colors.card,
        borderRadius: radius.md,
        paddingHorizontal: 12,
        paddingVertical: 4,
        marginTop: 16,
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
    parte: {
        fontWeight: '600',
        color: colors.text,
    },
    error: {
        color: colors.danger,
        fontSize: 12,
        paddingBottom: 8,
    },
    ayuda: {
        fontSize: 12,
        color: colors.textMuted,
        marginTop: 12,
    },
})

export default PagarCuenta
