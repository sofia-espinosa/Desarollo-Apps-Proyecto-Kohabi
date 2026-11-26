import AsyncStorage from '@react-native-async-storage/async-storage'

const PREFIJO = 'kohabi:'

let sinConexion = false

export const estaSinConexion = () => sinConexion

const esErrorDeRed = (e: any) => /network|fetch|timeout/i.test(String(e?.message ?? e))

export const conCache = async <T>(clave: string, consulta: () => Promise<T>): Promise<T> => {
    try {
        const datos = await consulta()
        sinConexion = false
        AsyncStorage.setItem(PREFIJO + clave, JSON.stringify(datos)).catch(() => {})
        return datos
    } catch (e) {
        if (!esErrorDeRed(e)) throw e
        const guardado = await AsyncStorage.getItem(PREFIJO + clave)
        if (guardado === null) throw e
        sinConexion = true
        return JSON.parse(guardado) as T
    }
}

export const limpiarCache = async () => {
    const claves = await AsyncStorage.getAllKeys()
    await AsyncStorage.multiRemove(claves.filter((clave) => clave.startsWith(PREFIJO)))
}
