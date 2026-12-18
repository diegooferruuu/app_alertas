import axios from 'axios';
import { textoDelMensaje } from './mensaje-del-servidor';

/**
 * Por qué falló un envío al servidor, dicho como lo vive la persona.
 *
 * axios no distingue en palabras: sin red dice «Network Error», con una red
 * lenta «timeout of 60000ms exceeded», y un fallo del servidor llega como
 * «Internal server error». Mostrado tal cual, en inglés, nadie sabe si fue su
 * teléfono, sus fotos o el sistema, ni si vale la pena volver a intentar.
 *
 * - `sin_conexion`: la petición no llegó a salir o no hubo respuesta.
 * - `conexion_lenta`: salió, pero no respondió a tiempo.
 * - `servidor`: respondió con un error suyo (5xx): no depende de la persona.
 * - `sesion`: la sesión venció y no se pudo renovar.
 * - `rechazo`: el servidor respondió que no, con su motivo en español
 *   (el carnet no se lee, la selfie no es consistente, …).
 * - `cancelado`: la persona dejó de esperar. No se avisa nada.
 * - `local`: un error de la propia app, antes de enviar nada.
 */
export type TipoDeFallo =
  | 'sin_conexion'
  | 'conexion_lenta'
  | 'servidor'
  | 'sesion'
  | 'rechazo'
  | 'cancelado'
  | 'local';

export function tipoDeFallo(error: unknown): TipoDeFallo {
  if (axios.isCancel(error)) return 'cancelado';
  if (!axios.isAxiosError(error)) return 'local';

  const estado = error.response?.status;
  if (estado === undefined) {
    // Sin respuesta: o se agotó la espera, o la petición no pudo salir.
    return error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT'
      ? 'conexion_lenta'
      : 'sin_conexion';
  }
  if (estado === 401) return 'sesion';
  if (estado === 408) return 'conexion_lenta';
  // 502, 503 y 504 los da el proxy cuando el servidor no contesta.
  if (estado >= 500) return 'servidor';
  return 'rechazo';
}

/** Qué se estaba enviando: cambia lo que se dice y lo que se puede ofrecer. */
export type Paso = 'iniciar_sesion' | 'crear_cuenta' | 'leer_carnet' | 'registrar_documento';

interface ComoSeDice {
  /** Lo que no se pudo hacer: «No pudimos …». */
  queHaciamos: string;
  tituloDelRechazo: string;
  motivoPorDefecto: string;
  /** Se envían fotos: al reintentar no hay que tomarlas de nuevo. */
  conFotos: boolean;
}

const PASOS: Record<Paso, ComoSeDice> = {
  iniciar_sesion: {
    queHaciamos: 'iniciar tu sesión',
    tituloDelRechazo: 'No se pudo iniciar sesión',
    motivoPorDefecto: 'Revisa tus datos e inténtalo de nuevo.',
    conFotos: false,
  },
  crear_cuenta: {
    queHaciamos: 'crear tu cuenta',
    tituloDelRechazo: 'No se pudo crear la cuenta',
    motivoPorDefecto: 'Revisa tus datos e inténtalo de nuevo.',
    conFotos: false,
  },
  leer_carnet: {
    queHaciamos: 'leer tu carnet',
    tituloDelRechazo: 'No se pudieron leer los datos',
    motivoPorDefecto:
      'No pudimos leer tus datos del carnet. Asegúrate de que las fotos sean claras y legibles.',
    conFotos: true,
  },
  registrar_documento: {
    queHaciamos: 'comparar tu selfie con tu carnet',
    tituloDelRechazo: 'No se pudo registrar el documento',
    motivoPorDefecto: 'No se pudo registrar el documento.',
    conFotos: true,
  },
};

/**
 * Los mensajes que Nest pone cuando nadie escribió uno, en inglés. Si llegan,
 * se usa el del paso: la persona no tiene por qué leer «Unauthorized».
 */
const MENSAJES_POR_DEFECTO_DEL_SERVIDOR = new Set([
  'Bad Request',
  'Unauthorized',
  'Forbidden',
  'Not Found',
  'Conflict',
  'Too Many Requests',
  'Internal server error',
]);

/** Lo que se le muestra a la persona, y si tiene sentido ofrecer reintentar. */
export interface AvisoDeFallo {
  tipo: TipoDeFallo;
  titulo: string;
  mensaje: string;
  /** Reintentar tal cual puede funcionar: el problema no son los datos ni las fotos. */
  reintentable: boolean;
}

const conCierre = (texto: string, paso: Paso) =>
  PASOS[paso].conFotos ? `${texto} No necesitas volver a tomar las fotos.` : texto;

