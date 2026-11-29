import { registrarErrorUsuario } from '../../../core/services/error-usuario';
import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../../auth/auth.service';
import { ButacaProyeccionService } from '../../../core/butaca-proyeccion/butaca-proyeccion.service';
import { CompraButacaService } from '../../../core/compra-butaca/compra-butaca.service';
import { Compra } from '../../../core/compra/compra.model';
import { CompraService } from '../../../core/compra/compra.service';
import { DetalleCompraService } from '../../../core/detalle-compra/detalle-compra.service';
import { Funcion, Proyeccion } from '../../../core/funcion/funcion.model';
import { FuncionService } from '../../../core/funcion/funcion.service';
import { PeliculaService } from '../../../core/pelicula/pelicula.service';
import { TicketPdfService } from '../../../core/compra/ticket-pdf.service';
import { Loader } from '../../loader/loader';
import { Modal } from '../../modal/modal';
import { Navbar } from '../../navbar/navbar';
import { QrCompra } from '../../qr-compra/qr-compra';
import QRCode from 'qrcode';

interface EntradaPendiente {
    compra: Compra;
    pelicula: string;
    imagen: string | null;
    proyeccionId: number;
    fecha: string;
    horario: string;
    salaId: number;
    formato: string;
    idioma: string;
}

@Component({
    imports: [CommonModule, Navbar, Loader, Modal, QrCompra],
    selector: 'app-mis-entradas',
    styleUrl: './mis-entradas.scss',
    templateUrl: './mis-entradas.html',
})
export class MisEntradas implements OnInit {
    private readonly router = inject(Router);
    private readonly authService = inject(AuthService);
    private readonly compraService = inject(CompraService);
    private readonly compraButacaService = inject(CompraButacaService);
    private readonly detalleCompraService = inject(DetalleCompraService);
    private readonly butacaProyeccionService = inject(ButacaProyeccionService);
    private readonly funcionService = inject(FuncionService);
    private readonly peliculaService = inject(PeliculaService);
    private readonly ticketPdfService = inject(TicketPdfService);

    readonly entradas = signal<EntradaPendiente[]>([]);
    readonly cargando = signal(true);
    readonly error = signal('');
    readonly cargandoQrId = signal<string | null>(null);
    readonly qrCompra = signal<Compra | null>(null);
    readonly qrImagen = signal<string | null>(null);
    readonly cargandoPdfId = signal<string | null>(null);
    readonly errorPdf = signal('');
    readonly cancelacionSeleccionada = signal<EntradaPendiente | null>(null);
    readonly cancelandoId = signal<string | null>(null);
    readonly puntosReintegrados = signal<number | null>(null);

    async ngOnInit(): Promise<void> {
        try {
            const usuarioId = await this.authService.obtenerIdUsuarioSesion();

            if (!usuarioId) {
                await this.router.navigate(['/login']);

                return;
            }

            const [compras, funciones, peliculas] = await Promise.all([
                this.compraService.listarPorUsuario(usuarioId),
                this.funcionService.listarFunciones(),
                this.peliculaService.listarPeliculas(),
            ]);
            const peliculaPorId = new Map(peliculas.map((pelicula) => [pelicula.id, pelicula]));
            const funcionPorProyeccion = new Map<
                number,
                { funcion: Funcion; proyeccion: Proyeccion }
            >();
            for (const funcion of funciones) {
                for (const proyeccion of funcion.proyecciones) {
                    funcionPorProyeccion.set(proyeccion.id, { funcion, proyeccion });
                }
            }

            const ahora = Date.now();
            this.entradas.set(
                compras
                    .flatMap((compra) => {
                        const asociacion = funcionPorProyeccion.get(compra.proyeccion_id ?? -1);

                        if (
                            !asociacion ||
                            !compra.codigo_qr ||
                            compra.estado?.toLowerCase() !== 'confirmada'
                        ) {
                            return [];
                        }

                        const { funcion, proyeccion } = asociacion;
                        const fechaHora = new Date(
                            `${funcion.fecha.slice(0, 10)}T${proyeccion.horario}`,
                        ).getTime();

                        if (fechaHora <= ahora) {
                            return [];
                        }

                        return [
                            {
                                compra,
                                pelicula:
                                    peliculaPorId.get(funcion.pelicula_id)?.nombre ?? 'Película',
                                imagen: peliculaPorId.get(funcion.pelicula_id)?.imagen ?? null,
                                proyeccionId: proyeccion.id,
                                fecha: funcion.fecha,
                                horario: proyeccion.horario,
                                salaId: funcion.sala_id,
                                formato: funcion.formato,
                                idioma: funcion.idioma,
                            },
                        ];
                    })
                    .sort((a, b) => this.fechaHora(a).localeCompare(this.fechaHora(b))),
            );
        } catch (error) {
            console.error('No se pudieron cargar las entradas:', error);
            this.error.set(
                registrarErrorUsuario('Error en mis-entradas.ts:', error),
            );
        } finally {
            this.cargando.set(false);
        }
    }

