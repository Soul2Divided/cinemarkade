import { Routes } from '@angular/router';
import { adminGuard, seccionAdminGuard } from './guards/admin-guard';
import { authGuard } from './guards/auth-guard';
import { employeeGuard } from './guards/employee-guard';

export const routes: Routes = [
    /*--- Sitio público y acceso ---*/
    {
        path: '',
        loadComponent: () => import('./components/home-page/home-page').then((m) => m.HomePage),
    },
    {
        path: 'home',
        loadComponent: () => import('./components/home-page/home-page').then((m) => m.HomePage),
    },
    {
        path: 'invitado',
        loadComponent: () =>
            import('./components/guest-screen/guest-screen').then((m) => m.GuestScreen),
    },
    {
        path: 'select-login',
        loadComponent: () =>
            import('./components/select-login/select-login').then((m) => m.SelectLogin),
    },
    {
        path: 'login',
        loadComponent: () => import('./components/login/login').then((m) => m.Login),
    },
    {
        path: 'register',
        loadComponent: () => import('./components/register/register').then((m) => m.Register),
    },
    {
        path: 'funciones/:id',
        loadComponent: () =>
            import('./components/seleccion-funcion/seleccion-funcion').then(
                (m) => m.SeleccionFuncion,
            ),
    },
    /*--- Flujo de compra ---*/
    {
        path: 'tienda',
        loadComponent: () => import('./components/tienda-candy/tienda-candy').then((m) => m.TiendaCandy),
    },
    {
        path: 'candy',
        redirectTo: 'tienda',
        pathMatch: 'full',
    },
    {
        path: 'compra',
        loadComponent: () => import('./components/compra/compra').then((m) => m.Compra),
    },
    {
        path: 'butacas',
        loadComponent: () =>
            import('./components/seleccion-butacas/seleccion-butacas').then(
                (m) => m.SeleccionButacas,
            ),
    },
    {
        path: 'confirmacion-compra',
        loadComponent: () =>
            import('./components/confirmacion-compra/confirmacion-compra').then(
                (m) => m.ConfirmacionCompra,
            ),
    },
    /*--- Administrador ---*/
    {
        path: 'admin',
        canActivate: [adminGuard],
        canActivateChild: [seccionAdminGuard],
        loadComponent: () =>
            import('./components/admin/admin-layout/admin-layout').then((m) => m.AdminLayout),
        children: [
            /*--- Inicio, reportes y auditoría ---*/
            {
                path: '',
                pathMatch: 'full',
                loadComponent: () => import('./components/admin/seccion-pendiente/seccion-pendiente').then(m => m.SeccionPendiente)
            },
            {
                path: 'reportes',
                data: { permiso: 'reportes', titulo: 'Reportes y estadísticas' },
                loadComponent: () =>
                    import('./components/admin/reporte-ventas/reporte-ventas').then(
                        (m) => m.ReporteVentas,
                    ),
            },
            {
                path: 'estadisticas',
                redirectTo: 'reportes',
                pathMatch: 'full'
            },
            {
                path: 'log-actividad',
                data: { permiso: 'auditoria', titulo: 'Registro de actividad' },
                loadComponent: () => import('./components/admin/log-actividad/log-actividad').then(m => m.LogActividadComponent)
            },
            /*--- Puntos y recompensas ---*/
            {
                path: 'puntos',
                data: { permiso: 'recompensas' },
                loadComponent: () =>
                    import('./components/admin/recompensas/recompensas').then((m) => m.Recompensas),
            },
            {
                path: 'nueva-recompensa',
                data: { formulario: true, permiso: 'recompensas' },
                loadComponent: () =>
                    import('./components/admin/recompensas/recompensas').then((m) => m.Recompensas),
            },
            {
                path: 'editar-recompensa/:id',
                data: { formulario: true, permiso: 'recompensas' },
                loadComponent: () =>
                    import('./components/admin/recompensas/recompensas').then((m) => m.Recompensas),
            },
            /*--- Películas y propuestas ---*/
            {
                path: 'peliculas',
                data: { permiso: 'peliculas' },
                loadComponent: () =>
                    import('./components/admin/abm-pelicula/abm-pelicula').then(
                        (m) => m.AbmPelicula,
                    ),
            },
            {
                path: 'peticiones',
                data: { permiso: 'peticiones', titulo: 'Peticiones de usuarios' },
                loadComponent: () =>
                    import('./components/admin/peticiones-usuarios/peticiones-usuarios').then(
                        (m) => m.PeticionesUsuarios,
                    ),
            },
            {
                path: 'nueva-pelicula',
                data: { permiso: 'peliculas' },
                loadComponent: () =>
                    import('./components/admin/add-pelicula/add-pelicula').then(
                        (m) => m.AddPelicula,
                    ),
            },
            {
                path: 'editar-pelicula/:id',
                data: { permiso: 'peliculas' },
                loadComponent: () =>
                    import('./components/admin/add-pelicula/add-pelicula').then(
                        (m) => m.AddPelicula,
                    ),
            },
            /*--- Salas ---*/
            {
                path: 'salas',
                data: { permiso: 'salas' },
                loadComponent: () =>
                    import('./components/admin/abm-sala/abm-sala').then((m) => m.AbmSala),
            },
            {
                path: 'nueva-sala',
                data: { permiso: 'salas' },
                loadComponent: () =>
                    import('./components/admin/add-sala/add-sala').then((m) => m.AddSala),
            },
            {
                path: 'editar-sala/:id',
                data: { permiso: 'salas' },
                loadComponent: () =>
                    import('./components/admin/add-sala/add-sala').then((m) => m.AddSala),
            },
            /*--- Productos y combos ---*/
            {
                path: 'productos',
                data: { permiso: 'productos' },
                loadComponent: () =>
                    import('./components/admin/abm-producto/abm-producto').then(
                        (m) => m.AbmProducto,
                    ),
            },
            {
                path: 'nuevo-producto',
                data: { permiso: 'productos' },
                loadComponent: () =>
                    import('./components/admin/add-producto/add-producto').then(
                        (m) => m.AddProducto,
                    ),
            },
            {
                path: 'editar-producto/:id',
                data: { permiso: 'productos' },
                loadComponent: () =>
                    import('./components/admin/add-producto/add-producto').then(
                        (m) => m.AddProducto,
                    ),
            },
            {
                path: 'combos',
                data: { permiso: 'combos' },
                loadComponent: () =>
                    import('./components/admin/abm-combo/abm-combo').then((m) => m.AbmCombo),
            },
            {
                path: 'nuevo-combo',
                data: { permiso: 'combos' },
                loadComponent: () =>
                    import('./components/admin/add-combo/add-combo').then((m) => m.AddCombo),
            },
            {
                path: 'editar-combo/:id',
                data: { permiso: 'combos' },
                loadComponent: () =>
                    import('./components/admin/add-combo/add-combo').then((m) => m.AddCombo),
            },
            /*--- Funciones ---*/
            {
                path: 'funciones',
                data: { permiso: 'funciones' },
                loadComponent: () =>
                    import('./components/admin/abm-funcion/abm-funcion').then((m) => m.AbmFuncion),
            },
            {
                path: 'nueva-funcion',
                data: { permiso: 'funciones' },
                loadComponent: () =>
                    import('./components/admin/add-funcion/add-funcion').then((m) => m.AddFuncion),
            },
            {
                path: 'editar-funcion/:id',
                data: { permiso: 'funciones' },
                loadComponent: () =>
                    import('./components/admin/add-funcion/add-funcion').then((m) => m.AddFuncion),
            },
            /*--- Cupones y empleados ---*/
            {
                path: 'cupones',
                data: { permiso: 'cupones' },
                loadComponent: () =>
                    import('./components/admin/abm-cupon/abm-cupon').then((m) => m.AbmCupon),
            },
            {
                path: 'nuevo-cupon',
                data: { permiso: 'cupones' },
                loadComponent: () =>
                    import('./components/admin/add-cupon/add-cupon').then((m) => m.AddCupon),
            },
            {
                path: 'editar-cupon/:id',
                data: { permiso: 'cupones' },
                loadComponent: () =>
                    import('./components/admin/add-cupon/add-cupon').then((m) => m.AddCupon),
            },
            {
                path: 'nuevo-empleado',
                data: { soloAdmin: true },
                loadComponent: () =>
                    import('./components/admin/add-empleado/add-empleado').then(
                        (m) => m.AddEmpleado,
                    ),
            },
        ],
    },
    /*--- Cliente ---*/
    {
        path: 'lista-espera',
        canActivate: [authGuard],
        loadComponent: () => import('./components/cliente/lista-espera/lista-espera').then(m => m.ListaEspera),
    },
    {
        path: 'perfil',
        canActivate: [authGuard],
        loadComponent: () =>
            import('./components/cliente/mi-perfil/mi-perfil').then((m) => m.MiPerfil),
    },
    {
        path: 'mis-entradas',
        canActivate: [authGuard],
        loadComponent: () =>
            import('./components/cliente/mis-entradas/mis-entradas').then((m) => m.MisEntradas),
    },
    {
        path: 'historial-compras',
        canActivate: [authGuard],
        loadComponent: () =>
            import('./components/cliente/historial-compras/historial-compras').then(
                (m) => m.HistorialCompras,
            ),
    },
    {
        path: 'mis-resenas',
        canActivate: [authGuard],
        loadComponent: () =>
            import('./components/cliente/mis-resenas/mis-resenas').then((m) => m.MisResenas),
    },
    {
        path: 'mis-peliculas',
        canActivate: [authGuard],
        loadComponent: () =>
            import('./components/cliente/mis-peliculas/mis-peliculas').then((m) => m.MisPeliculas),
    },
    {
        path: 'notificaciones',
        canActivate: [authGuard],
        loadComponent: () =>
            import('./components/cliente/notificaciones/notificaciones').then((m) => m.Notificaciones),
    },
    {
        path: 'historial-canjes',
        redirectTo: 'historial-compras',
        pathMatch: 'full',
    },
    /*--- Empleado ---*/
    {
        path: 'empleado',
        canActivate: [employeeGuard],
        loadComponent: () =>
            import('./components/empleado/escanear-entrada/escanear-entrada').then(
                (m) => m.EscanearEntrada,
            ),
    },
    /*--- Dirección desconocida ---*/
    {
        path: '**',
        loadComponent: () => import('./components/home-page/home-page').then((m) => m.HomePage),
    },
];
