import { describe, expect, it } from '@jest/globals';
import { AxiosError, AxiosHeaders, CanceledError } from 'axios';
import {
  avisoDeFallo,
  avisoSinConexion,
  estadoDeConexion,
  tipoDeFallo,
} from './fallos-de-conexion';

const config = { headers: new AxiosHeaders() };

/** Un error como los que arma axios, con o sin respuesta del servidor. */
const errorDeAxios = (codigo?: string, estado?: number, datos?: unknown) =>
  new AxiosError(
    'mensaje técnico en inglés',
    codigo,
    config,
    {},
    estado === undefined
      ? undefined
      : { status: estado, statusText: '', headers: {}, config, data: datos },
  );

describe('Tipo de fallo al enviar', () => {
  it('sin red: la petición no pudo salir', () => {
    expect(tipoDeFallo(errorDeAxios('ERR_NETWORK'))).toBe('sin_conexion');
  });

  it('red lenta: se agotó la espera', () => {
    expect(tipoDeFallo(errorDeAxios('ECONNABORTED'))).toBe('conexion_lenta');
    expect(tipoDeFallo(errorDeAxios('ETIMEDOUT'))).toBe('conexion_lenta');
    expect(tipoDeFallo(errorDeAxios(undefined, 408))).toBe('conexion_lenta');
  });

  it('error del servidor o del proxy que no lo alcanza', () => {
    for (const estado of [500, 502, 503, 504]) {
      expect(tipoDeFallo(errorDeAxios(undefined, estado))).toBe('servidor');
    }
  });

  it('sesión vencida y otras respuestas', () => {
    expect(tipoDeFallo(errorDeAxios(undefined, 401))).toBe('sesion');
    expect(tipoDeFallo(errorDeAxios(undefined, 400))).toBe('rechazo');
  });

  it('cancelado por la persona, o un error de la app', () => {
    expect(tipoDeFallo(new CanceledError())).toBe('cancelado');
    expect(tipoDeFallo(new Error('Faltan los datos personales.'))).toBe('local');
  });
});

describe('Aviso para la persona', () => {
  it('sin conexión: lo dice en español, ofrece reintentar y no pide otras fotos', () => {
    const aviso = avisoDeFallo(errorDeAxios('ERR_NETWORK'), 'leer_carnet', 'sin_conexion');
    expect(aviso).toEqual(avisoSinConexion('leer_carnet'));
    expect(aviso?.titulo).toBe('Sin conexión a internet');
    expect(aviso?.mensaje).toContain('Revisa tu conexión a internet');
    expect(aviso?.mensaje).toContain('No necesitas volver a tomar las fotos');
    expect(aviso?.reintentable).toBe(true);
  });

  it('una red sin internet validado también cuenta como sin conexión', () => {
    expect(avisoDeFallo(errorDeAxios('ERR_NETWORK'), 'leer_carnet', 'sin_internet')).toEqual(
      avisoSinConexion('leer_carnet'),
    );
  });

  it('si el teléfono tiene red, no afirma que no la tiene', () => {
    for (const conexion of ['con_conexion', 'desconocida'] as const) {
      const aviso = avisoDeFallo(errorDeAxios('ERR_NETWORK'), 'registrar_documento', conexion);
      expect(aviso?.titulo).toBe('No pudimos conectarnos');
      expect(aviso?.mensaje).toContain('Revisa tu conexión a internet');
      expect(aviso?.mensaje).toContain('inténtalo más tarde');
      expect(aviso?.reintentable).toBe(true);
    }
  });

  it('red lenta: conexión inestable, inténtalo más tarde', () => {
    const aviso = avisoDeFallo(errorDeAxios('ECONNABORTED'), 'registrar_documento');
    expect(aviso?.titulo).toBe('Conexión inestable');
    expect(aviso?.mensaje).toContain('inténtalo más tarde');
    expect(aviso?.reintentable).toBe(true);
  });

  it('error del servidor: dice qué no se pudo hacer y que no son las fotos', () => {
    const carnet = avisoDeFallo(errorDeAxios(undefined, 500), 'leer_carnet');
    expect(carnet?.titulo).toBe('Hubo un problema');
    expect(carnet?.mensaje).toContain('No pudimos leer tu carnet');
    expect(carnet?.mensaje).toContain('No es un problema de tus fotos');
    const selfie = avisoDeFallo(errorDeAxios(undefined, 503), 'registrar_documento');
    expect(selfie?.mensaje).toContain('comparar tu selfie con tu carnet');
  });

  it('el motivo del servidor se muestra tal cual, sin ofrecer reintentar', () => {
    const motivo = 'No encontramos un rostro en la foto del carnet.';
    const aviso = avisoDeFallo(errorDeAxios(undefined, 400, { message: motivo }), 'registrar_documento');
    expect(aviso).toMatchObject({
      titulo: 'No se pudo registrar el documento',
      mensaje: motivo,
      reintentable: false,
    });
  });

  it('un rechazo sin motivo usa el de cada paso', () => {
    const aviso = avisoDeFallo(errorDeAxios(undefined, 400, {}), 'leer_carnet');
    expect(aviso?.titulo).toBe('No se pudieron leer los datos');
    expect(aviso?.mensaje).toContain('claras y legibles');
  });

  it('sesión vencida: pide volver a entrar', () => {
    const aviso = avisoDeFallo(errorDeAxios(undefined, 401), 'leer_carnet');
    expect(aviso).toMatchObject({ tipo: 'sesion', titulo: 'Tu sesión se cerró', reintentable: false });
  });

  it('si la persona canceló, no hay aviso', () => {
    expect(avisoDeFallo(new CanceledError(), 'leer_carnet')).toBeNull();
  });

  it('ningún aviso deja pasar el texto técnico de axios', () => {
    const errores = [
      errorDeAxios('ERR_NETWORK'),
      errorDeAxios('ECONNABORTED'),
      errorDeAxios(undefined, 500, { message: 'Internal server error' }),
      errorDeAxios(undefined, 401, { message: 'Unauthorized' }),
    ];
    for (const error of errores) {
      const aviso = avisoDeFallo(error, 'registrar_documento');
      expect(aviso?.mensaje).not.toMatch(/Network Error|timeout|Internal server error|Unauthorized|mensaje técnico/);
    }
  });
});

