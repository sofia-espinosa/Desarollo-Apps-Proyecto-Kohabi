import Avatar from '@/components/Avatar'
import Card from '@/components/Card'
import Chip from '@/components/Chip'
import { crearFormStyles } from '@/constants/formStyles'
import { Colores, IconName, radius } from '@/constants/theme'
import { useRecarga } from '@/lib/recarga'
import { useColors, useEstilos } from '@/lib/tema'
import { signOut } from '@/services'
import { cambiarMonedaService, crearHogarService, getContextoService, quitarMiembroService, transferirAdminService, unirseHogarService } from '@/services/hogar'
import { Contexto, Moneda, Perfil } from '@/types'
import { monedas } from '@/utils/format'
import { Ionicons } from '@expo/vector-icons'
import { Href, useFocusEffect, useRouter } from 'expo-router'
import { useCallback, useState } from 'react'
import { ActivityIndicator, Alert, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

const accesos: { label: string, icon: IconName, ruta: Href }[] = [
    { label: 'Saldos y pagos', icon: 'swap-horizontal-outline', ruta: '/saldos' },
    { label: 'Cuentas fijas', icon: 'receipt-outline', ruta: '/cuentas' },
    { label: 'Lista de compras', icon: 'list-outline', ruta: '/compras' },
]

const HogarScreen = () => {
    const colors = useColors()
    const styles = useEstilos(crearEstilos)
    const formStyles = useEstilos(crearFormStyles)
    const router = useRouter()

    const [contexto, setContexto] = useState<Contexto | null>(null)
    const [nombreHogar, setNombreHogar] = useState('')
    const [moneda, setMoneda] = useState<Moneda>('CLP')
    const [codigo, setCodigo] = useState('')
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    const getHogar = useCallback(async () => {
        try {
            setContexto(await getContextoService())
            setError('')
        } catch (e: any) {
            setError(e.message ?? 'No pudimos cargar tu hogar')
        }
        setLoading(false)
    }, [])

    useFocusEffect(useCallback(() => {
        getHogar()
    }, [getHogar]))

    const recarga = useRecarga(getHogar)

    const cerrarSesion = async () => {
        await signOut()
        router.replace('/')
    }

    if (loading) {
        return <View style={formStyles.centrado}>
            <ActivityIndicator size={'large'} color={colors.primary} />
        </View>
    }

    const crearHogar = async () => {
        if (contexto === null || nombreHogar.trim() === '') {
            alert('Escribe el nombre del hogar')
            return
        }
        try {
            await crearHogarService(nombreHogar.trim(), contexto.userId, moneda)
            setNombreHogar('')
            getHogar()
        } catch (e: any) {
            alert(e.message ?? 'No pudimos crear el hogar')
        }
    }

    const unirse = async () => {
        if (codigo.trim() === '') {
            alert('Escribe el código de invitación')
            return
        }
        try {
            await unirseHogarService(codigo.trim())
            setCodigo('')
            getHogar()
        } catch (e: any) {
            alert(e.message ?? 'No pudimos unirte al hogar')
        }
    }

    const hogar = contexto?.hogar ?? null
    const soyAdmin = contexto?.miembros.find((m) => m.id === contexto.userId)?.role === 'admin'

    const invitar = () => {
        if (hogar === null) return
        Share.share({
            message: `Únete a "${hogar.name}" en Kohabi con el código ${hogar.invite_code}`,
        })
    }

    //Administrador
    const ejecutar = async (accion: () => Promise<void>, mensaje: string) => {
        try {
            await accion()
            getHogar()
        } catch (e: any) {
            alert(e.message ?? mensaje)
        }
    }

    const opcionesMiembro = (miembro: Perfil) => {
        if (hogar === null) return
        Alert.alert(miembro.name, '¿Qué quieres hacer?', [
            {
                text: 'Hacer administrador',
                onPress: () => Alert.alert('Traspasar administración', `${miembro.name} pasará a ser el administrador y tú quedarás como miembro.`, [
                    { text: 'Cancelar', style: 'cancel' },
                    { text: 'Traspasar', onPress: () => ejecutar(() => transferirAdminService(hogar.id, miembro.id), 'No pudimos traspasar el rol') },
                ]),
            },
            {
                text: 'Quitar del hogar',
                style: 'destructive',
                onPress: () => Alert.alert('Quitar del hogar', `¿Quitar a ${miembro.name}? Sus gastos ya registrados se mantienen.`, [
                    { text: 'Cancelar', style: 'cancel' },
                    { text: 'Quitar', style: 'destructive', onPress: () => ejecutar(() => quitarMiembroService(hogar.id, miembro.id), 'No pudimos quitar a esta persona') },
                ]),
            },
            { text: 'Cancelar', style: 'cancel' },
        ])
    }

    const cambiarMoneda = (nueva: Moneda) => {
        if (hogar === null || nueva === hogar.currency) return
        Alert.alert('Cambiar moneda', `Los montos se mostrarán en ${monedas[nueva].label.toLowerCase()}. No se convierten los valores ya registrados.`, [
            { text: 'Cancelar', style: 'cancel' },
            { text: 'Cambiar', onPress: () => ejecutar(() => cambiarMonedaService(hogar.id, nueva), 'No pudimos cambiar la moneda') },
        ])
    }

    const salirDelHogar = () => {
        if (contexto === null || hogar === null) return
        if (soyAdmin && contexto.miembros.length > 1) {
            alert('Antes de salir, traspasa la administración a otro miembro')
            return
        }
        Alert.alert('Salir del hogar', `¿Salir de "${hogar.name}"? Revisa antes que no tengas deudas pendientes.`, [
            { text: 'Cancelar', style: 'cancel' },
            { text: 'Salir', style: 'destructive', onPress: () => ejecutar(() => quitarMiembroService(hogar.id, contexto.userId), 'No pudimos sacarte del hogar') },
        ])
    }

    const selectorMoneda = (actual: Moneda, onPress: (m: Moneda) => void, activo: boolean) => (
        <View style={formStyles.opciones}>
            {(Object.keys(monedas) as Moneda[]).map((key) => (
                <Pressable
                    key={key}
                    onPress={() => onPress(key)}
                    disabled={!activo}
                    style={[formStyles.opcion, actual === key && formStyles.opcionActiva]}>
                    <Text style={[formStyles.opcionTexto, actual === key && formStyles.opcionTextoActivo]}>{key}</Text>
                </Pressable>
            ))}
        </View>
    )

    return (
        <SafeAreaView edges={['top']} style={{ flex: 1 }}>
            <ScrollView contentContainerStyle={styles.contenido} keyboardShouldPersistTaps="handled" refreshControl={recarga}>
                <Text style={styles.titulo}>{hogar !== null ? hogar.name : 'Hogar'}</Text>
                {error !== '' && <Text style={styles.error}>{error}</Text>}

                {contexto !== null && hogar !== null && (
                    <>
                        <View style={styles.invitacion}>
                            <View style={{ flex: 1 }}>
                                <Text style={styles.invitacionLabel}>Código de invitación</Text>
                                <Text style={styles.codigo}>{hogar.invite_code ?? '······'}</Text>
                            </View>
                            <Pressable
                                onPress={invitar}
                                style={({ pressed }) => [styles.invitar, { opacity: pressed ? 0.7 : 1 }]}>
                                <Ionicons name="share-outline" size={16} color={colors.primary} />
                                <Text style={styles.invitarTexto}>Invitar</Text>
                            </Pressable>
                        </View>

                        {/*Miembros*/}
                        <Card title="Miembros">
                            {contexto.miembros.map((miembro) => {
                                const editable = soyAdmin && miembro.id !== contexto.userId
                                return (
                                    <Pressable
                                        key={miembro.id}
                                        onPress={() => opcionesMiembro(miembro)}
                                        disabled={!editable}
                                        style={({ pressed }) => [styles.fila, { opacity: pressed ? 0.7 : 1 }]}>
                                        <Avatar name={miembro.name} color={miembro.color} size={36} />
                                        <Text style={styles.nombre} numberOfLines={1}>
                                            {miembro.name}{miembro.id === contexto.userId ? ' (tú)' : ''}
                                        </Text>
                                        <Chip
                                            label={miembro.role === 'admin' ? 'Administrador' : 'Miembro'}
                                            color={miembro.role === 'admin' ? colors.primary : colors.textMuted}
                                            background={miembro.role === 'admin' ? colors.primarySoft : colors.border} />
                                        {editable && <Ionicons name="ellipsis-vertical" size={16} color={colors.textMuted} />}
                                    </Pressable>
                                )
                            })}
                            {soyAdmin && contexto.miembros.length > 1 && (
                                <Text style={styles.ayuda}>Toca a un miembro para traspasarle la administración o quitarlo del hogar.</Text>
                            )}
                        </Card>

                        <Card title="Moneda del hogar">
                            {selectorMoneda(hogar.currency, cambiarMoneda, soyAdmin)}
                            <Text style={[styles.ayuda, { marginTop: 10, marginBottom: 0 }]}>
                                {monedas[hogar.currency].label}{soyAdmin ? '' : ' · solo el administrador puede cambiarla'}
                            </Text>
                        </Card>

                        <Card title="Administrar">
                            {accesos.map((acceso) => (
                                <Pressable
                                    key={acceso.label}
                                    onPress={() => router.push(acceso.ruta)}
                                    style={({ pressed }) => [styles.fila, { opacity: pressed ? 0.7 : 1 }]}>
                                    <View style={styles.icono}>
                                        <Ionicons name={acceso.icon} size={18} color={colors.primary} />
                                    </View>
                                    <Text style={styles.nombre}>{acceso.label}</Text>
                                    <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                                </Pressable>
                            ))}
                        </Card>
                    </>
                )}

                {contexto !== null && hogar === null && (
                    <>
                        <Card title="Crear un hogar">
                            <Text style={styles.ayuda}>Para quienes viven con otras personas. Después podrás invitarlas con un código.</Text>
                            <TextInput
                                placeholder='Nombre del hogar'
                                placeholderTextColor={colors.textMuted}
                                value={nombreHogar}
                                onChangeText={setNombreHogar}
                                style={formStyles.input}
                            />
                            <Text style={[styles.ayuda, { marginTop: 12, marginBottom: 8 }]}>Moneda: {monedas[moneda].label}</Text>
                            {selectorMoneda(moneda, setMoneda, true)}
                            <Pressable
                                onPress={crearHogar}
                                style={({ pressed }) => [formStyles.button, styles.boton, { opacity: pressed ? 0.7 : 1 }]}>
                                <Text style={formStyles.buttonText}>Crear hogar</Text>
                            </Pressable>
                        </Card>

                        <Card title="Unirme a un hogar">
                            <Text style={styles.ayuda}>Pídele el código de 6 caracteres a alguien que ya esté en el hogar.</Text>
                            <TextInput
                                placeholder='Código'
                                placeholderTextColor={colors.textMuted}
                                value={codigo}
                                onChangeText={setCodigo}
                                autoCapitalize='characters'
                                autoCorrect={false}
                                maxLength={6}
                                style={formStyles.input}
                            />
                            <Pressable
                                onPress={unirse}
                                style={({ pressed }) => [formStyles.button, styles.boton, { opacity: pressed ? 0.7 : 1 }]}>
                                <Text style={formStyles.buttonText}>Unirme</Text>
                            </Pressable>
                        </Card>
                    </>
                )}

                {/*Cuenta*/}
                <Card title="Mi cuenta">
                    <Pressable
                        onPress={() => router.push('/perfil')}
                        style={({ pressed }) => [styles.fila, { opacity: pressed ? 0.7 : 1 }]}>
                        <View style={styles.icono}>
                            <Ionicons name="person-outline" size={18} color={colors.primary} />
                        </View>
                        <Text style={styles.nombre}>Mi perfil</Text>
                        <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                    </Pressable>
                    {hogar !== null && (
                        <Pressable
                            onPress={salirDelHogar}
                            style={({ pressed }) => [styles.fila, { opacity: pressed ? 0.7 : 1 }]}>
                            <View style={[styles.icono, { backgroundColor: colors.dangerSoft }]}>
                                <Ionicons name="exit-outline" size={18} color={colors.danger} />
                            </View>
                            <Text style={[styles.nombre, { color: colors.danger }]}>Salir del hogar</Text>
                        </Pressable>
                    )}
                </Card>

                <Pressable
                    onPress={cerrarSesion}
                    style={({ pressed }) => [styles.salir, { opacity: pressed ? 0.7 : 1 }]}>
                    <Ionicons name='power-outline' size={18} color={colors.danger} />
                    <Text style={styles.salirTexto}>Cerrar sesión</Text>
                </Pressable>
            </ScrollView>
        </SafeAreaView>
    )
}

const crearEstilos = (colors: Colores) => StyleSheet.create({
    contenido: {
        padding: 16,
        paddingBottom: 32,
        gap: 12,
    },
    titulo: {
        fontSize: 24,
        fontWeight: '700',
        color: colors.text,
        marginTop: 8,
    },
    invitacion: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.primary,
        borderRadius: radius.lg,
        padding: 16,
    },
    invitacionLabel: {
        color: colors.white,
        fontSize: 13,
        opacity: 0.9,
    },
    codigo: {
        color: colors.white,
        fontSize: 28,
        fontWeight: '700',
        letterSpacing: 4,
        marginTop: 2,
    },
    invitar: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: colors.white,
        borderRadius: radius.sm,
        paddingVertical: 8,
        paddingHorizontal: 12,
    },
    invitarTexto: {
        color: colors.primary,
        fontWeight: '600',
        fontSize: 13,
    },
    fila: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingVertical: 8,
    },
    nombre: {
        flex: 1,
        fontSize: 15,
        color: colors.text,
    },
    icono: {
        width: 36,
        height: 36,
        borderRadius: radius.sm,
        backgroundColor: colors.primarySoft,
        alignItems: 'center',
        justifyContent: 'center',
    },
    ayuda: {
        fontSize: 13,
        color: colors.textMuted,
        marginBottom: 12,
    },
    boton: {
        marginTop: 12,
    },
    salir: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        marginTop: 12,
        paddingVertical: 12,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.danger,
    },
    salirTexto: {
        color: colors.danger,
        fontWeight: '600',
    },
    error: {
        color: colors.danger,
    },
})

export default HogarScreen
