import { BorradorCompra } from './borrador-compra.model';

export interface DatosEntradaCompra {
    pelicula: string;
    fecha: string;
    horario: string;
    sala: number;
    formato: string;
    idioma: string;
    cantidadEntradas: number;
    entradas: { butaca: string; vip: boolean; precio: number; canjeada: boolean }[];
}

export interface LineaResumenCompra {
    id: number;
    nombre: string;
    cantidad: number;
    importe: number;
}

export interface TotalesResumenCompra {
    bruto: number;
    total: number;
    puntos: number;
    cupon: BorradorCompra['cupon'];
}

export interface ResumenCompra {
    entrada: DatosEntradaCompra | null;
    productos: LineaResumenCompra[];
    recompensas: LineaResumenCompra[];
    totales: TotalesResumenCompra;
}
