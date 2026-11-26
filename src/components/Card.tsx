import { Colores, radius } from '@/constants/theme'
import { useEstilos } from '@/lib/tema'
import { ReactNode } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'

type Props = {
    title: string
    action?: string
    onAction?: () => void
    children: ReactNode
}

const Card = ({ title, action, onAction, children }: Props) => {
    const styles = useEstilos(crearEstilos)
    return (
        <View style={styles.card}>
            <View style={styles.header}>
                <Text style={styles.title}>{title}</Text>
                {action !== undefined && (
                    <Pressable onPress={onAction} hitSlop={8}>
                        <Text style={styles.action}>{action}</Text>
                    </Pressable>
                )}
            </View>
            {children}
        </View>
    )
}

const crearEstilos = (colors: Colores) => StyleSheet.create({
    card: {
        backgroundColor: colors.card,
        borderRadius: radius.lg,
        padding: 16,
        ...colors.sombra,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    title: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.text,
    },
    action: {
        fontSize: 13,
        fontWeight: '600',
        color: colors.primary,
    },
})

export default Card
