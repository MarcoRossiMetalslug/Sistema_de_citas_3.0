import { createContext, useContext, useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { ClinicaSistema } from '../store/ClinicaSistema.js';

const ClinicaContext = createContext(null);

export function ClinicaProvider({ children }) {
  const sistemaRef = useRef(null);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState(null);

  // "version" fuerza un re-render cada vez que mutamos el estado
  // interno del sistema (que vive en clases mutables, no en useState).
  const [version, setVersion] = useState(0);
  const [actor, setActor] = useState(null);

  useEffect(() => {
    let cancelado = false;
    ClinicaSistema.crear()
      .then((sistema) => {
        if (cancelado) return;
        sistemaRef.current = sistema;
        setCargando(false);
      })
      .catch((e) => {
        if (cancelado) return;
        console.error('No se pudo inicializar ClinicaSistema:', e);
        setErrorCarga(e);
        setCargando(false);
      });
    return () => {
      cancelado = true;
    };
  }, []);

  const sincronizar = useCallback(() => setVersion((v) => v + 1), []);

  const iniciarSesion = useCallback(
    (usuario, clave) => {
      const sistema = sistemaRef.current;
      const resultado = sistema.iniciarSesion(usuario, clave);
      if (resultado.ok) setActor(resultado.actor);
      sincronizar();
      return resultado;
    },
    [sincronizar]
  );

  const registrarPaciente = useCallback(
    (datos) => {
      const sistema = sistemaRef.current;
      const resultado = sistema.registrarPaciente(datos);
      if (resultado.ok) setActor(resultado.actor);
      sincronizar();
      return resultado;
    },
    [sincronizar]
  );

  const cerrarSesion = useCallback(() => {
    const sistema = sistemaRef.current;
    sistema.cerrarSesion(actor);
    setActor(null);
    sincronizar();
  }, [actor, sincronizar]);

  const value = useMemo(
    () => ({
      sistema: sistemaRef.current,
      cargando,
      errorCarga,
      version,
      actor,
      iniciarSesion,
      registrarPaciente,
      cerrarSesion,
      sincronizar,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [cargando, errorCarga, version, actor, iniciarSesion, registrarPaciente, cerrarSesion, sincronizar]
  );

  if (cargando) {
    return (
      <div className="pantalla-centrada">
        <p className="texto-suave">Conectando con la base de datos…</p>
      </div>
    );
  }

  if (errorCarga) {
    return (
      <div className="pantalla-centrada">
        <p className="mensaje-error">
          No se pudo conectar con el servidor ({errorCarga.message}). Verifica tu conexión e
          intenta recargar la página.
        </p>
      </div>
    );
  }

  return <ClinicaContext.Provider value={value}>{children}</ClinicaContext.Provider>;
}

export function useClinica() {
  const ctx = useContext(ClinicaContext);
  if (!ctx) throw new Error('useClinica debe usarse dentro de <ClinicaProvider>');
  return ctx;
}
