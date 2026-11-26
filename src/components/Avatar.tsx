import { Colores } from '@/constants/theme'
import { useColors, useEstilos } from '@/lib/tema'
import { StyleSheet, Text, View } from 'react-native'

type Props = {
    name: string
    color?: string
    size?: number
    textColor?: string
}

const Avatar = ({ name, color, size = 28, textColor }: Props) => {
    const colors = useColors()
    const styles = useEstilos(crearEstilos)
    return (
        <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2, backgroundColor: color ?? colors.primary }]}>
            <Text style={[styles.inicial, { fontSize: size * 0.42, color: textColor ?? colors.white }]}>{name.charAt(0).toUpperCase()}</Text>
        </View>
    )
}

const crearEstilos = (colors: Colores) => StyleSheet.create({
    avatar: {
        alignItems: 'center',
        justifyContent: 'center',
    },
    inicial: {
        color: colors.white,
        fontWeight: '600',
    },
})

export default Avatar
