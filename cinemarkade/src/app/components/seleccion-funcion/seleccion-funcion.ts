import { registrarErrorUsuario } from '../../core/services/error-usuario';
import { CommonModule } from '@angular/common';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { Navbar } from '../navbar/navbar';
import { ListaEsperaService } from '../../core/lista-espera/lista-espera.service';
import { NotificacionService } from '../../core/notificacion/notificacion.service';
import { environment } from '../../../environments/environment';
import { Funcion, Proyeccion } from '../../core/funcion/funcion.model';
import { FuncionService } from '../../core/funcion/funcion.service';
import { Pelicula } from '../../core/pelicula/pelicula.model';
import { PeliculaService } from '../../core/pelicula/pelicula.service';
import { AuthService } from '../../auth/auth.service';
import { Modal } from '../modal/modal';
import { Resena } from '../resena/resena';
import { Estrellas } from '../estrellas/estrellas';
import { ResenaService } from '../../core/resena/resena.service';
import { GuardarResenaEvento, Resena as ResenaModel } from '../../core/resena/resena.model';

interface OpcionFecha {
    fecha: string;
    etiqueta: string;
}
interface OpcionHorario {
    funcion: Funcion;
    proyeccion: Proyeccion;
}

@Component({
    selector: 'app-seleccion-funcion',
    standalone: true,
    imports: [CommonModule, Navbar, Modal, Resena, Estrellas],
    templateUrl: './seleccion-funcion.html',
    styleUrl: './seleccion-funcion.scss',
})
export class SeleccionFuncion implements OnInit {
    private route = inject(ActivatedRoute);
    private router = inject(Router);
    private peliculaService = inject(PeliculaService);
    private funcionService = inject(FuncionService);
    readonly authService = inject(AuthService);
    private readonly resenaService = inject(ResenaService);
    private readonly destroyRef = inject(DestroyRef);
    private versionCarga = 0;
    private readonly espera = inject(ListaEsperaService);
    private readonly avisos = inject(NotificacionService);
    readonly modalEspera = signal<'agotada' | 'inscripta' | null>(null);
    readonly procesandoEspera = signal(false);
    readonly posicionEspera = signal<number | null>(null);
    readonly mensajeEspera = signal('');

    readonly resenas = signal<ResenaModel[]>([]);
    readonly cargandoResenas = signal(true);
    readonly guardandoResena = signal(false);
    readonly errorResenas = signal('');
    readonly mensajeResenas = signal('');
    readonly promedio = computed(() => {
        const resenas = this.resenas();

        return resenas.length
            ? resenas.reduce((suma, resena) => suma + resena.estrellas, 0) / resenas.length
            : 0;
    });

    pelicula = signal<Pelicula | null>(null);
    funciones = signal<Funcion[]>([]);
    cargando = signal(true);
    error = signal('');
    fechaSeleccionada = signal('');
    formatoSeleccionado = signal('');
    idiomaSeleccionado = signal('');
    horarioSeleccionado = signal<OpcionHorario | null>(null);
    paginaFechas = signal(0);
    mostrarModalEdad = signal(false);
    mensajeEdad = signal('');

    esPeliculaMas18 = computed(
        () => this.edadMinima(this.pelicula()?.restriccion_edad ?? '') >= 18,
    );

    readonly compraBloqueadaPorEdad = computed(() => {
        const usuario = this.authService.usuarioActual();
        const edadMinima = this.edadMinima(this.pelicula()?.restriccion_edad ?? '');

        if (!usuario || edadMinima === 0) {
            return false;
        }

        if (!usuario.fecha_nacimiento) {
            return true;
        }

        const edad = this.calcularEdad(usuario.fecha_nacimiento);

        return !Number.isFinite(edad) || edad < edadMinima;
    });

    fechas = computed<OpcionFecha[]>(() => {
        const fechas = [
            ...new Set(
                this.funciones()
                    .filter(
                        (f) =>
                            f.activa &&
                            f.fecha >= this.hoy() &&
                            f.fecha <= this.ultimoDiaVisible() &&
                            f.proyecciones.some(
                                (p) =>
                                    p.activa &&
                                    (f.fecha > this.hoy() ||
                                        p.horario.slice(0, 5) > this.horaActual()),
                            ),
                    )
                    .map((f) => f.fecha),
            ),
        ].sort();
        return fechas.map((fecha) => ({ fecha, etiqueta: this.etiquetaFecha(fecha) }));
    });

    fechasVisibles = computed(() =>
        this.fechas().slice(this.paginaFechas() * 4, this.paginaFechas() * 4 + 4),
    );
    hayPaginaAnterior = computed(() => this.paginaFechas() > 0);
    hayPaginaSiguiente = computed(() => (this.paginaFechas() + 1) * 4 < this.fechas().length);