    async mostrarQr(entrada: EntradaPendiente): Promise<void> {
        if (this.cargandoQrId() || this.cancelandoId()) {
            return;
        }

        this.cargandoQrId.set(entrada.compra.id);
        this.errorPdf.set('');
        this.cerrarQr();

        try {
            const compra = await this.obtenerCompraDisponible(entrada);
            const imagen = await QRCode.toDataURL(compra.codigo_qr!, { width: 480, margin: 4 });
            this.qrCompra.set(compra);
            this.qrImagen.set(imagen);
        } catch (error) {
            this.errorPdf.set(
                registrarErrorUsuario('Error en mis-entradas.ts:', error),
            );
        } finally {
            this.cargandoQrId.set(null);
        }
    }

    cerrarQr(): void {
        this.qrImagen.set(null);
        this.qrCompra.set(null);
    }

    async descargarTicket(entrada: EntradaPendiente): Promise<void> {
        if (this.cargandoPdfId() || this.cancelandoId()) {
            return;
        }

        this.cargandoPdfId.set(entrada.compra.id);
        this.errorPdf.set('');

        try {
            const compra = await this.obtenerCompraDisponible(entrada);
            const [filasButaca, detalles, butacasProyeccion] = await Promise.all([
                this.compraButacaService.listarPorCompra(entrada.compra.id),
                this.detalleCompraService.listarPorCompra(entrada.compra.id),
                this.butacaProyeccionService.listarPorProyeccion(entrada.proyeccionId),
            ]);
            const butacas = filasButaca
                .map((fila) =>
                    butacasProyeccion.find((item) => item.id === fila.butaca_proyeccion_id),
                )
                .filter((item): item is NonNullable<typeof item> => !!item);
            if (filasButaca.length === 0 || butacas.length !== filasButaca.length) {
                throw new Error(
                    'No se pudieron recuperar todas las butacas. Intentá nuevamente antes de descargar el ticket.',
                );
            }

            const qr = await QRCode.toDataURL(compra.codigo_qr!, { width: 320, margin: 2 });
            const pdf = this.ticketPdfService.generar({
                compraId: entrada.compra.id,
                codigoManual: compra.codigo_manual,
                qrDataUrl: qr,
                pelicula: entrada.pelicula,
                fecha: this.formatearFecha(entrada.fecha),
                horario: entrada.horario.slice(0, 5),
                sala: entrada.salaId,
                formato: entrada.formato,
                idioma: entrada.idioma,
                butacas: butacas.map((item, indice) => ({
                    etiqueta: `${item.butaca.fila}${item.butaca.columna}${item.butaca.tipo === 'vip' ? ' VIP' : ''}`,
                    importe: Number(filasButaca[indice].precio_unitario ?? 0),
                    puntos: Number(filasButaca[indice].puntos_usados ?? 0),
                })),
                detalles: detalles.map((detalle) => ({
                    nombre: `${detalle.nombre_item ?? 'Producto'}${detalle.medio_pago === 'puntos' ? ` (${detalle.puntos_usados ?? 0} PTS)` : ''}`,
                    cantidad: detalle.cantidad ?? 1,
                    total: (detalle.precio_unitario ?? 0) * (detalle.cantidad ?? 1),
                })),
                descuento: compra.descuento_aplicado,
                total: compra.total,
                puntos: compra.puntos_generados,
                puntosUsados:
                    filasButaca.reduce((s, b) => s + Number(b.puntos_usados ?? 0), 0) +
                    detalles.reduce((s, d) => s + Number(d.puntos_usados ?? 0), 0),
            });
            this.ticketPdfService.descargar(pdf, entrada.compra.id);
        } catch (error) {
            console.error('No se pudo preparar el ticket:', error);
            this.errorPdf.set(
                registrarErrorUsuario('Error en mis-entradas.ts:', error),
            );
        } finally {
            this.cargandoPdfId.set(null);
        }
    }

