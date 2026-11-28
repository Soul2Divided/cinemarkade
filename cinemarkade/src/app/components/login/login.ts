import { registrarErrorUsuario } from '../../core/services/error-usuario';
import { Component, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Navbar } from '../navbar/navbar';
import { ActivatedRoute, Router } from '@angular/router';
import { Modal } from '../modal/modal';
import { Loader } from '../loader/loader';
import { AuthService } from '../../auth/auth.service';
import { UsuarioPruebaService } from '../../core/usuario-prueba/usuario-prueba.service';

@Component({
    imports: [Navbar, ReactiveFormsModule, Modal, Loader],
    selector: 'app-login',
    styleUrl: './login.scss',
    templateUrl: './login.html',
})
export class Login {
    errorMessage: string = '';
    rolLogueado: string = '';
    mostrarModal = signal<boolean>(false);
    mostrarLoader = signal<boolean>(false);

    formLogin = new FormGroup({
        email: new FormControl('', [Validators.required, Validators.email]),
        password: new FormControl('', [Validators.required]),
    });

    constructor(
        private router: Router,
        private route: ActivatedRoute,
        private authService: AuthService,
        usuarioPruebaService: UsuarioPruebaService,
    ) {
        const credenciales = usuarioPruebaService.consumirAutocompletado();

        if (credenciales) {
            this.formLogin.patchValue(credenciales);
        }
    }

    async onSubmit(): Promise<void> {
        if (this.mostrarLoader() || this.mostrarModal()) {
            return;
        }
        if (!this.formLogin.valid) {
            this.formLogin.markAllAsTouched();
            this.triggerError('POR FAVOR COMPLETÁ TODOS LOS CAMPOS');
            return;
        }

        this.errorMessage = '';
        this.mostrarLoader.set(true);

        try {
            const { email, password } = this.formLogin.getRawValue();
            const usuario = await this.authService.iniciarSesion(email ?? '', password ?? '');
            this.rolLogueado = usuario.rol;
            this.mostrarModal.set(true);
        } catch (error) {
            this.triggerError(registrarErrorUsuario('Error en login.ts:', error));
        } finally {
            this.mostrarLoader.set(false);
        }
    }

    cerrarModal(): void {
        this.mostrarModal.set(false);
        const volver = this.route.snapshot.queryParamMap.get('volver') ?? '';
        if (/^\/lista-espera(?:\?turno=[\da-f-]+)?$/i.test(volver) ||
            /^\/funciones\/\d+\?espera=\d+$/.test(volver)) {
            void this.router.navigateByUrl(volver);
            return;
        }

        const destino =
            this.rolLogueado === 'admin'
                ? '/admin'
                : this.rolLogueado === 'empleado'
                  ? '/admin'
                  : '/home';
        this.router.navigate([destino]);
    }

    triggerError(msg: string): void {
        this.errorMessage = msg;
        setTimeout(() => {
            this.errorMessage = '';
        }, 3000);
    }

    irASeleccion(): void {
        this.router.navigate(['/select-login']);
    }
}
