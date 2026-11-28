import { createClient } from '@supabase/supabase-js';
import webpush from 'web-push';

interface Aviso {
    turno: string;
    endpoint: string;
    suscripcion: Parameters<typeof webpush.sendNotification>[0];
    pelicula: string;
    vence_en: string;
    hay_vip: boolean;
}

const horaArgentina = new Intl.DateTimeFormat('es-AR', {
    timeZone: 'America/Argentina/Buenos_Aires',
    hour: '2-digit',
    minute: '2-digit',
});

Deno.serve(async (request) => {
    if (request.method !== 'POST') {
        return new Response(null, { status: 405 });
    }

    const secreto = Deno.env.get('CRON_SECRET');
    if (!secreto || request.headers.get('x-cron-secret') !== secreto) {
        return new Response(null, { status: 401 });
    }

    const url = Deno.env.get('SUPABASE_URL');
    const clave = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ??
        Deno.env.get('SUPABASE_SECRET_KEY') ??
        JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}').default;
    const publica = Deno.env.get('VAPID_PUBLIC_KEY');
    const privada = Deno.env.get('VAPID_PRIVATE_KEY');
    if (!url || !clave || !publica || !privada) {
        return Response.json({ error: 'Falta la configuración de push.' }, { status: 500 });
    }

    const db = createClient(url, clave);
    webpush.setVapidDetails(Deno.env.get('VAPID_SUBJECT') ?? 'mailto:soporte@cinemarkade.com', publica, privada);
    const { data, error } = await db.rpc('reclamar_avisos_espera');
    if (error) {
        return Response.json({ error: 'No se pudieron recuperar los avisos.' }, { status: 500 });
    }

    for (const aviso of (data ?? []) as Aviso[]) {
        const vence = new Date(aviso.vence_en);
        const ttl = Math.floor((vence.getTime() - Date.now()) / 1000);
        if (ttl <= 0) {
            continue;
        }

        const notificacion = {
            notification: {
                title: 'Es tu turno en Cinemarkade',
                body: aviso.pelicula + ' · Elegí tus butacas hasta las ' + horaArgentina.format(vence) +
                    (aviso.hay_vip ? '. Las VIP tienen un recargo de $5.000.' : '.'),
                icon: '/favicon.ico',
                tag: 'espera-' + aviso.turno,
                data: {
                    onActionClick: {
                        default: { operation: 'openWindow', url: '/lista-espera?turno=' + aviso.turno },
                    },
                },
            },
        };

        try {
            await webpush.sendNotification(aviso.suscripcion, JSON.stringify(notificacion), { TTL: ttl, timeout: 5000 });
        } catch (error) {
            const codigo = (error as { statusCode?: number }).statusCode;
            if (codigo !== 404 && codigo !== 410) {
                continue;
            }
        }

        const resultado = await db.rpc('completar_aviso_espera', {
            p_turno: aviso.turno,
            p_endpoint: aviso.endpoint,
        });
        if (resultado.error) {
            console.error('No se pudo registrar la entrega del aviso', aviso.turno);
        }
    }

    return Response.json({ procesados: data?.length ?? 0 });
});
