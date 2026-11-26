import { Cuenta, Producto } from '@/types'
import { fechaDelMes, pagoDelMes } from '@/utils/calculos'
import { parseFecha } from '@/utils/format'
import { Platform } from 'react-native'

type ModuloNotificaciones = typeof import('expo-notifications')

let modulo: ModuloNotificaciones | null | undefined

const notificaciones = () => {
    if (Platform.OS === 'web') return null
    if (modulo === undefined) {
        try {
            //eslint-disable-next-line @typescript-eslint/no-require-imports
            modulo = require('expo-notifications') as ModuloNotificaciones
        } catch (e) {
            console.log('notificaciones no disponibles:', e)
            modulo = null
        }
    }
    return modulo
}

const MAXIMO = 50
const HORA_AVISO = 10

type Aviso = {
    titulo: string
    cuerpo: string
    fecha: Date
}

//Configuración
export const configurarNotificaciones = () => {
    const Notifications = notificaciones()
    if (!Notifications) return
    Notifications.setNotificationHandler({
        handleNotification: async () => ({
            shouldPlaySound: false,
            shouldSetBadge: false,
            shouldShowBanner: true,
            shouldShowList: true,
        }),
    })
}

const tienePermiso = async (Notifications: ModuloNotificaciones) => {
    if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('recordatorios', {
            name: 'Recordatorios',
            importance: Notifications.AndroidImportance.HIGH,
        })
    }
    const actual = await Notifications.getPermissionsAsync()
    if (actual.granted) return true
    if (!actual.canAskAgain) return false
    const respuesta = await Notifications.requestPermissionsAsync()
    return respuesta.granted
}

//Avisos
const diaAntes = (fecha: Date) => new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate() - 1, HORA_AVISO)

const crearAvisos = (productos: Producto[], cuentas: Cuenta[]) => {
    const avisos: Aviso[] = []
    for (const producto of productos) {
        if (producto.expires_at === null) continue
        const vence = parseFecha(producto.expires_at)
        avisos.push({
            titulo: 'Vence mañana',
            cuerpo: `${producto.name} vence mañana. Úsalo antes de que se pierda.`,
            fecha: diaAntes(vence),
        })
        avisos.push({
            titulo: 'Vence hoy',
            cuerpo: `Hoy es el último día de ${producto.name}.`,
            fecha: new Date(vence.getFullYear(), vence.getMonth(), vence.getDate(), 9),
        })
    }
    for (const cuenta of cuentas) {
        if (pagoDelMes(cuenta) !== undefined) continue
        avisos.push({
            titulo: 'Cuenta por pagar',
            cuerpo: `Mañana vence la cuenta de ${cuenta.name}.`,
            fecha: diaAntes(fechaDelMes(cuenta)),
        })
    }
    const ahora = Date.now()
    return avisos
        .filter((aviso) => aviso.fecha.getTime() > ahora)
        .sort((a, b) => a.fecha.getTime() - b.fecha.getTime())
        .slice(0, MAXIMO)
}

export const programarRecordatorios = async (productos: Producto[], cuentas: Cuenta[]) => {
    const Notifications = notificaciones()
    if (!Notifications) return
    try {
        if (!(await tienePermiso(Notifications))) return
        await Notifications.cancelAllScheduledNotificationsAsync()
        for (const aviso of crearAvisos(productos, cuentas)) {
            await Notifications.scheduleNotificationAsync({
                content: { title: aviso.titulo, body: aviso.cuerpo },
                trigger: {
                    type: Notifications.SchedulableTriggerInputTypes.DATE,
                    date: aviso.fecha,
                    channelId: 'recordatorios',
                },
            })
        }
    } catch (e) {
        console.log('recordatorios:', e)
    }
}

export const cancelarRecordatorios = async () => {
    const Notifications = notificaciones()
    if (!Notifications) return
    await Notifications.cancelAllScheduledNotificationsAsync()
}
