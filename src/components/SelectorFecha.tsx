import { crearFormStyles } from '@/constants/formStyles'
import { Colores, radius } from '@/constants/theme'
import { useColors, useEstilos } from '@/lib/tema'
import { Ionicons } from '@expo/vector-icons'
import { useState } from 'react'
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native'

type Props = {
    fecha: Date
    onChange: (fecha: Date) => void
}

const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']
const DIAS = ['L', 'M', 'M', 'J', 'V', 'S', 'D']

const soloDia = (fecha: Date) => new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate())
const mismoDia = (a: Date, b: Date) => soloDia(a).getTime() === soloDia(b).getTime()
const sumarDias = (fecha: Date, dias: number) => new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate() + dias)

const SelectorFecha = ({ fecha, onChange }: Props) => {
    const colors = useColors()
    const styles = useEstilos(crearEstilos)
    const formStyles = useEstilos(crearFormStyles)

    const hoy = soloDia(new Date())
    const ayer = sumarDias(hoy, -1)
    const [abierto, setAbierto] = useState(false)
    const [mes, setMes] = useState(new Date(fecha.getFullYear(), fecha.getMonth(), 1))

    const esHoy = mismoDia(fecha, hoy)
    const esAyer = mismoDia(fecha, ayer)
    const otroDia = !esHoy && !esAyer

    //Calendario
    const abrir = () => {
        setMes(new Date(fecha.getFullYear(), fecha.getMonth(), 1))
        setAbierto(true)
    }

    const inicioSemana = (mes.getDay() + 6) % 7
    const diasDelMes = new Date(mes.getFullYear(), mes.getMonth() + 1, 0).getDate()
    const celdas: (Date | null)[] = [
        ...Array(inicioSemana).fill(null),
        ...Array.from({ length: diasDelMes }, (_, i) => new Date(mes.getFullYear(), mes.getMonth(), i + 1)),
    ]
    const esMesActual = mes.getFullYear() === hoy.getFullYear() && mes.getMonth() === hoy.getMonth()

    const elegir = (dia: Date) => {
        onChange(dia)
        setAbierto(false)
    }

    const chip = (activo: boolean, texto: string, onPress: () => void, icono?: boolean) => (
        <Pressable onPress={onPress} style={[formStyles.opcion, activo && formStyles.opcionActiva]}>
            {icono && <Ionicons name="calendar-outline" size={14} color={activo ? colors.white : colors.textMuted} />}
            <Text style={[formStyles.opcionTexto, activo && formStyles.opcionTextoActivo]}>{texto}</Text>
        </Pressable>
    )

    return (
        <>
            <View style={formStyles.opciones}>
                {chip(esHoy, 'Hoy', () => onChange(hoy))}
                {chip(esAyer, 'Ayer', () => onChange(ayer))}
                {chip(otroDia, otroDia ? `${fecha.getDate()} de ${MESES[fecha.getMonth()].toLowerCase()}` : 'Otro día', abrir, true)}
            </View>

            <Modal visible={abierto} transparent animationType="fade" onRequestClose={() => setAbierto(false)}>
                <Pressable style={styles.fondo} onPress={() => setAbierto(false)}>
                    <Pressable style={styles.calendario} onPress={() => {}}>
                        <View style={styles.encabezado}>
                            <Pressable onPress={() => setMes(new Date(mes.getFullYear(), mes.getMonth() - 1, 1))} hitSlop={10}>
                                <Ionicons name="chevron-back" size={22} color={colors.text} />
                            </Pressable>
                            <Text style={styles.mes}>{MESES[mes.getMonth()]} {mes.getFullYear()}</Text>
                            <Pressable
                                onPress={() => setMes(new Date(mes.getFullYear(), mes.getMonth() + 1, 1))}
                                disabled={esMesActual}
                                hitSlop={10}>
                                <Ionicons name="chevron-forward" size={22} color={esMesActual ? colors.border : colors.text} />
                            </Pressable>
                        </View>

                        <View style={styles.grilla}>
                            {DIAS.map((dia, i) => (
                                <Text key={i} style={styles.diaSemana}>{dia}</Text>
                            ))}
                            {celdas.map((dia, i) => {
                                if (dia === null) return <View key={i} style={styles.celda} />
                                const futuro = dia > hoy
                                const elegido = mismoDia(dia, fecha)
                                return (
                                    <Pressable
                                        key={i}
                                        onPress={() => elegir(dia)}
                                        disabled={futuro}
                                        style={styles.celda}>
                                        <View style={[styles.dia, elegido && styles.diaElegido, mismoDia(dia, hoy) && !elegido && styles.diaHoy]}>
                                            <Text style={[styles.diaTexto, elegido && styles.diaTextoElegido, futuro && styles.diaFuturo]}>
                                                {dia.getDate()}
                                            </Text>
                                        </View>
                                    </Pressable>
                                )
                            })}
                        </View>

                        <Pressable onPress={() => elegir(hoy)} style={styles.volverHoy}>
                            <Text style={styles.link}>Volver a hoy</Text>
                        </Pressable>
                    </Pressable>
                </Pressable>
            </Modal>
        </>
    )
}

const crearEstilos = (colors: Colores) => StyleSheet.create({
    fondo: {
        flex: 1,
        backgroundColor: colors.overlay,
        justifyContent: 'center',
        padding: 24,
    },
    calendario: {
        backgroundColor: colors.card,
        borderRadius: radius.lg,
        padding: 16,
    },
    encabezado: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 12,
    },
    mes: {
        fontSize: 16,
        fontWeight: '700',
        color: colors.text,
    },
    grilla: {
        flexDirection: 'row',
        flexWrap: 'wrap',
    },
    diaSemana: {
        width: '14.28%',
        textAlign: 'center',
        fontSize: 12,
        color: colors.textMuted,
        marginBottom: 6,
    },
    celda: {
        width: '14.28%',
        aspectRatio: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    dia: {
        width: 36,
        height: 36,
        borderRadius: 18,
        alignItems: 'center',
        justifyContent: 'center',
    },
    diaElegido: {
        backgroundColor: colors.primary,
    },
    diaHoy: {
        borderWidth: 1,
        borderColor: colors.primary,
    },
    diaTexto: {
        color: colors.text,
    },
    diaTextoElegido: {
        color: colors.white,
        fontWeight: '700',
    },
    diaFuturo: {
        color: colors.border,
    },
    volverHoy: {
        alignSelf: 'center',
        marginTop: 8,
    },
    link: {
        color: colors.primary,
        fontWeight: '600',
    },
})

export default SelectorFecha