    formatos = computed(() =>
        [
            ...new Set(
                this.funciones()
                    .filter(
                        (f) =>
                            f.fecha === this.fechaSeleccionada() &&
                            f.activa &&
                            f.proyecciones.some((p) => p.activa),
                    )
                    .map((f) => f.formato),
            ),
        ].sort(),
    );

    idiomas = computed(() =>
        [
            ...new Set(
                this.funciones()
                    .filter(
                        (f) =>
                            f.fecha === this.fechaSeleccionada() &&
                            f.activa &&
                            (!this.formatoSeleccionado() ||
                                f.formato === this.formatoSeleccionado()) &&
                            f.proyecciones.some((p) => p.activa),
                    )
                    .map((f) => f.idioma),
            ),
        ].sort(),
    );

    horarios = computed<OpcionHorario[]>(() =>
        this.funciones()
            .filter(
                (f) =>
                    f.activa &&
                    f.fecha === this.fechaSeleccionada() &&
                    (!this.formatoSeleccionado() || f.formato === this.formatoSeleccionado()) &&
                    (!this.idiomaSeleccionado() || f.idioma === this.idiomaSeleccionado()),
            )
            .flatMap((funcion) =>
                funcion.proyecciones
                    .filter(
                        (proyeccion) =>
                            proyeccion.activa &&
                            (funcion.fecha !== this.hoy() ||
                                proyeccion.horario.slice(0, 5) > this.horaActual()),
                    )
                    .map((proyeccion) => ({ funcion, proyeccion })),
            )
            .sort((a, b) => a.proyeccion.horario.localeCompare(b.proyeccion.horario)),
    );

    ngOnInit(): void {
        this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((parametros) => {
            void this.cargarPelicula(Number(parametros.get('id')));
        });
    }

    private async cargarPelicula(id: number): Promise<void> {
        const version = ++this.versionCarga;
        this.cargando.set(true);
        this.error.set('');
        this.resenas.set([]);
        this.errorResenas.set('');
        this.mensajeResenas.set('');
        this.cargandoResenas.set(true);
        this.guardandoResena.set(false);
        this.horarioSeleccionado.set(null);
        this.paginaFechas.set(0);

        if (!Number.isInteger(id) || id < 1) {
            this.error.set('La película solicitada no es válida.');
            this.cargando.set(false);
            return;
        }
        try {
            const [pelicula, funciones] = await Promise.all([
                this.peliculaService.obtenerPorId(id),
                this.funcionService.listarFuncionesPorPelicula(id),
            ]);

            if (version !== this.versionCarga) {
                return;
            }

            this.pelicula.set(pelicula);
            void this.cargarResenas();
            this.funciones.set(funciones);
            const primeraFecha = this.fechas()[0]?.fecha ?? '';
            this.fechaSeleccionada.set(primeraFecha);
            const regreso = Number(this.route.snapshot.queryParamMap.get('espera'));
            if (regreso) {
                const funcion = funciones.find(item => item.proyecciones.some(p => p.id === regreso));
                const proyeccion = funcion?.proyecciones.find(p => p.id === regreso);
                if (funcion && proyeccion) {
                    this.fechaSeleccionada.set(funcion.fecha);
                    this.horarioSeleccionado.set({ funcion, proyeccion });
                    await this.continuarCompra();
                }
            }
            this.formatoSeleccionado.set('');
            this.idiomaSeleccionado.set('');
        } catch (e) {
            if (version !== this.versionCarga) {
                return;
            }

            this.error.set(registrarErrorUsuario('Error al cargar la cartelera:', e));
        } finally {
            if (version === this.versionCarga) {
                this.cargando.set(false);
            }
        }
    }

    cambiarFecha(fecha: string): void {
        this.fechaSeleccionada.set(fecha);
        this.formatoSeleccionado.set('');
        this.idiomaSeleccionado.set('');
        this.horarioSeleccionado.set(null);
    }

    async cargarResenas(): Promise<void> {
        const pelicula = this.pelicula();

        if (!pelicula || this.guardandoResena()) {
            return;
        }

        this.cargandoResenas.set(true);
        const version = this.versionCarga;
        this.errorResenas.set('');
        this.mensajeResenas.set('');

        try {
            const resenas = await this.resenaService.listarPorPelicula(pelicula.id);

            if (version === this.versionCarga) {
                this.resenas.set(resenas);
            }
        } catch (error) {
            if (version === this.versionCarga) {
                this.errorResenas.set(
                    registrarErrorUsuario('Error en seleccion-funcion.ts:', error),
                );
            }
        } finally {
            if (version === this.versionCarga) {
                this.cargandoResenas.set(false);
            }
        }
    }

