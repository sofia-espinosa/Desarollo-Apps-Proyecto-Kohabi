import { CategoriaKey, UbicacionKey } from '@/constants/theme'

export type Perfil = {
    id: string
    name: string
    color: string
    monthly_budget: number
    role?: 'admin' | 'member'
    joined_at?: string
}

export type Moneda = 'CLP' | 'USD' | 'EUR' | 'MXN' | 'ARS' | 'PEN' | 'COP'

export type Hogar = {
    id: string
    name: string
    invite_code: string
    currency: Moneda
}

export type Contexto = {
    userId: string
    perfil: Perfil
    hogar: Hogar | null
    miembros: Perfil[]
}

export type TipoGasto = 'common' | 'personal'

export type Division = {
    expense_id: string
    user_id: string
    amount: number
}

export type Gasto = {
    id: string
    household_id: string | null
    paid_by: string
    description: string
    category: CategoriaKey
    amount: number
    type: TipoGasto
    date: string
    expense_splits: Division[]
}

export type Pago = {
    id: string
    household_id: string
    from_user: string
    to_user: string
    amount: number
    date: string
}

export type ModoCuenta = 'iguales' | 'porcentajes' | 'partes' | 'sueldo'

export type PagoCuenta = {
    id: string
    bill_id: string
    period: string
    paid_by: string
    amount: number
    expense_id: string | null
}

export type Cuenta = {
    id: string
    household_id: string
    name: string
    icon: string
    amount: number
    due_date: string
    due_day: number
    split_mode: ModoCuenta | null
    split_values: Record<string, string>
    bill_payments: PagoCuenta[]
}

export type CuentaInput = Pick<Cuenta, 'name' | 'icon' | 'amount' | 'due_date' | 'due_day' | 'split_mode' | 'split_values'>

export type Producto = {
    id: string
    household_id: string
    added_by: string
    name: string
    quantity: number | null
    unit: Unidad
    location: UbicacionKey
    expires_at: string | null
    type: TipoGasto
    created_at: string
}

export type Unidad = 'un' | 'lt' | 'kg'

export type ProductoInput = Pick<Producto, 'name' | 'quantity' | 'unit' | 'location' | 'expires_at' | 'type'>

export type Compra = {
    id: string
    household_id: string
    added_by: string
    name: string
    done: boolean
    created_at: string
}

export type GastoInput = Pick<Gasto, 'household_id' | 'paid_by' | 'description' | 'category' | 'amount' | 'type'> & { date?: string }

export type DivisionInput = Pick<Division, 'user_id' | 'amount'>
