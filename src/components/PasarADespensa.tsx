import { crearFormStyles } from '@/constants/formStyles'
import { Colores, radius, ubicaciones, UbicacionKey } from '@/constants/theme'
import { useColors, useEstilos } from '@/lib/tema'
import { terminarCompraService } from '@/services/compras'
import { crearProductosService } from '@/services/despensa'
import { Compra, Contexto } from '@/types'
import { toFechaISO } from '@/utils/format'
import { Ionicons } from '@expo/vector-icons'
import { useState } from 'react'
import { ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'

type Props = {
    comprados: Compra[]
    contexto: Contexto
    onClose: () => void
    onTerminada: () => void
}

type Opciones = {
    incluir: boolean
    location: UbicacionKey
    dias: string
}

const PasarADespensa = ({ comprados, contexto, onClose, onTerminada }: Props) => {
    const colors = useColors()
    const styles = useEstilos(crearEstilos)
    const formStyles = useEstilos(crearFormStyles)
    const [opciones, setOpciones] = useState<Record<string, Opciones>>(() =>
        Object.fromEntries(comprados.map((item) => [item.id, { incluir: true, location: 'refrigerador', dias: '' }])))
    const [guardando, setGuardando] = useState(false)

    if (contexto.hogar === null) return null
    const hogarId = contexto.hogar.id

    const cambiar = (id: string, cambio: Partial<Opciones>) => {
        setOpciones({ ...opciones, [id]: { ...opciones[id], ...cambio } })
    }

    const terminar = async (guardar: boolean) => {
        const elegidos = comprados.filter((item) => opciones[item.id]?.incluir)
        for (const item of elegidos) {
            const dias = opciones[item.id].dias.trim()
            if (dias !== '' && isNaN(parseInt(dias, 10))) {
                alert(`Los días para vencer de ${item.name} deben ser un número`)
                return
            }
        }

        setGuardando(true)
        try {
            if (guardar && elegidos.length > 0) {
                await crearProductosService(hogarId, contexto.userId, elegidos.map((item) => {
                    const { location, dias } = opciones[item.id]
                    let expires_at: string | null = null
                    if (dias.trim() !== '') {
                        const fecha = new Date()
                        fecha.setDate(fecha.getDate() + parseInt(dias, 10))
                        expires_at = toFechaISO(fecha)
                    }
                    return { name: item.name, quantity: null, unit: 'un' as const, location, expires_at, type: 'common' as const }
                }))
            }
            await terminarCompraService(hogarId)
            onTerminada()
        } catch (e: any) {
            alert(e.message ?? 'No pudimos terminar la compra')
        }
        setGuardando(false)
    }

    const cantidad = comprados.filter((item) => opciones[item.id]?.incluir).length

    return (
        <Modal visible transparent animationType="slide" onRequestClose={onClose}>
            <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
                <Pressable style={styles.fondo} onPress={onClose} />
                <View style={styles.hoja}>
                    <Text style={styles.titulo}>¿Pasar a la despensa?</Text>
                    <Text style={styles.detalle}>Elige qué guardar, dónde va y en cuántos días vence.</Text>

                    {/*Productos comprados*/}
                    <ScrollView style={{ marginTop: 12 }} keyboardShouldPersistTaps="handled">
                        {comprados.map((item) => {
                            const opcion = opciones[item.id]
                            if (opcion === undefined) return null
                            return (
                                <View key={item.id} style={[styles.item, !opcion.incluir && { opacity: 0.5 }]}>
                                    <Pressable onPress={() => cambiar(item.id, { incluir: !opcion.incluir })} style={styles.cabecera}>
                                        <Ionicons
                                            name={opcion.incluir ? 'checkbox' : 'square-outline'}
                                            size={24}
                                            color={opcion.incluir ? colors.primary : colors.textMuted} />
                                        <Text style={styles.nombre} numberOfLines={1}>{item.name}</Text>
                                    </Pressable>
                                    {opcion.incluir && (
                                        <View style={styles.ajustes}>
                                            <View style={styles.ubicaciones}>
                                                {(Object.keys(ubicaciones) as UbicacionKey[]).map((key) => (
                                                    <Pressable
                                                        key={key}
                                                        onPress={() => cambiar(item.id, { location: key })}
                                                        accessibilityLabel={ubicaciones[key].label}
                                                        style={[styles.ubicacion, opcion.location === key && formStyles.opcionActiva]}>
                                                        <Ionicons
                                                            name={ubicaciones[key].icon}
                                                            size={18}
                                                            color={opcion.location === key ? colors.white : colors.textMuted} />
                                                    </Pressable>
                                                ))}
                                            </View>
                                            <TextInput
                                                placeholder='Vence en (días)'
                                                placeholderTextColor={colors.textMuted}
                                                value={opcion.dias}
                                                onChangeText={(texto) => cambiar(item.id, { dias: texto })}
                                                keyboardType='number-pad'
                                                style={[formStyles.input, styles.dias]}
                                            />
                                        </View>
                                    )}
                                </View>
                            )
                        })}
                    </ScrollView>

                    {/*Acciones*/}
                    <Pressable
                        onPress={() => terminar(true)}
                        disabled={guardando}
                        style={({ pressed }) => [formStyles.button, { marginTop: 12, opacity: pressed || guardando ? 0.7 : 1 }]}>
                        {guardando
                            ? <ActivityIndicator color={colors.white} />
                            : <Text style={formStyles.buttonText}>
                                {cantidad > 0 ? `Guardar ${cantidad} en la despensa` : 'Terminar compra'}
                            </Text>}
                    </Pressable>
                    {cantidad > 0 && (
                        <Pressable onPress={() => terminar(false)} disabled={guardando} style={styles.secundario}>
                            <Text style={styles.secundarioTexto}>Terminar sin guardar</Text>
                        </Pressable>
                    )}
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
    item: {
        backgroundColor: colors.card,
        borderRadius: radius.md,
        padding: 12,
        marginBottom: 8,
    },
    cabecera: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    nombre: {
        flex: 1,
        fontSize: 15,
        fontWeight: '600',
        color: colors.text,
    },
    ajustes: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginTop: 10,
    },
    ubicaciones: {
        flexDirection: 'row',
        gap: 6,
    },
    ubicacion: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: colors.border,
        alignItems: 'center',
        justifyContent: 'center',
    },
    dias: {
        flex: 1,
        paddingVertical: 8,
    },
    secundario: {
        alignItems: 'center',
        paddingVertical: 12,
    },
    secundarioTexto: {
        color: colors.textMuted,
        fontWeight: '600',
    },
})

export default PasarADespensa
