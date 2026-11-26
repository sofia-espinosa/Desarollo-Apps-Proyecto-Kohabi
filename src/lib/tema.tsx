import { Colores, paletas } from '@/constants/theme'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { createContext, ReactNode, useContext, useEffect, useMemo, useState } from 'react'
import { Appearance, useColorScheme } from 'react-native'

export type PreferenciaTema = 'sistema' | 'claro' | 'oscuro'

type Tema = {
    colors: Colores
    oscuro: boolean
    preferencia: PreferenciaTema
    cambiarPreferencia: (preferencia: PreferenciaTema) => void
}

const CLAVE = 'kohabi-tema'

const TemaContext = createContext<Tema>({
    colors: paletas.claro,
    oscuro: false,
    preferencia: 'sistema',
    cambiarPreferencia: () => {},
})

const aplicarAlSistema = (preferencia: PreferenciaTema) => {
    if (typeof Appearance.setColorScheme !== 'function') return
    Appearance.setColorScheme(preferencia === 'sistema' ? 'unspecified' : preferencia === 'oscuro' ? 'dark' : 'light')
}

//Proveedor
export const TemaProvider = ({ children }: { children: ReactNode }) => {
    const sistema = useColorScheme()
    const [preferencia, setPreferencia] = useState<PreferenciaTema>('sistema')

    useEffect(() => {
        AsyncStorage.getItem(CLAVE)
            .then((guardada) => {
                if (guardada === 'claro' || guardada === 'oscuro') {
                    setPreferencia(guardada)
                    aplicarAlSistema(guardada)
                }
            })
            .catch(() => {})
    }, [])

    const cambiarPreferencia = (nueva: PreferenciaTema) => {
        setPreferencia(nueva)
        aplicarAlSistema(nueva)
        AsyncStorage.setItem(CLAVE, nueva).catch(() => {})
    }

    const oscuro = preferencia === 'sistema' ? sistema === 'dark' : preferencia === 'oscuro'
    const colors = oscuro ? paletas.oscuro : paletas.claro

    return (
        <TemaContext.Provider value={{ colors, oscuro, preferencia, cambiarPreferencia }}>
            {children}
        </TemaContext.Provider>
    )
}

//Hooks
export const useTema = () => useContext(TemaContext)

export const useColors = () => useContext(TemaContext).colors

export const useEstilos = <T,>(crear: (colors: Colores) => T) => {
    const colors = useColors()
    return useMemo(() => crear(colors), [crear, colors])
}
