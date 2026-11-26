import { Colores } from '@/constants/theme'
import { Moneda, Unidad } from '@/types'

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
const MESES_LARGOS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']

//Montos
export const monedas: Record<Moneda, { simbolo: string, separador: string, label: string }> = {
    CLP: { simbolo: '$', separador: '.', label: 'Peso chileno' },
    USD: { simbolo: 'US$', separador: ',', label: 'Dólar' },
    EUR: { simbolo: '€', separador: '.', label: 'Euro' },
    MXN: { simbolo: 'MX$', separador: ',', label: 'Peso mexicano' },
    ARS: { simbolo: 'AR$', separador: '.', label: 'Peso argentino' },
    PEN: { simbolo: 'S/', separador: ',', label: 'Sol peruano' },
    COP: { simbolo: 'COL$', separador: '.', label: 'Peso colombiano' },
}

let monedaActual: Moneda = 'CLP'

export const setMoneda = (moneda: Moneda) => {
    monedaActual = moneda
}

export const formatNumero = (monto: number) =>
    Math.abs(Math.round(monto)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, monedas[monedaActual].separador)

export const simboloMoneda = () => monedas[monedaActual].simbolo

export const formatMonto = (monto: number) =>
    (monto < 0 ? '-' : '') + simboloMoneda() + formatNumero(monto)

//Cantidades
export const unidades: Unidad[] = ['un', 'lt', 'kg']

export const formatCantidad = (cantidad: number) =>
    (Math.round(cantidad * 100) / 100).toString().replace('.', ',')

const dosDigitos = (n: number) => n.toString().padStart(2, '0')

//Fechas
export const fechaConHoraActual = (dia: Date) => {
    const ahora = new Date()
    return new Date(dia.getFullYear(), dia.getMonth(), dia.getDate(), ahora.getHours(), ahora.getMinutes(), ahora.getSeconds()).toISOString()
}

export const parseFecha = (fecha: string) => {
    const [anio, mes, dia] = fecha.split('-').map(Number)
    return new Date(anio, mes - 1, dia)
}

export const toFechaISO = (fecha: Date) =>
    `${fecha.getFullYear()}-${dosDigitos(fecha.getMonth() + 1)}-${dosDigitos(fecha.getDate())}`

const inicioDelDia = (fecha: Date) => new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate())

const diasEntre = (desde: Date, hasta: Date) =>
    Math.round((inicioDelDia(hasta).getTime() - inicioDelDia(desde).getTime()) / 86400000)

export const diasRestantes = (fecha: string) => diasEntre(new Date(), parseFecha(fecha))

export const formatDiaMes = (fecha: string) => {
    const d = parseFecha(fecha)
    return `${dosDigitos(d.getDate())} ${MESES[d.getMonth()]}`
}

export const formatFechaRelativa = (fechaISO: string) => {
    const fecha = new Date(fechaISO)
    const hora = `${dosDigitos(fecha.getHours())}:${dosDigitos(fecha.getMinutes())}`
    const dias = diasEntre(fecha, new Date())
    if (dias === 0) return `Hoy, ${hora}`
    if (dias === 1) return `Ayer, ${hora}`
    return `${dosDigitos(fecha.getDate())} ${MESES[fecha.getMonth()]}`
}

export const formatDia = (fechaISO: string) => {
    const fecha = new Date(fechaISO)
    const dias = diasEntre(fecha, new Date())
    if (dias === 0) return 'Hoy'
    if (dias === 1) return 'Ayer'
    return `${dosDigitos(fecha.getDate())} de ${MESES_LARGOS[fecha.getMonth()]}`
}

export const nombreMes =(fecha: Date) => MESES_LARGOS[fecha.getMonth()]

export const textoVencimiento = (fecha: string | null) => {
    if (fecha === null) return 'Sin vencimiento'
    const dias = diasRestantes(fecha)
    if (dias < 0) return 'Vencido'
    if (dias === 0) return 'Vence hoy'
    if (dias === 1) return 'Vence mañana'
    return `Quedan ${dias} días`
}

//Vencimientos
export const colorVencimiento = (fecha: string, colors: Colores) => {
    const dias = diasRestantes(fecha)
    if (dias <= 2) return { fondo: colors.dangerSoft, texto: colors.danger }
    if (dias <= 4) return { fondo: colors.warningSoft, texto: colors.warning }
    return { fondo: colors.successSoft, texto: colors.success }
}
