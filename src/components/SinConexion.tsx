import { Colores, radius } from '@/constants/theme'
import { estaSinConexion } from '@/lib/cache'
import { useColors, useEstilos } from '@/lib/tema'
import { Ionicons } from '@expo/vector-icons'
import { StyleSheet, Text, View } from 'react-native'

const SinConexion = () => {
    const colors = useColors()
    const styles = useEstilos(crearEstilos)
    if (!estaSinConexion()) return null

    return (
        <View style={styles.aviso}>
            <Ionicons name="cloud-offline-outline" size={18} color={colors.warning} />
            <Text style={styles.texto}>Sin conexión. Estás viendo los últimos datos guardados.</Text>
        </View>
    )
}

const crearEstilos = (colors: Colores) => StyleSheet.create({
    aviso: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        backgroundColor: colors.warningSoft,
        borderRadius: radius.md,
        padding: 10,
    },
    texto: {
        flex: 1,
        fontSize: 13,
        color: colors.text,
    },
})

export default SinConexion
