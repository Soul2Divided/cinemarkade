import { Injectable, computed, inject, signal } from '@angular/core';
import { SupabaseService } from '../services/supabase.service';
import { AuthService } from '../../auth/auth.service';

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

interface Disponibilidad {
    ahora: string;
    vence_en: string | null;
    libres: number;
    posicion: number | null;
    turno: string | null;
}

interface ConteoEspera {
    proyeccion_id: number;
    esperando: number;
    activo: boolean;
}

@Injectable({ providedIn: 'root' })
export class ListaEsperaService {
    private readonly db = inject(SupabaseService).supabaseClient;
    private readonly auth = inject(AuthService);
    private version = 0;
    private diferenciaReloj = 0;

    readonly listas = signal<InscripcionEspera[]>([]);
    readonly error = signal('');
    readonly cargando = signal(true);
    readonly ahora = signal(Date.now());
    readonly turnos = computed(() => this.listas().filter(lista =>
        lista.vence_en && Date.parse(lista.vence_en) > this.ahora()
    ));

    actualizarReloj(): void {
        this.ahora.set(Date.now() + this.diferenciaReloj);
    }

    limpiar(): void {
        this.version++;
        this.listas.set([]);
        this.error.set('');
        this.cargando.set(true);
    }

    async actualizar(): Promise<void> {
        const usuario = this.auth.usuarioActual()?.id;
        if (!usuario) {
            return;
        }

        const version = ++this.version;
        const { data, error } = await this.db.rpc('mis_listas_espera');
        if (version !== this.version || usuario !== this.auth.usuarioActual()?.id) {
            return;
        }

        this.cargando.set(false);
        this.error.set(error ? 'No pudimos actualizar tus listas de espera.' : '');
        if (error) {
            return;
        }

        const listas = (data ?? []) as InscripcionEspera[];
        if (listas.length) {
            this.diferenciaReloj = Date.parse(listas[0].ahora) - Date.now();
        }

        this.actualizarReloj();
        this.listas.set(listas);
    }

    async disponibilidad(id: number, anotar = false): Promise<Disponibilidad> {
        const { data, error } = await this.db.rpc('disponibilidad_espera', {
            p_id: id,
            p_anotar: anotar,
        });

        if (error) {
            throw new Error(error.code === 'P0001' ? error.message : 'No se pudo consultar la disponibilidad.');
        }

        const estado = data as Disponibilidad;
        this.diferenciaReloj = Date.parse(estado.ahora) - Date.now();
        this.actualizarReloj();
        return estado;
    }

    vencido(vence?: string | null): boolean {
        return !!vence && this.ahora() >= Date.parse(vence);
    }

    async buscarTurno(id: string): Promise<InscripcionEspera | undefined> {
        const { data, error } = await this.db.rpc('mis_listas_espera');
        if (error) {
            throw new Error('No pudimos recuperar tu turno. Volvé a abrir el aviso.');
        }

        return ((data ?? []) as InscripcionEspera[]).find(lista => lista.id === id && lista.vence_en);
    }

    async salir(id: number): Promise<void> {
        const { error } = await this.db.rpc('salir_lista_espera', { p_id: id });
        if (error) {
            throw new Error('No pudimos quitarte de la lista. Volvé a intentarlo.');
        }

        await this.actualizar();
    }

    async conteos(): Promise<Map<number, ConteoEspera>> {
        const { data, error } = await this.db.rpc('conteo_lista_espera');
        if (error) {
            throw new Error('No pudimos cargar la cantidad de personas en espera.');
        }

        return new Map(((data ?? []) as ConteoEspera[]).map(fila => [fila.proyeccion_id, fila]));
    }

    restante(turno: InscripcionEspera): string {
        const segundos = Math.max(0, Math.ceil((Date.parse(turno.vence_en!) - this.ahora()) / 1000));
        return Math.floor(segundos / 60) + ':' + String(segundos % 60).padStart(2, '0');
    }
}
