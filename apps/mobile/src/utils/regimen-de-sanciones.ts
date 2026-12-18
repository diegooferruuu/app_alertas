import { conMayuscula } from './texto-legal';

/**
 * Los textos que explican el régimen de sanciones, con sus números.
 *
 * Los números —días de restricción, personas para la suspensión— son
 * configuración del servidor, y la app los pide (`GET /sanciones/regimen`, y
 * dentro de la situación propia). Ninguna pantalla los escribe a mano: si el
 * servidor los cambia, la app dice lo mismo que aplica.
 *
 * Sin el régimen —todavía no llegó, o un servidor anterior no lo manda— los
 * textos lo dicen sin números en lugar de inventarlos.
 */
export interface RegimenDeSanciones {
  /** Días que una falta deja a la cuenta sin registrar, firmar ni prolongar. */
  dias_restriccion: number;
  /** Personas distintas que, al declarar falsas sus denuncias, suspenden la cuenta. */
  personas_para_suspension: number;
}

const EN_LETRAS = ['', 'una', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez'];

/** «dos personas distintas»: con letras hasta diez, como se escribe en un texto. */
export const personasDistintas = (n: number): string =>
  n === 1 ? 'una persona' : `${n <= 10 ? EN_LETRAS[n] : n} personas distintas`;

/** «7 días», o «unos días» si todavía no se sabe cuántos. */
export const diasDeRestriccion = (regimen: RegimenDeSanciones | null | undefined): string => {
  if (!regimen) return 'unos días';
  return regimen.dias_restriccion === 1 ? '1 día' : `${regimen.dias_restriccion} días`;
};

/** «dos personas distintas», o «varias personas distintas» si todavía no se sabe. */
export const personasParaSuspension = (regimen: RegimenDeSanciones | null | undefined): string =>
  regimen ? personasDistintas(regimen.personas_para_suspension) : 'varias personas distintas';

/**
 * La advertencia que se lee justo antes de firmar, en párrafos.
 *
 * Nombra solo las sanciones de la aplicación: el prototipo no está integrado
 * con ninguna autoridad, así que no promete consecuencias fuera de ella.
 */
export const advertenciaAntesDeFirmar = (
  regimen: RegimenDeSanciones | null | undefined,
): string[] => [
  'Esta declaración queda firmada desde tu teléfono y vinculada a tu documento registrado. No puede modificarse después de firmarla.',
  'La persona reportada puede solicitar una constancia que muestra quién presentó la denuncia, cuándo y con qué contenido.',
  `Si la persona reportada marca la denuncia como falsa, recibes una falta y no podrás volver a denunciarla. Durante ${diasDeRestriccion(regimen)} no podrás registrar denuncias, firmar declaraciones ni prolongar alertas, y tus alertas en difusión dejarán de difundirse. Si ${personasParaSuspension(regimen)} marcan como falsas denuncias tuyas, tu cuenta se suspende de forma definitiva y tu documento queda bloqueado para un nuevo registro.`,
];

/** Cómo se llega a cada estado, para «Mi situación». */
export const pasosDelRegimen = (regimen: RegimenDeSanciones | null | undefined) => ({
  NORMAL: 'Tus denuncias se difunden al firmarlas.',
  CON_FALTA: `Una persona declaró falsa una denuncia tuya. Durante ${diasDeRestriccion(regimen)} no puedes registrar, firmar ni prolongar denuncias, y tus otras alertas dejan de difundirse. Después vuelves a poder hacerlo.`,
  SUSPENDIDA: `${conMayuscula(personasParaSuspension(regimen))} lo declararon. No puedes denunciar, firmar ni recibir alertas, y tu documento queda bloqueado.`,
});

/** La nota bajo la lista de faltas: lo que termina y lo que no. */
export const notaSobreLasFaltas = (regimen: RegimenDeSanciones | null | undefined): string =>
  `Las faltas no vencen: los ${diasDeRestriccion(regimen)} sin denunciar sí terminan, pero la falta sigue contando para la suspensión.`;

/** El detalle de una cuenta suspendida. */
export const detalleDeSuspension = (regimen: RegimenDeSanciones | null | undefined): string =>
  `${conMayuscula(personasParaSuspension(regimen))} declararon falsas tus denuncias. No puedes denunciar, firmar ni recibir alertas. Sí puedes cerrar las alertas que te identifiquen.`;

/** El detalle de una falta cuyos días ya pasaron. */
export const detalleDeFaltaCumplida = (regimen: RegimenDeSanciones | null | undefined): string =>
  `Una persona declaró falsa una denuncia tuya. Ya puedes volver a denunciar, pero la falta sigue contando: si ${personasParaSuspension(regimen)} declaran falsas tus denuncias, tu cuenta queda suspendida.`;

/** Lo que se le recuerda a quien va a declarar falsa una denuncia. */
export const avisoAntesDeDeclararFalsa = (regimen: RegimenDeSanciones | null | undefined): string =>
  `Si ${personasParaSuspension(regimen)} declaran falsas las denuncias de alguien, su cuenta se suspende.`;
