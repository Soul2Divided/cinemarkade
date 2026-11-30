import {
    ApplicationConfig,
    LOCALE_ID,
    provideBrowserGlobalErrorListeners,
    isDevMode,
} from '@angular/core';
import { registerLocaleData } from '@angular/common';
import localeEsAr from '@angular/common/locales/es-AR';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { provideServiceWorker } from '@angular/service-worker';
import { UserRepository } from './core/user/user.repository';
import { SupabaseUserAdapter } from './core/user/supabase-user.adapter';
import { PeliculaRepository } from './core/pelicula/pelicula.repository';
import { SupabasePeliculaAdapter } from './core/pelicula/supabase-pelicula.adapter';
import { SalaRepository } from './core/sala/sala.repository';
import { SupabaseSalaAdapter } from './core/sala/supabase-sala.adapter';
import { ProductoRepository } from './core/producto/producto.repository';
import { SupabaseProductoAdapter } from './core/producto/supabase-producto.adapter';
import { FuncionRepository } from './core/funcion/funcion.repository';
import { SupabaseFuncionAdapter } from './core/funcion/supabase-funcion.adapter';
import { CuponRepository } from './core/cupon/cupon.repository';
import { SupabaseCuponAdapter } from './core/cupon/supabase-cupon.adapter';
import { ComboRepository } from './core/combo/combo.repository';
import { SupabaseComboAdapter } from './core/combo/supabase-combo.adapter';
import { CompraRepository } from './core/compra/compra.repository';
import { SupabaseCompraAdapter } from './core/compra/supabase-compra.adapter';
import { DetalleCompraRepository } from './core/detalle-compra/detalle-compra.repository';
import { SupabaseDetalleCompraAdapter } from './core/detalle-compra/supabase-detalle-compra.adapter';
import { TarifaFormatoRepository } from './core/tarifa-formato/tarifa-formato.repository';
import { SupabaseTarifaFormatoAdapter } from './core/tarifa-formato/supabase-tarifa-formato.adapter';
import { ButacaRepository } from './core/butaca/butaca.repository';
import { SupabaseButacaAdapter } from './core/butaca/supabase-butaca.adapter';
import { ButacaProyeccionRepository } from './core/butaca-proyeccion/butaca-proyeccion.repository';
import { SupabaseButacaProyeccionAdapter } from './core/butaca-proyeccion/supabase-butaca-proyeccion.adapter';
import { CompraButacaRepository } from './core/compra-butaca/compra-butaca.repository';
import { SupabaseCompraButacaAdapter } from './core/compra-butaca/supabase-compra-butaca.adapter';
import { RecompensaRepository } from './core/recompensa/recompensa.repository';
import { SupabaseRecompensaAdapter } from './core/recompensa/supabase-recompensa.adapter';
import { ResenaRepository } from './core/resena/resena.repository';
import { SupabaseResenaAdapter } from './core/resena/supabase-resena.adapter';
import { UsuarioPruebaRepository } from './core/usuario-prueba/usuario-prueba.repository';
import { SupabaseUsuarioPruebaAdapter } from './core/usuario-prueba/supabase-usuario-prueba.adapter';
import { ReporteVentasRepository } from './core/reporte-ventas/reporte-ventas.repository';
import { SupabaseReporteVentasAdapter } from './core/reporte-ventas/supabase-reporte-ventas.adapter';
import { ListaEsperaRepository } from './core/lista-espera/lista-espera.repository';
import { SupabaseListaEsperaAdapter } from './core/lista-espera/supabase-lista-espera.adapter';
import { NotificacionRepository } from './core/notificacion/notificacion.repository';
import { SupabaseNotificacionAdapter } from './core/notificacion/supabase-notificacion.adapter';
import { PeticionPeliculaRepository } from './core/peticion-pelicula/peticion-pelicula.repository';
import { SupabasePeticionPeliculaAdapter } from './core/peticion-pelicula/supabase-peticion-pelicula.adapter';
import { TicketStorageRepository } from './core/compra/ticket-storage.repository';
import { SupabaseTicketStorageAdapter } from './core/compra/supabase-ticket-storage.adapter';
import { BorradorCompraRepository } from './core/compra/borrador-compra.repository';
import { BrowserBorradorCompraAdapter } from './core/compra/browser-borrador-compra.adapter';
import { CarritoCandyRepository } from './core/candy/carrito-candy.repository';
import { BrowserCarritoCandyAdapter } from './core/candy/browser-carrito-candy.adapter';
import { LogActividadRepository } from './core/log-actividad/log-actividad.repository';
import { SupabaseLogActividadAdapter } from './core/log-actividad/supabase-log-actividad.adapter';

registerLocaleData(localeEsAr, 'es-AR');

export const appConfig: ApplicationConfig = {
    providers: [
        { provide: UsuarioPruebaRepository, useClass: SupabaseUsuarioPruebaAdapter },
        { provide: ResenaRepository, useClass: SupabaseResenaAdapter },
        { provide: RecompensaRepository, useClass: SupabaseRecompensaAdapter },
        { provide: LOCALE_ID, useValue: 'es-AR' },
        provideBrowserGlobalErrorListeners(),
        provideServiceWorker('ngsw-worker.js', {
            enabled: !isDevMode(),
            registrationStrategy: 'registerWhenStable:30000',
        }),
        provideRouter(routes),
        { provide: UserRepository, useClass: SupabaseUserAdapter },
        { provide: PeliculaRepository, useClass: SupabasePeliculaAdapter },
        { provide: SalaRepository, useClass: SupabaseSalaAdapter },
        { provide: ProductoRepository, useClass: SupabaseProductoAdapter },
        { provide: FuncionRepository, useClass: SupabaseFuncionAdapter },
        { provide: CuponRepository, useClass: SupabaseCuponAdapter },
        { provide: ComboRepository, useClass: SupabaseComboAdapter },
        { provide: CompraRepository, useClass: SupabaseCompraAdapter },
        { provide: DetalleCompraRepository, useClass: SupabaseDetalleCompraAdapter },
        { provide: TarifaFormatoRepository, useClass: SupabaseTarifaFormatoAdapter },
        { provide: ButacaRepository, useClass: SupabaseButacaAdapter },
        { provide: ButacaProyeccionRepository, useClass: SupabaseButacaProyeccionAdapter },
        { provide: CompraButacaRepository, useClass: SupabaseCompraButacaAdapter },
        { provide: ReporteVentasRepository, useClass: SupabaseReporteVentasAdapter },
        { provide: ListaEsperaRepository, useClass: SupabaseListaEsperaAdapter },
        { provide: NotificacionRepository, useClass: SupabaseNotificacionAdapter },
        { provide: PeticionPeliculaRepository, useClass: SupabasePeticionPeliculaAdapter },
        { provide: TicketStorageRepository, useClass: SupabaseTicketStorageAdapter },
        { provide: BorradorCompraRepository, useClass: BrowserBorradorCompraAdapter },
        { provide: CarritoCandyRepository, useClass: BrowserCarritoCandyAdapter },
        { provide: LogActividadRepository, useClass: SupabaseLogActividadAdapter },
    ],
};
