import { Ionicons } from '@expo/vector-icons'

export type IconName = keyof typeof Ionicons.glyphMap

const claro = {
    primary: '#1F8A70',
    primaryDark: '#18705B',
    primarySoft: '#E6F4EF',
    accent: '#F4A261',
    accentSoft: '#FDEEDD',
    background: '#F7F8FA',
    card: '#FFFFFF',
    border: '#E6E8EC',
    text: '#1B1F23',
    textMuted: '#7A8189',
    white: '#FFFFFF',
    overlay: 'rgba(0,0,0,0.35)',
    //Estados
    success: '#1F8A70',
    successSoft: '#E3F4EC',
    warning: '#D99A1C',
    warningSoft: '#FDF3D7',
    danger: '#E0564F',
    dangerSoft: '#FDE8E6',
    //Extras
    blue: '#5B8DEF',
    blueSoft: '#E8EFFD',
    purple: '#9B7EDE',
    purpleSoft: '#EFEAFB',
    //Sombra de las tarjetas
    sombra: {
        shadowColor: '#000',
        shadowOpacity: 0.05,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 2 },
        elevation: 2,
        borderWidth: 0,
        borderColor: 'transparent',
    },
}

export type Colores = typeof claro

const oscuro: Colores = {
    primary: '#2DA884',
    primaryDark: '#1F8A70',
    primarySoft: '#173A30',
    accent: '#F4A261',
    accentSoft: '#3D2C1C',
    background: '#0E1311',
    card: '#18201D',
    border: '#2A3531',
    text: '#E7EEEA',
    textMuted: '#8F9C96',
    white: '#FFFFFF',
    overlay: 'rgba(0,0,0,0.6)',
    //Estados
    success: '#3DBE93',
    successSoft: '#163A2E',
    warning: '#E8B34A',
    warningSoft: '#3A3016',
    danger: '#F0716A',
    dangerSoft: '#3E1F1D',
    //Extras
    blue: '#7DA6F5',
    blueSoft: '#1E2A44',
    purple: '#B39BEA',
    purpleSoft: '#2C2440',
    //Sombra de las tarjetas
    sombra: {
        shadowColor: '#000',
        shadowOpacity: 0,
        shadowRadius: 0,
        shadowOffset: { width: 0, height: 0 },
        elevation: 0,
        borderWidth: 1,
        borderColor: '#222C28',
    },
}

export const paletas = { claro, oscuro }

export const estadosCuenta = (colors: Colores) => ({
    pagada: { label: 'Pagada', color: colors.success, background: colors.successSoft },
    pendiente: { label: 'Pendiente', color: colors.warning, background: colors.warningSoft },
    vencida: { label: 'Vencida', color: colors.danger, background: colors.dangerSoft },
})

export const radius = {
    sm: 8,
    md: 12,
    lg: 16,
}

export type CategoriaKey =
    | 'arriendo_servicios' | 'supermercado' | 'comida' | 'transporte' | 'suscripciones'
    | 'ropa' | 'cuidado_personal' | 'salud' | 'mascota' | 'ocio'
    | 'educacion' | 'hogar' | 'regalos' | 'viajes' | 'otros'

export const categorias: Record<CategoriaKey, { label: string, color: string, icon: IconName }> = {
    arriendo_servicios: { label: 'Arriendo y servicios', color: '#1F8A70', icon: 'home-outline' },
    supermercado: { label: 'Supermercado', color: '#E9B949', icon: 'cart-outline' },
    comida: { label: 'Comida fuera', color: '#F4A261', icon: 'restaurant-outline' },
    transporte: { label: 'Transporte', color: '#5B8DEF', icon: 'car-outline' },
    suscripciones: { label: 'Suscripciones', color: '#7C6FE0', icon: 'tv-outline' },
    ropa: { label: 'Ropa', color: '#EC4899', icon: 'shirt-outline' },
    cuidado_personal: { label: 'Cuidado personal', color: '#F9A8D4', icon: 'sparkles-outline' },
    salud: { label: 'Salud', color: '#EF6F6C', icon: 'medkit-outline' },
    mascota: { label: 'Mascota', color: '#A47551', icon: 'paw-outline' },
    ocio: { label: 'Ocio', color: '#14B8A6', icon: 'game-controller-outline' },
    educacion: { label: 'Educación', color: '#8DB43C', icon: 'school-outline' },
    hogar: { label: 'Artículos del hogar', color: '#64748B', icon: 'bed-outline' },
    regalos: { label: 'Regalos', color: '#D946EF', icon: 'gift-outline' },
    viajes: { label: 'Viajes', color: '#0EA5E9', icon: 'airplane-outline' },
    otros: { label: 'Otros', color: '#9B7EDE', icon: 'pricetag-outline' },
}

export type UbicacionKey = 'refrigerador' | 'congelador' | 'alacena' | 'aseo'

export const ubicaciones: Record<UbicacionKey, { label: string, icon: IconName }> = {
    refrigerador: { label: 'Refrigerador', icon: 'nutrition-outline' },
    congelador: { label: 'Congelador', icon: 'snow-outline' },
    alacena: { label: 'Alacena', icon: 'basket-outline' },
    aseo: { label: 'Aseo', icon: 'water-outline' },
}