    async guardarResena(datos: GuardarResenaEvento): Promise<void> {
        const pelicula = this.pelicula();
        const version = this.versionCarga;

        if (!pelicula || this.guardandoResena()) {
            return;
        }

        this.guardandoResena.set(true);
        this.errorResenas.set('');
        this.mensajeResenas.set('');

        try {
            const resena =
                datos.id === null
                    ? await this.resenaService.crear(pelicula.id, datos)
                    : await this.resenaService.actualizar(datos.id, datos);

            if (version !== this.versionCarga) {
                return;
            }

            this.resenas.update((actuales) => [
                resena,
                ...actuales.filter((actual) => actual.id !== resena.id),
            ]);
            this.mensajeResenas.set('Tu reseña se guardó correctamente.');
        } catch (error) {
            if (version === this.versionCarga) {
                this.errorResenas.set(
                    registrarErrorUsuario('Error en seleccion-funcion.ts:', error),
                );
            }
        } finally {
            if (version === this.versionCarga) {
                this.guardandoResena.set(false);
            }
        }
    }

    async eliminarResena(id: number): Promise<void> {
        const version = this.versionCarga;

        if (this.guardandoResena()) {
            return;
        }

        this.guardandoResena.set(true);
        this.errorResenas.set('');
        this.mensajeResenas.set('');

        try {
            await this.resenaService.eliminar(id);

            if (version !== this.versionCarga) {
                return;
            }

            this.resenas.update((actuales) => actuales.filter((resena) => resena.id !== id));
            this.mensajeResenas.set('Tu reseña se eliminó correctamente.');
        } catch (error) {
            if (version === this.versionCarga) {
                this.errorResenas.set(
                    registrarErrorUsuario('Error en seleccion-funcion.ts:', error),
                );
            }
        } finally {
            if (version === this.versionCarga) {
                this.guardandoResena.set(false);
            }
        }
    }

    paginaAnterior(): void {
        if (this.hayPaginaAnterior()) this.paginaFechas.update((pagina) => pagina - 1);
    }

    paginaSiguiente(): void {
        if (this.hayPaginaSiguiente()) this.paginaFechas.update((pagina) => pagina + 1);
    }

    cambiarFormato(event: Event): void {
        this.formatoSeleccionado.set((event.target as HTMLSelectElement).value);
        this.idiomaSeleccionado.set('');
        this.horarioSeleccionado.set(null);
    }

    cambiarIdioma(event: Event): void {
        this.idiomaSeleccionado.set((event.target as HTMLSelectElement).value);
        this.horarioSeleccionado.set(null);
    }

    seleccionarHorario(opcion: OpcionHorario): void {
        if (!this.preventaDisponible(opcion.funcion)) {
            return;
        }

        this.horarioSeleccionado.set(opcion);
    }

    preventaDisponible(funcion: Funcion): boolean {
        if (!funcion.es_preventa) {
            return true;
        }

        return Boolean(
            funcion.fecha_disponible_preventa &&
                funcion.fecha_disponible_preventa <= this.hoy(),
        );
    }

    async continuarCompra(): Promise<void> {
        const seleccion = this.horarioSeleccionado();
        const pelicula = this.pelicula();
        if (
            !seleccion ||
            !pelicula ||
            this.compraBloqueadaPorEdad() ||
            this.authService.cargandoUsuario()
        ) {
            return;
        }

        const edadMinima = this.edadMinima(pelicula.restriccion_edad);
        if (edadMinima > 0 && (await this.authService.haySesionActiva())) {
            await this.authService.refrescarUsuarioActual();
            if (this.compraBloqueadaPorEdad()) {
                this.mensajeEdad.set(
                    `Tu perfil indica que todavía no tenés ${edadMinima} años. No podés comprar esta entrada.`,
                );
                this.mostrarModalEdad.set(true);
                return;
            }
        }

        if (this.procesandoEspera()) {
            return;
        }

        this.procesandoEspera.set(true);
        try {
            const estado = await this.espera.disponibilidad(seleccion.proyeccion.id);
            if (seleccion !== this.horarioSeleccionado()) {
                return;
            }

            if (!estado.libres) {
                this.posicionEspera.set(estado.posicion);
                this.mensajeEspera.set('');
                this.modalEspera.set(estado.posicion ? 'inscripta' : 'agotada');
                return;
            }

            this.abrirCompra(seleccion, pelicula, estado.turno);
        } catch (error) {
            this.error.set(error instanceof Error ? error.message : 'No pudimos consultar el horario.');
        } finally {
            this.procesandoEspera.set(false);
        }
    }

