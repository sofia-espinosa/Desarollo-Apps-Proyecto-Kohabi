import { Colores } from '@/constants/theme'
import { useColors, useEstilos } from '@/lib/tema'
import { Ionicons } from '@expo/vector-icons'
import { useRouter } from 'expo-router'
import { Pressable, StyleSheet, Text, View } from 'react-native'

type Props = {
    title: string
}

const Encabezado = ({ title }: Props) => {
    const colors = useColors()
    const styles = useEstilos(crearEstilos)
    const router = useRouter()

    return (
        <View style={styles.encabezado}>
            <Pressable onPress={() => router.back()} hitSlop={8} accessibilityLabel="Volver">
                <Ionicons name="chevron-back" size={26} color={colors.text} />
            </Pressable>
            <Text style={styles.titulo}>{title}</Text>
        </View>
    )
}

const crearEstilos = (colors: Colores) => StyleSheet.create({
    encabezado: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginTop: 8,
        marginBottom: 8,
    },
    titulo: {
        fontSize: 22,
        fontWeight: '700',
        color: colors.text,
    },
})

export default Encabezado
