import { Component, effect, inject } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { AuthService } from './auth/auth.service';
import { ListaEsperaService } from './core/lista-espera/lista-espera.service';

@Component({
  imports: [RouterOutlet, RouterLink],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})

export class App {
    readonly espera = inject(ListaEsperaService);
    private readonly auth = inject(AuthService);

    constructor() {
        effect((limpiar) => {
            const usuario = this.auth.usuarioActual()?.id;
            this.espera.limpiar();
            if (!usuario || typeof window === 'undefined') {
                return;
            }

            const actualizar = () => void this.espera.actualizar();
            actualizar();
            const consultas = window.setInterval(actualizar, 15000);
            const reloj = window.setInterval(() => this.espera.actualizarReloj(), 1000);
            window.addEventListener('focus', actualizar);

            limpiar(() => {
                window.clearInterval(consultas);
                window.clearInterval(reloj);
                window.removeEventListener('focus', actualizar);
            });
        });
    }
}
