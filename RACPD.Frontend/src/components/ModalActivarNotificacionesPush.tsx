import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation } from '@tanstack/react-router';
import { BellRing, Loader2, ShieldCheck, X } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../lib/supabase';
import { extraerRolDelToken, type Rol } from '../autenticacion/roles';
import { useNotificacionesPush } from '../features/notificaciones/hooks/useNotificacionesPush';

const RUTAS_EXCLUIDAS = ['/sos', '/configuracion', '/completar-perfil'];

/**
 * Modal de solicitud prioritaria de notificaciones Push.
 *
 * Se muestra al ingresar a la aplicación si el usuario (`CuidadorPrincipal`
 * o `Apoyo`) aún no tiene activadas las alertas en este dispositivo, para que
 * con un solo toque conceda el permiso nativo del navegador.
 */
export function ModalActivarNotificacionesPush() {
  const location = useLocation();
  const [rol, setRol] = useState<Rol | null>(null);
  const [descartadosPorUsuario, setDescartadosPorUsuario] = useState<Record<string, boolean>>({});

  const {
    activa,
    operacion,
    error,
    cambiar,
    usuarioId,
    compatible,
    disponible,
    bloqueado,
    listo,
  } = useNotificacionesPush();

  useEffect(() => {
    let activo = true;
    const cargarRol = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (activo) setRol(extraerRolDelToken(session?.access_token));
    };

    void cargarRol();
    const { data } = supabase.auth.onAuthStateChange((_evento, sesion) => {
      if (activo) setRol(extraerRolDelToken(sesion?.access_token));
    });

    return () => {
      activo = false;
      data.subscription.unsubscribe();
    };
  }, []);

  const claveDescartado = usuarioId ? `racpd:push:prompt-descartado:${usuarioId}` : null;
  const descartadoEnStorage = (() => {
    if (!claveDescartado) return false;
    try {
      return window.sessionStorage.getItem(claveDescartado) === '1';
    } catch {
      return false;
    }
  })();

  const descartado = Boolean(usuarioId && (descartadosPorUsuario[usuarioId] || descartadoEnStorage));
  const esCuidadorOApoyo = rol === 'CuidadorPrincipal' || rol === 'Apoyo';
  const rutaExcluida = RUTAS_EXCLUIDAS.some((ruta) => location.pathname.startsWith(ruta));

  const visible =
    esCuidadorOApoyo &&
    listo &&
    compatible &&
    disponible &&
    !activa &&
    !bloqueado &&
    !descartado &&
    !rutaExcluida;

  if (!visible) return null;

  const activando = operacion === 'activando';

  const cerrarSinActivar = () => {
    if (activando || !usuarioId) return;
    setDescartadosPorUsuario((prev) => ({ ...prev, [usuarioId]: true }));
    if (claveDescartado) {
      try {
        window.sessionStorage.setItem(claveDescartado, '1');
      } catch {
        // Ignorar si sessionStorage está bloqueado
      }
    }
  };

  const activarAhora = async () => {
    const ok = await cambiar();
    if (ok) {
      toast.success('Notificaciones activadas en este dispositivo.');
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-modal-push-inicial"
    >
      <div className="w-full max-w-sm overflow-hidden rounded-3xl border border-sky-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between bg-blue-600 px-5 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <BellRing className="h-6 w-6 shrink-0" aria-hidden="true" />
            <h2 id="titulo-modal-push-inicial" className="text-lg font-extrabold tracking-tight">
              Activa las alertas de emergencia
            </h2>
          </div>
          <button
            type="button"
            onClick={cerrarSinActivar}
            disabled={activando}
            aria-label="Posponer activación de notificaciones"
            className="rounded-full p-1.5 text-white/90 transition hover:bg-white/20 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-sky-200 bg-sky-50 text-blue-600">
            <ShieldCheck className="h-7 w-7" aria-hidden="true" />
          </div>

          <p className="text-sm font-semibold text-gray-900">
            Recibe avisos inmediatos en este dispositivo
          </p>
          <p className="mt-1.5 text-xs text-gray-600 leading-relaxed">
            Al activar las notificaciones push recibirás las <strong>alertas SOS</strong> y avisos
            críticos de tu red de cuidados incluso cuando la aplicación esté cerrada.
          </p>

          {error && (
            <p
              role="alert"
              className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
            >
              {error}
            </p>
          )}

          <div className="mt-5 space-y-2.5">
            <button
              type="button"
              onClick={() => void activarAhora()}
              disabled={activando}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-blue-600 px-4 py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-blue-700 active:scale-[0.98] cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
            >
              {activando ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Activando…
                </>
              ) : (
                <>
                  <BellRing className="h-4 w-4" aria-hidden="true" />
                  Activar notificaciones
                </>
              )}
            </button>

            <button
              type="button"
              onClick={cerrarSinActivar}
              disabled={activando}
              className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
            >
              Ahora no
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