    private abrirCompra(seleccion: OpcionHorario, pelicula: Pelicula, turno: string | null): void {
        sessionStorage.setItem(
            'cinemarkade-proyeccion-seleccionada',
            JSON.stringify({
                peliculaId: pelicula.id,
                funcionId: seleccion.funcion.id,
                proyeccionId: seleccion.proyeccion.id,
                turnoEspera: turno,
                fecha: seleccion.funcion.fecha,
                horario: seleccion.proyeccion.horario,
                formato: seleccion.funcion.formato,
                idioma: seleccion.funcion.idioma,
                salaId: seleccion.funcion.sala_id,
                esEstreno: seleccion.funcion.es_estreno,
                esPreventa: seleccion.funcion.es_preventa,
                fechaDisponiblePreventa: seleccion.funcion.fecha_disponible_preventa,
                porcentajeRecargoPreventa: seleccion.funcion.porcentaje_recargo_preventa,
            }),
        );
        void this.router.navigate(['/compra']);
    }

    async anotarme(): Promise<void> {
        const seleccion = this.horarioSeleccionado();
        const pelicula = this.pelicula();
        if (!seleccion || !pelicula || this.procesandoEspera()) {
            return;
        }

        const usuario = this.authService.usuarioActual();
        if (!usuario) {
            await this.router.navigate(['/login'], {
                queryParams: { volver: '/funciones/' + pelicula.id + '?espera=' + seleccion.proyeccion.id },
            });
            return;
        }

        this.procesandoEspera.set(true);
        try {
            const push = this.avisos.suscribirPush(usuario.id, environment.VAPID_PUBLIC_KEY)
                .then(() => true, () => false);
            const habilitado = await push;
            const estado = await this.espera.disponibilidad(seleccion.proyeccion.id, true);
            if (estado.libres) {
                this.abrirCompra(seleccion, pelicula, estado.turno);
                return;
            }

            this.posicionEspera.set(estado.posicion);
            this.mensajeEspera.set(habilitado ? '' : 'Las notificaciones push no están activas en este dispositivo. Podés consultar tu turno desde el perfil.');
            this.modalEspera.set('inscripta');
            await this.espera.actualizar();
        } catch (error) {
            this.mensajeEspera.set(error instanceof Error ? error.message : 'No pudimos anotarte.');
        } finally {
            this.procesandoEspera.set(false);
        }
    }

    verListaEspera(): void {
        void this.router.navigate(['/lista-espera']);
    }

    cerrarModalEdad(): void {
        this.mostrarModalEdad.set(false);
    }

    private edadMinima(restriccion: string): number {
        const coincidencia = restriccion.match(/\+(\d+)/);
        return coincidencia ? Number(coincidencia[1]) : 0;
    }

    private calcularEdad(fechaNacimiento: string): number {
        const nacimiento = new Date(`${fechaNacimiento.slice(0, 10)}T12:00:00Z`);
        const hoy = new Date(`${this.hoy()}T12:00:00Z`);
        let edad = hoy.getUTCFullYear() - nacimiento.getUTCFullYear();
        const diferenciaMes = hoy.getUTCMonth() - nacimiento.getUTCMonth();
        if (
            diferenciaMes < 0 ||
            (diferenciaMes === 0 && hoy.getUTCDate() < nacimiento.getUTCDate())
        )
            edad--;
        return edad;
    }

    volver(): void {
        void this.router.navigate(['/']);
    }
    formatoHora(horario: string): string {
        return horario.slice(0, 5);
    }
    hoy(): string {
        return this.partesFechaHora().fecha;
    }
    private horaActual(): string {
        return this.partesFechaHora().hora;
    }

    private ultimoDiaVisible(): string {
        const ultimoDia = new Date(`${this.hoy()}T00:00:00Z`);
        ultimoDia.setUTCDate(ultimoDia.getUTCDate() + 6);
        return ultimoDia.toISOString().slice(0, 10);
    }

    private partesFechaHora(): { fecha: string; hora: string } {
        const parts = new Intl.DateTimeFormat('en-CA', {
            timeZone: 'America/Argentina/Buenos_Aires',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            hourCycle: 'h23',
        }).formatToParts(new Date());
        const get = (type: string) => parts.find((part) => part.type === type)!.value;
        return {
            fecha: `${get('year')}-${get('month')}-${get('day')}`,
            hora: `${get('hour')}:${get('minute')}`,
        };
    }

    private etiquetaFecha(fecha: string): string {
        if (fecha === this.hoy()) return 'HOY';
        const date = new Date(`${fecha}T12:00:00-03:00`);
        const weekday = new Intl.DateTimeFormat('es-AR', {
            weekday: 'short',
            timeZone: 'America/Argentina/Buenos_Aires',
        })
            .format(date)
            .replace('.', '')
            .toUpperCase();
        const dayMonth = new Intl.DateTimeFormat('es-AR', {
            day: '2-digit',
            month: '2-digit',
            timeZone: 'America/Argentina/Buenos_Aires',
        }).format(date);
        return `${weekday} ${dayMonth}`;
    }
}
