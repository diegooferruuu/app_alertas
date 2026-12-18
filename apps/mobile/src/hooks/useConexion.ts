import { useEffect, useState } from 'react';
import { EstadoDeConexion, estadoDeConexion } from '../utils/fallos-de-conexion';

type ModuloDeRed = typeof import('expo-network');

/**
 * Carga `expo-network` al usarlo, no al importar este archivo.
 *
 * Es un módulo nativo: en un build instalado antes de agregarlo, importarlo
 * arriba haría que la pantalla entera no abra. Así, sin él, simplemente no se
 * sabe el estado de la red y los avisos llegan igual cuando el envío falla.
 * Es el mismo criterio que la firma del teléfono.
 */
function moduloDeRed(): ModuloDeRed | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const red: ModuloDeRed = require('expo-network');
    if (
      typeof red?.getNetworkStateAsync === 'function' &&
      typeof red?.addNetworkStateListener === 'function'
    ) {
      return red;
    }
  } catch {
    // Sin el módulo: estado desconocido.
  }
  return null;
}

/** El estado de la red en este momento, para decidir antes de enviar. */
export async function conexionActual(): Promise<EstadoDeConexion> {
  const red = moduloDeRed();
  if (!red) return 'desconocida';
  try {
    return estadoDeConexion(await red.getNetworkStateAsync());
  } catch {
    return 'desconocida';
  }
}

/** El estado de la red, al día: cambia en cuanto se va o vuelve la conexión. */
export const useConexion = (): EstadoDeConexion => {
  const [estado, setEstado] = useState<EstadoDeConexion>('desconocida');

  useEffect(() => {
    const red = moduloDeRed();
    if (!red) return;
    let vigente = true;
    conexionActual().then((actual) => vigente && setEstado(actual));
    let suscripcion: { remove: () => void } | null = null;
    try {
      suscripcion = red.addNetworkStateListener((nuevo) => {
        if (vigente) setEstado(estadoDeConexion(nuevo));
      });
    } catch {
      // Sin aviso de cambios: queda el estado inicial.
    }
    return () => {
      vigente = false;
      suscripcion?.remove();
    };
  }, []);

  return estado;
};
