export type MedioPagoCompra = 'dinero' | 'puntos';

export type EstadoCompra = string;

export interface Compra {
    id: string;
    usuario_id: string | null;
    proyeccion_id: number | null;
    fecha_compra: string | null;
    estado: EstadoCompra | null;
    total: number;
    creditos_usados: number | null;
    codigo_qr: string | null;
    codigo_manual?: string;
    solicitud_id?: string;
    descuento_aplicado?: { codigo: string; porcentaje: number; importe: number } | null;
    url_pdf: string | null;
    puntos_generados: number;
}

export type CompraInput = Omit<Compra, 'id' | 'fecha_compra' | 'codigo_qr' | 'url_pdf'> & {
    id?: string;
    fecha_compra?: string | null;
    codigo_qr?: string | null;
    url_pdf?: string | null;
};

export interface ConfirmarCompraInput {
    turno_espera?: string | null;
    tipo_compra?: 'entradas' | 'candy';
    solicitud_id: string;
    cupon_codigo: string | null;
    recompensas: {
        recompensa_id: number;
        cantidad: number;
        costo_puntos: number;
        version?: number;
    }[];
    proyeccion_id: number | null;
    total: number;
    creditos_usados: number;
    puntos_generados: number;
    butacas: {
        recompensa_id?: number;
        butaca_proyeccion_id: number;
        medio_pago: MedioPagoCompra;
        precio_unitario: number;
        puntos_usados: number;
    }[];
    detalles: {
        producto_id: number | null;
        combo_id: number | null;
        tipo_item: 'producto' | 'combo';
        nombre_item: string;
        cantidad: number;
        precio_unitario: number;
        medio_pago: MedioPagoCompra;
        puntos_usados: number;
        puntos_generados: number;
    }[];
}

export interface CompraValidadaQr {
    compra: Compra;
    pelicula: string;
    fecha: string;
    horario: string;
    sala_id: number;
    formato: string;
    idioma: string;
    butacas: {
        fila: string;
        columna: number;
        tipo: string;
        precio_unitario: number;
        puntos_usados?: number;
    }[];
    detalles: {
        nombre_item: string;
        cantidad: number;
        precio_unitario: number;
        tipo_item: 'producto' | 'combo';
        puntos_usados?: number;
    }[];
}
