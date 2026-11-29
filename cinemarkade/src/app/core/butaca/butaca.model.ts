export type TipoButaca = 'normal' | 'vip' | 'discapacidad';

export const RECARGO_BUTACA_VIP = 5000;

export interface Butaca {
    id: number;
    sala_id: number | null;
    fila: string | null;
    columna: number | null;
    tipo: TipoButaca | null;
}