/** El aviso de que el teléfono no tiene conexión, antes de enviar nada. */
export const avisoSinConexion = (paso: Paso): AvisoDeFallo => ({
  tipo: 'sin_conexion',
  titulo: 'Sin conexión a internet',
  mensaje: conCierre('Revisa tu conexión a internet e inténtalo de nuevo.', paso),
  reintentable: true,
});

/**
 * Cuando la petición no salió pero el teléfono dice tener red.
 *
 * No se puede afirmar «sin conexión»: pudo ser una señal que va y viene, o el
 * servidor que no contesta. Se dice lo que se sabe y qué probar.
 */
const avisoNoPudimosConectar = (paso: Paso): AvisoDeFallo => ({
  tipo: 'sin_conexion',
  titulo: 'No pudimos conectarnos',
  mensaje: conCierre(
    'Revisa tu conexión a internet e inténtalo de nuevo. Si sigue igual, inténtalo más tarde.',
    paso,
  ),
  reintentable: true,
});

/**
 * El aviso para un envío que falló. `null` si la persona canceló: ella ya sabe
 * por qué se detuvo.
 *
 * `conexion` es lo que el teléfono dice de su red al fallar: solo con ella se
 * afirma que no hay conexión.
 */
export function avisoDeFallo(
  error: unknown,
  paso: Paso,
  conexion: EstadoDeConexion = 'desconocida',
): AvisoDeFallo | null {
  const deTodos = tipoDeFallo(error);
  // Al iniciar sesión, un 401 no es una sesión vencida: es el correo o la
  // contraseña, y lo dice el servidor.
  const tipo = deTodos === 'sesion' && paso === 'iniciar_sesion' ? 'rechazo' : deTodos;
  const { queHaciamos, tituloDelRechazo, motivoPorDefecto, conFotos } = PASOS[paso];
  switch (tipo) {
    case 'cancelado':
      return null;
    case 'sin_conexion':
      return conexion === 'sin_conexion' || conexion === 'sin_internet'
        ? avisoSinConexion(paso)
        : avisoNoPudimosConectar(paso);
    case 'conexion_lenta':
      return {
        tipo,
        titulo: 'Conexión inestable',
        mensaje: conCierre(
          `Tu conexión está lenta o se cortó${conFotos ? ' mientras enviábamos las fotos' : ''}. Inténtalo de nuevo con wifi o con mejor señal; si sigue fallando, inténtalo más tarde.`,
          paso,
        ),
        reintentable: true,
      };
    case 'servidor':
      return {
        tipo,
        titulo: 'Hubo un problema',
        mensaje: `No pudimos ${queHaciamos} en este momento. No es un problema de tus ${conFotos ? 'fotos' : 'datos'}: inténtalo de nuevo en unos minutos.`,
        reintentable: true,
      };
    case 'sesion':
      return {
        tipo,
        titulo: 'Tu sesión se cerró',
        mensaje: 'Vuelve a iniciar sesión para continuar con el registro de tu documento.',
        reintentable: false,
      };
    case 'rechazo': {
      const motivo = axios.isAxiosError(error)
        ? textoDelMensaje((error.response?.data as { message?: unknown } | undefined)?.message)
        : undefined;
      return {
        tipo,
        titulo: tituloDelRechazo,
        mensaje:
          motivo && !MENSAJES_POR_DEFECTO_DEL_SERVIDOR.has(motivo) ? motivo : motivoPorDefecto,
        reintentable: false,
      };
    }
    case 'local':
      return {
        tipo,
        titulo: 'Hubo un problema',
        mensaje: error instanceof Error && error.message ? error.message : motivoPorDefecto,
        reintentable: false,
      };
  }
}

/** Lo que se sabe de la red del teléfono. */
export type EstadoDeConexion = 'con_conexion' | 'sin_conexion' | 'sin_internet' | 'desconocida';

/**
 * Traduce el estado que da el sistema operativo.
 *
 * `sin_internet` es una red conectada que el sistema no logró validar, como un
 * wifi con portal de acceso. No se usa para impedir el envío: en algunas redes
 * esa validación falla aunque internet funcione, y bloquear ahí dejaría a la
 * persona sin poder registrarse. Solo `sin_conexion` —ninguna red— es seguro.
 */
export function estadoDeConexion(
  estado: { isConnected?: boolean; isInternetReachable?: boolean } | null | undefined,
): EstadoDeConexion {
  if (!estado) return 'desconocida';
  if (estado.isConnected === false) return 'sin_conexion';
  if (estado.isInternetReachable === false) return 'sin_internet';
  if (estado.isConnected === true) return 'con_conexion';
  return 'desconocida';
}