    puedeCancelar(entrada: EntradaPendiente): boolean {
        const inicio = new Date(
            `${entrada.fecha.slice(0, 10)}T${entrada.horario.slice(0, 8)}-03:00`,
        ).getTime();

        return inicio - Date.now() >= 2 * 60 * 60 * 1000;
    }

    abrirCancelacion(entrada: EntradaPendiente): void {
        this.cancelacionSeleccionada.set(entrada);
        this.puntosReintegrados.set(null);
    }

    cerrarCancelacion(): void {
        if (this.cancelandoId()) {
            return;
        }

        this.cancelacionSeleccionada.set(null);
        this.puntosReintegrados.set(null);
    }

    async confirmarCancelacion(): Promise<void> {
        const entrada = this.cancelacionSeleccionada();

        if (!entrada || this.cancelandoId()) {
            return;
        }

        this.cancelandoId.set(entrada.compra.id);
        this.errorPdf.set('');

        try {
            const puntos = await this.compraService.cancelarCompra(entrada.compra.id);
            this.entradas.update((actuales) =>
                actuales.filter((item) => item.compra.id !== entrada.compra.id),
            );
            await this.authService.refrescarUsuarioActual();
            this.puntosReintegrados.set(puntos);
        } catch (error) {
            console.error('No se pudo cancelar la compra:', error);
            this.errorPdf.set(
                registrarErrorUsuario('Error en mis-entradas.ts:', error),
            );
        } finally {
            this.cancelandoId.set(null);
        }
    }

    volverAlPerfil(): void {
        void this.router.navigate(['/perfil']);
    }

    private fechaHora(entrada: EntradaPendiente): string {
        return `${entrada.fecha.slice(0, 10)}T${entrada.horario}`;
    }

    private async obtenerCompraDisponible(entrada: EntradaPendiente): Promise<Compra> {
        const compra = await this.compraService.obtenerPorId(entrada.compra.id);
        const inicio = new Date(
            `${entrada.fecha.slice(0, 10)}T${entrada.horario.slice(0, 8)}-03:00`,
        ).getTime();

        if (
            compra.proyeccion_id !== entrada.proyeccionId ||
            compra.estado?.toLowerCase() !== 'confirmada' ||
            !compra.codigo_qr ||
            !Number.isFinite(inicio) ||
            inicio <= Date.now()
        ) {
            this.entradas.update((items) => items.filter((item) => item.compra.id !== compra.id));
            throw new Error('Esta entrada ya fue utilizada, cancelada o su función ya comenzó.');
        }

        this.entradas.update((items) =>
            items.map((item) => (item.compra.id === compra.id ? { ...item, compra } : item)),
        );

        return compra;
    }

    formatearFecha(fecha: string): string {
        const [anio, mes, dia] = fecha.slice(0, 10).split('-').map(Number);

        if (!anio || !mes || !dia) {
            return fecha;
        }

        return new Date(anio, mes - 1, dia, 12).toLocaleDateString('es-AR', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
        });
    }
}
