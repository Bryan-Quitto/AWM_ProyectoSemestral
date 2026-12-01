import { useSeguridadDispositivoPush } from '../../features/notificaciones/hooks/useSeguridadDispositivoPush'
import { LayoutPrincipalDesktop } from './LayoutPrincipalDesktop'
import { LayoutPrincipalMobile } from './LayoutPrincipalMobile'
import { VerificadorPerfil } from './VerificadorPerfil'
import { useVerificarCuentaActiva } from '../../autenticacion/useVerificarCuentaActiva'
import { IndicadorConexion } from '../../components/common/IndicadorConexion'
import { ModalActivarNotificacionesPush } from '../../components/ModalActivarNotificacionesPush'
import { useMediaQuery } from '../../hooks/useMediaQuery'

export const LayoutPrincipal = () => {
  const isMobile = useMediaQuery('(max-width: 767.98px)')

  // Verifica en eventos del navegador (F5, focus, visibilitychange y
  // timer en background) que la cuenta del usuario siga activa. Si el
  // admin la desactivó, este hook fuerza signOut + redirect con mensaje.
  useVerificarCuentaActiva()
  useSeguridadDispositivoPush()

  return (
    <>
      {/*
        VerificadorPerfil bloquea el render cuando SWR está cargando:
        - Si NO ha respondido, devuelve un CargadorPantallaCompleta
          que ocupa el 100% del viewport, por lo que las vistas
          hijas (Mobile / Desktop) NO se renderizan todavía.
        - Si la respuesta llegó y todo está OK, devuelve null y entonces
          sí se renderiza el Layout correspondiente.
        De esta forma eliminamos la condición de carrera en la que la
        UI protegida aparecía antes de confirmar /completar-perfil.
      */}
      <VerificadorPerfil />
      <IndicadorConexion />
      <ModalActivarNotificacionesPush />
      {isMobile ? <LayoutPrincipalMobile /> : <LayoutPrincipalDesktop />}
    </>
  )
}
