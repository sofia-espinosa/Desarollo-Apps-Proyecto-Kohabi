import { useColors } from '@/lib/tema'
import { useState } from 'react'
import { RefreshControl } from 'react-native'

export const useRecarga = (cargar: () => Promise<void>) => {
    const colors = useColors()
    const [recargando, setRecargando] = useState(false)

    const recargar = async () => {
        setRecargando(true)
        try {
            await cargar()
        } finally {
            setRecargando(false)
        }
    }

    return (
        <RefreshControl
            refreshing={recargando}
            onRefresh={recargar}
            colors={[colors.primary]}
            tintColor={colors.primary}
            progressBackgroundColor={colors.card}
        />
    )
}
