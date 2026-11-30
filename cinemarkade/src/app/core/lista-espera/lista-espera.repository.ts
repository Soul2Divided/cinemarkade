import { Injectable } from '@angular/core';
import { ConteoEspera, Disponibilidad, InscripcionEspera } from './lista-espera.model';

@Injectable()
export abstract class ListaEsperaRepository {
    abstract listarPropias(): Promise<InscripcionEspera[]>;

    abstract disponibilidad(id: number, anotar: boolean): Promise<Disponibilidad>;

    abstract salir(id: number): Promise<void>;

    abstract conteos(): Promise<ConteoEspera[]>;
}
