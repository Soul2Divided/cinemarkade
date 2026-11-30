import { Injectable, computed, inject, signal } from '@angular/core';
import { ConteoEspera, Disponibilidad, InscripcionEspera } from './lista-espera.model';
import { ListaEsperaRepository } from './lista-espera.repository';
import { AuthService } from '../../auth/auth.service';

@Injectable({ providedIn: 'root' })
export class ListaEsperaService {
    private readonly repository = inject(ListaEsperaRepository);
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
        let listas: InscripcionEspera[];
        try {
            listas = await this.repository.listarPropias();
        } catch {
            if (version === this.version && usuario === this.auth.usuarioActual()?.id) {
                this.error.set('No pudimos actualizar tus listas de espera.');
                this.cargando.set(false);
            }
            return;
        }

        if (version !== this.version || usuario !== this.auth.usuarioActual()?.id) {
            return;
        }

        this.cargando.set(false);
        this.error.set('');
        if (listas.length) {
            this.diferenciaReloj = Date.parse(listas[0].ahora) - Date.now();
        }

        this.actualizarReloj();
        this.listas.set(listas);
    }

    async disponibilidad(id: number, anotar = false): Promise<Disponibilidad> {
        const estado = await this.repository.disponibilidad(id, anotar);
        this.diferenciaReloj = Date.parse(estado.ahora) - Date.now();
        this.actualizarReloj();
        return estado;
    }

    vencido(vence?: string | null): boolean {
        return !!vence && this.ahora() >= Date.parse(vence);
    }

    async buscarTurno(id: string): Promise<InscripcionEspera | undefined> {
        try {
            const listas = await this.repository.listarPropias();
            return listas.find(lista => lista.id === id && lista.vence_en);
        } catch {
            throw new Error('No pudimos recuperar tu turno. Volvé a abrir el aviso.');
        }
    }

    async salir(id: number): Promise<void> {
        await this.repository.salir(id);
        await this.actualizar();
    }

    async conteos(): Promise<Map<number, ConteoEspera>> {
        const filas = await this.repository.conteos();
        return new Map(filas.map(fila => [fila.proyeccion_id, fila]));
    }

    restante(turno: InscripcionEspera): string {
        const segundos = Math.max(0, Math.ceil((Date.parse(turno.vence_en!) - this.ahora()) / 1000));
        return Math.floor(segundos / 60) + ':' + String(segundos % 60).padStart(2, '0');
    }
}
