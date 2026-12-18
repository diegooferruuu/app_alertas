import { registerAs } from '@nestjs/config';

/**
 * Parámetros del ciclo de vida de una denuncia (§10 de la especificación).
 *
 * Ninguno de estos valores debe escribirse en el código de los servicios: el
 * radio y el plazo cambian durante la vida de un caso y se ajustan por política,
 * no por despliegue. Se leen por inyección para poder sustituirlos en pruebas.
 *
 * Todos son sobrescribibles por variable de entorno con el mismo nombre en
 * mayúsculas; los valores por defecto son los documentados aquí.
 */
export interface DenunciasConfig {
  /**
   * Radio de difusión de una denuncia firmada. Corto a propósito: ninguna
   * autoridad respalda la alerta, solo la palabra atribuida de quien la firmó.
   */
  radioProvisionalM: number;
  /** Radio para el vínculo TERCERO_NO_FAMILIAR: entra, pero con menos alcance. */
  radioTerceroNoFamiliarM: number;

  /** Horas que vive la alerta antes de caducar, y las que suma cada prolongación. */
  caducidadProvisionalH: number;
  /** Lo mismo, más corto, para el vínculo TERCERO_NO_FAMILIAR. */
  caducidadTerceroNoFamiliarH: number;

  /**
   * Veces que quien presentó una denuncia puede prolongar su alerta.
   *
   * Prolongar la mantiene a la vista —mapa, lista, avistamientos— sin volver a
   * notificar a nadie: lo que vale de la notificación son las primeras horas.
   * El tope acota la alerta a unos pocos días; después, el caso es de los
   * canales oficiales.
   */
  maxProlongaciones: number;

  /**
   * Personas distintas que deben declarar falsas denuncias de una cuenta para
   * suspenderla. Se cuentan personas y no cierres: el patrón tiene que venir de
   * más de una fuente.
   */
  cierresConSancionParaSuspension: number;

  /**
   * Días que una falta deja a la cuenta sin registrar, firmar ni prolongar
   * denuncias, contados desde la última falta.
   *
   * Corto a propósito: la falta depende solo de la palabra de la persona
   * reportada, que nadie verifica, así que el castigo de una acusación injusta
   * tiene que salir barato. Lo que disuade es que la falta queda para siempre y
   * que la segunda, de otra persona, suspende la cuenta.
   */
  diasSuspensionTemporal: number;

  /**
   * Alertas que una cuenta puede tener difundiéndose a la vez.
   *
   * Es un límite de uso, no una sanción: frena a quien quisiera lanzar muchas
   * alertas sobre personas distintas.
   */
  limiteAlertasProvisionales: number;

  /**
   * Cada cuántos minutos el planificador marca las alertas vencidas.
   *
   * No determina cuándo deja de difundirse una denuncia —de eso se encarga el
   * filtro por `expira_en` en cada consulta—, solo cada cuánto se refleja el
   * vencimiento en la columna `estado`.
   */
  intervaloCaducidadMin: number;

  /**
   * Antigüedad máxima de la ubicación de una persona para alertarla, en horas.
   *
   * La consulta opera sobre la última posición registrada, no sobre dónde está
   * ahora: es una limitación conocida del enfoque. Este umbral la acota — a
   * quien no reporta posición desde hace días no tiene sentido alertarlo por una
   * zona en la que probablemente ya no está, y contarlo como destinatario
   * falsearía la métrica de precisión de la segmentación.
   */
  antiguedadMaximaUbicacionH: number;

  /** Cada cuántos minutos el worker busca emisiones pendientes. */
  intervaloEmisionMin: number;

  /** Reintentos de una emisión fallida antes de darla por perdida. */
  maxIntentosEmision: number;

