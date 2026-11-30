import { Component, effect, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { Navbar } from '../../navbar/navbar';
import { InscripcionEspera } from '../../../core/lista-espera/lista-espera.model';
import { ListaEsperaService } from '../../../core/lista-espera/lista-espera.service';

@Component({
    imports: [Navbar],
    templateUrl: './lista-espera.html',
    styleUrl: './lista-espera.scss',
})
export class ListaEspera {
    readonly espera = inject(ListaEsperaService);
    private readonly router = inject(Router);
    private readonly parametros = toSignal(inject(ActivatedRoute).queryParamMap);

    readonly mensaje = signal('');
    readonly ocupado = signal(false);

    constructor() {
        effect(limpiar => {
            const enlace = this.parametros()?.get('turno') ?? null;
            if (!enlace) {
                return;
            }

            let vigente = true;
            limpiar(() => { vigente = false; });
            void this.espera.buscarTurno(enlace).then(turno => {
                if (!vigente) {
                    return;
                }
                if (turno) {
                    void this.comprar(turno);
                } else {
                    this.mensaje.set('Ese turno ya terminó o pertenece a otra cuenta.');
                }
            }).catch(() => {
                if (vigente) {
                    this.mensaje.set('No pudimos abrir el aviso. Podés elegir tu turno en esta lista.');
                }
            });
        });
    }

    async comprar(turno: InscripcionEspera): Promise<void> {
        if (this.ocupado()) {
            return;
        }

        this.ocupado.set(true);
        try {
            const actual = await this.espera.disponibilidad(turno.proyeccion_id);
            if (actual.turno !== turno.id || !actual.libres) {
                this.mensaje.set('Tu turno ya terminó.');
                await this.espera.actualizar();
                return;
            }

            sessionStorage.setItem('cinemarkade-proyeccion-seleccionada', JSON.stringify(turno.seleccion));
            await this.router.navigate(['/compra']);
        } catch (error) {
            this.mensaje.set(error instanceof Error ? error.message : 'No pudimos abrir la compra.');
        } finally {
            this.ocupado.set(false);
        }
    }

    async salir(turno: InscripcionEspera): Promise<void> {
        this.ocupado.set(true);
        try {
            await this.espera.salir(turno.proyeccion_id);
            this.mensaje.set('Saliste de la lista de espera.');
        } catch (error) {
            this.mensaje.set(error instanceof Error ? error.message : 'No pudimos actualizar la lista.');
        } finally {
            this.ocupado.set(false);
        }
    }
}
