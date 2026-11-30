export interface InscripcionEspera {
    id: string;
    proyeccion_id: number;
    pelicula: string;
    fecha: string;
    horario: string;
    sala: number;
    posicion: number;
    vence_en: string | null;
    ahora: string;
    seleccion: Record<string, unknown>;
}

export interface Disponibilidad {
    ahora: string;
    vence_en: string | null;
    libres: number;
    posicion: number | null;
    turno: string | null;
}

export interface ConteoEspera {
    proyeccion_id: number;
    esperando: number;
    activo: boolean;
}