  /**
   * Minutos sin renovar el arrendamiento tras los cuales una emisión
   * «procesando» se da por huérfana y se retoma.
   *
   * El arrendamiento se renueva después de cada lote, y un lote tarda como mucho
   * lo que el límite de espera de la pasarela (30 s). Cinco minutos sin
   * renovarlo solo ocurren si el trabajador murió. Bajarlo por debajo de lo que
   * tarda un lote haría que dos trabajadores enviaran la misma emisión a la vez.
   */
  arrendamientoEmisionMin: number;

  /**
   * Cada cuántos minutos se piden los recibos de entrega.
   *
   * Va en su propio ciclo y no en el de emisión: una consulta lenta a la
   * pasarela no debe demorar la salida de una alerta.
   */
  intervaloRecibosMin: number;

  /**
   * Minutos que se espera después de enviar antes de pedir el recibo. Expo
   * recomienda 15: suele estar listo antes, pero así hay margen. Bajarlo sirve
   * para una demostración; en producción, preguntar antes solo gasta consultas.
   */
  esperaReciboMin: number;
}

/** Lee un entero de entorno; si falta o no es válido, usa el valor por defecto. */
const entero = (valor: string | undefined, porDefecto: number): number => {
  const n = Number(valor);
  return Number.isFinite(n) && n > 0 ? Math.trunc(n) : porDefecto;
};

export const DENUNCIAS_CONFIG = 'denuncias';

/**
 * Valores por defecto que el texto de la declaración escribe con todas sus
 * letras: «hasta tres veces», «durante siete días», «dos personas distintas».
 *
 * Están aparte porque cambiarlos cambia lo que la persona aceptó al firmar.
 * `declaraciones/texto-legal.spec.ts` falla si dejan de coincidir con la
 * versión vigente: corresponde publicar otra.
 */
export const MAX_PROLONGACIONES_POR_DEFECTO = 3;
export const PERSONAS_PARA_SUSPENSION_POR_DEFECTO = 2;
export const DIAS_SUSPENSION_TEMPORAL_POR_DEFECTO = 7;

export const denunciasConfig = registerAs(
  DENUNCIAS_CONFIG,
  (): DenunciasConfig => ({
    radioProvisionalM: entero(process.env.RADIO_PROVISIONAL_M, 2_000),
    radioTerceroNoFamiliarM: entero(process.env.RADIO_TERCERO_NO_FAMILIAR_M, 1_000),

    caducidadProvisionalH: entero(process.env.CADUCIDAD_PROVISIONAL_H, 24),
    caducidadTerceroNoFamiliarH: entero(
      process.env.CADUCIDAD_TERCERO_NO_FAMILIAR_H,
      12,
    ),
    maxProlongaciones: entero(process.env.MAX_PROLONGACIONES, MAX_PROLONGACIONES_POR_DEFECTO),

    cierresConSancionParaSuspension: entero(
      process.env.CIERRES_CON_SANCION_PARA_SUSPENSION,
      PERSONAS_PARA_SUSPENSION_POR_DEFECTO,
    ),
    diasSuspensionTemporal: entero(
      process.env.DIAS_SUSPENSION_TEMPORAL,
      DIAS_SUSPENSION_TEMPORAL_POR_DEFECTO,
    ),
    limiteAlertasProvisionales: entero(process.env.LIMITE_ALERTAS_PROVISIONALES, 2),

    intervaloCaducidadMin: entero(process.env.INTERVALO_CADUCIDAD_MIN, 5),

    antiguedadMaximaUbicacionH: entero(process.env.ANTIGUEDAD_MAXIMA_UBICACION_H, 72),
    intervaloEmisionMin: entero(process.env.INTERVALO_EMISION_MIN, 1),
    maxIntentosEmision: entero(process.env.MAX_INTENTOS_EMISION, 3),
    arrendamientoEmisionMin: entero(process.env.ARRENDAMIENTO_EMISION_MIN, 5),
    intervaloRecibosMin: entero(process.env.INTERVALO_RECIBOS_MIN, 5),
    esperaReciboMin: entero(process.env.ESPERA_RECIBO_MIN, 15),
  }),
);
