import { Injectable, inject } from '@angular/core';
import { SupabaseService } from '../services/supabase.service';
import { ConteoEspera, Disponibilidad, InscripcionEspera } from './lista-espera.model';
import { ListaEsperaRepository } from './lista-espera.repository';

@Injectable({ providedIn: 'root' })
export class SupabaseListaEsperaAdapter implements ListaEsperaRepository {
    private readonly db = inject(SupabaseService).supabaseClient;

    async listarPropias(): Promise<InscripcionEspera[]> {
        const { data, error } = await this.db.rpc('mis_listas_espera');
        if (error) {
            throw new Error(error.message);
        }

        return (data ?? []) as InscripcionEspera[];
    }

    async disponibilidad(id: number, anotar: boolean): Promise<Disponibilidad> {
        const { data, error } = await this.db.rpc('disponibilidad_espera', {
            p_id: id,
            p_anotar: anotar,
        });

        if (error) {
            throw new Error(error.code === 'P0001' ? error.message : 'No se pudo consultar la disponibilidad.');
        }

        return data as Disponibilidad;
    }

    async salir(id: number): Promise<void> {
        const { error } = await this.db.rpc('salir_lista_espera', { p_id: id });
        if (error) {
            throw new Error('No pudimos quitarte de la lista. Volvé a intentarlo.');
        }
    }

    async conteos(): Promise<ConteoEspera[]> {
        const { data, error } = await this.db.rpc('conteo_lista_espera');
        if (error) {
            throw new Error('No pudimos cargar la cantidad de personas en espera.');
        }

        return (data ?? []) as ConteoEspera[];
    }
}
