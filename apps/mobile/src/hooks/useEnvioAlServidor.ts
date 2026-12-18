import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Cuánto se espera antes de decir que está tardando más de lo normal.
 *
 * Leer el carnet y comparar la selfie toma unos segundos con buena señal: el
 * servidor lee el texto y compara los rostros, y las fotos pesan un par de
 * megabytes. Pasado esto, lo más probable es la conexión, y la persona merece
 * saberlo y poder dejar de esperar.
 */
export const AVISO_DE_DEMORA_MS = 12_000;

/**
 * Un envío al servidor que se puede cancelar, y que avisa cuando tarda.
 *
 * `enviar` le pasa a la tarea la señal con que se cancela; `cancelar` la
 * dispara. Al salir de la pantalla también se cancela: nadie espera una
 * respuesta que ya no va a ver.
 */
export const useEnvioAlServidor = () => {
  const [enviando, setEnviando] = useState(false);
  const [demorado, setDemorado] = useState(false);
  const controlador = useRef<AbortController | null>(null);
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      controlador.current?.abort();
      if (temporizador.current) clearTimeout(temporizador.current);
    },
    [],
  );

  const enviar = useCallback(async <T>(tarea: (senal: AbortSignal) => Promise<T>): Promise<T> => {
    const propio = new AbortController();
    controlador.current = propio;
    setEnviando(true);
    setDemorado(false);
    temporizador.current = setTimeout(() => setDemorado(true), AVISO_DE_DEMORA_MS);
    try {
      return await tarea(propio.signal);
    } finally {
      if (temporizador.current) clearTimeout(temporizador.current);
      if (controlador.current === propio) controlador.current = null;
      setEnviando(false);
      setDemorado(false);
    }
  }, []);

  const cancelar = useCallback(() => controlador.current?.abort(), []);

  return { enviando, demorado, enviar, cancelar };
};
