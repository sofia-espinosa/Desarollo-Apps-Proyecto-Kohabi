import { Cuenta, DivisionInput, ModoCuenta } from '@/types'

export type ModoDivision = 'iguales' | 'porcentajes' | 'exactos' | 'partes' | 'sueldo'

export const modosDivision: { key: ModoDivision, label: string }[] = [
    { key: 'iguales', label: 'Partes iguales' },
    { key: 'porcentajes', label: 'Porcentajes' },
    { key: 'exactos', label: 'Montos exactos' },
    { key: 'partes', label: 'Por partes' },
    { key: 'sueldo', label: 'Según sueldo' },
]

type Resultado = {
    divisiones: DivisionInput[]
    error: string
}

const numero = (texto: string | undefined) => {
    const valor = Number((texto ?? '').replace(',', '.'))
    return isNaN(valor) || valor < 0 ? 0 : valor
}

export const dividirGasto = (
    monto: number,
    modo: ModoDivision,
    ids: string[],
    valores: Record<string, string>,
    pagador: string,
): Resultado => {
    if (monto <= 0 || ids.length === 0) return { divisiones: [], error: '' }

    let pesos = ids.map((id) => numero(valores[id]))
    let error = ''

    if (modo === 'iguales') {
        pesos = ids.map(() => 1)
    }
    if (modo === 'sueldo' && pesos.some((peso) => peso === 0)) {
        return { divisiones: [], error: 'Falta que algunos miembros registren su sueldo en su perfil' }
    }
    const suma = pesos.reduce((a, b) => a + b, 0)

    if (modo === 'porcentajes' && Math.abs(suma - 100) > 0.01) {
        error = `Los porcentajes suman ${suma}%, deben sumar 100%`
    }
    if (modo === 'exactos' && Math.round(suma) !== monto) {
        error = `Los montos suman ${Math.round(suma)}, deben sumar ${monto}`
    }
    if (modo === 'partes' && suma === 0) {
        error = 'Indica cuántas partes le tocan a cada persona'
    }
    if (suma === 0) return { divisiones: [], error }

    const divisiones = ids.map((id, index) => ({
        user_id: id,
        amount: Math.floor((monto * pesos[index]) / suma),
    }))

    const sobrante = monto - divisiones.reduce((a, d) => a + d.amount, 0)
    const ajuste = divisiones.find((d) => d.user_id === pagador && d.amount > 0) ?? divisiones.find((d) => d.amount > 0)
    if (ajuste) ajuste.amount += sobrante

    return { divisiones: divisiones.filter((d) => d.amount > 0), error }
}

//Cuentas fijas
export const modosCuenta: { key: ModoCuenta, label: string }[] = [
    { key: 'iguales', label: 'Partes iguales' },
    { key: 'porcentajes', label: 'Porcentajes' },
    { key: 'partes', label: 'Por partes' },
    { key: 'sueldo', label: 'Según sueldo' },
]

export const dividirCuenta = (
    cuenta: Cuenta,
    monto: number,
    miembros: string[],
    pagador: string,
    proporciones: Record<string, string>,
): Resultado => {
    if (cuenta.split_mode === null) return { divisiones: [], error: '' }
    const ids = Object.keys(cuenta.split_values).filter((id) => miembros.includes(id))
    if (ids.length === 0) return { divisiones: [], error: 'Ninguno de los miembros de esta cuenta sigue en el hogar' }
    const valores = cuenta.split_mode === 'sueldo' ? proporciones : cuenta.split_values
    return dividirGasto(monto, cuenta.split_mode, ids, valores, pagador)
}