describe('Avisos al entrar y al crear la cuenta', () => {
  it('sin conexión: el mismo aviso, sin hablar de fotos', () => {
    for (const paso of ['iniciar_sesion', 'crear_cuenta'] as const) {
      const aviso = avisoDeFallo(errorDeAxios('ERR_NETWORK'), paso, 'sin_conexion');
      expect(aviso?.titulo).toBe('Sin conexión a internet');
      expect(aviso?.mensaje).toBe('Revisa tu conexión a internet e inténtalo de nuevo.');
      expect(aviso?.reintentable).toBe(true);
    }
  });

  it('red lenta o servidor caído: dicen qué no se pudo hacer, sin fotos', () => {
    const lenta = avisoDeFallo(errorDeAxios('ECONNABORTED'), 'iniciar_sesion');
    expect(lenta?.titulo).toBe('Conexión inestable');
    expect(lenta?.mensaje).not.toContain('fotos');
    const servidor = avisoDeFallo(errorDeAxios(undefined, 502), 'crear_cuenta');
    expect(servidor?.mensaje).toBe(
      'No pudimos crear tu cuenta en este momento. No es un problema de tus datos: inténtalo de nuevo en unos minutos.',
    );
  });

  it('al entrar, un 401 son las credenciales, no una sesión vencida', () => {
    const aviso = avisoDeFallo(
      errorDeAxios(undefined, 401, { message: 'Credenciales inválidas' }),
      'iniciar_sesion',
    );
    expect(aviso).toMatchObject({
      tipo: 'rechazo',
      titulo: 'No se pudo iniciar sesión',
      mensaje: 'Credenciales inválidas',
      reintentable: false,
    });
  });

  it('el correo repetido se muestra como lo dice el servidor', () => {
    const motivo = 'Ya existe una cuenta con este correo. Si es tuya, inicia sesión.';
    const aviso = avisoDeFallo(errorDeAxios(undefined, 409, { message: motivo }), 'crear_cuenta');
    expect(aviso).toMatchObject({ titulo: 'No se pudo crear la cuenta', mensaje: motivo });
  });

  it('el texto en inglés que Nest pone por defecto no llega a la persona', () => {
    const aviso = avisoDeFallo(errorDeAxios(undefined, 401, { message: 'Unauthorized' }), 'iniciar_sesion');
    expect(aviso?.mensaje).toBe('Revisa tus datos e inténtalo de nuevo.');
  });
});

describe('Estado de la red del teléfono', () => {
  it('sin ninguna red', () => {
    expect(estadoDeConexion({ isConnected: false, isInternetReachable: false })).toBe('sin_conexion');
  });

  it('conectado a una red sin internet validado', () => {
    expect(estadoDeConexion({ isConnected: true, isInternetReachable: false })).toBe('sin_internet');
  });

  it('con conexión', () => {
    expect(estadoDeConexion({ isConnected: true, isInternetReachable: true })).toBe('con_conexion');
    expect(estadoDeConexion({ isConnected: true })).toBe('con_conexion');
  });

  it('sin datos del sistema', () => {
    expect(estadoDeConexion(null)).toBe('desconocida');
    expect(estadoDeConexion({})).toBe('desconocida');
  });
});
