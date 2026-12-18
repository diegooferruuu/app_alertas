import { describe, expect, it } from '@jest/globals';
import {
  advertenciaAntesDeFirmar,
  avisoAntesDeDeclararFalsa,
  detalleDeFaltaCumplida,
  detalleDeSuspension,
  notaSobreLasFaltas,
  pasosDelRegimen,
  personasDistintas,
} from './regimen-de-sanciones';

const REGIMEN = { dias_restriccion: 7, personas_para_suspension: 2 };
const OTRO = { dias_restriccion: 3, personas_para_suspension: 4 };

describe('textos del régimen de sanciones', () => {
  it('escribe las personas con letras, como en un texto', () => {
    expect(personasDistintas(2)).toBe('dos personas distintas');
    expect(personasDistintas(1)).toBe('una persona');
    expect(personasDistintas(12)).toBe('12 personas distintas');
  });

  it('la advertencia antes de firmar dice lo que la declaración atribuye y la constancia muestra', () => {
    const [atribucion, constancia] = advertenciaAntesDeFirmar(REGIMEN);

    expect(atribucion).toBe(
      'Esta declaración queda firmada desde tu teléfono y vinculada a tu documento registrado. No puede modificarse después de firmarla.',
    );
    expect(constancia).toBe(
      'La persona reportada puede solicitar una constancia que muestra quién presentó la denuncia, cuándo y con qué contenido.',
    );
  });

  it('las sanciones salen del régimen que manda el servidor, no de números escritos a mano', () => {
    const sanciones = advertenciaAntesDeFirmar(REGIMEN)[2];
    expect(sanciones).toContain('Durante 7 días no podrás registrar denuncias, firmar declaraciones ni prolongar alertas');
    expect(sanciones).toContain('Si dos personas distintas marcan como falsas denuncias tuyas');

    const conOtro = advertenciaAntesDeFirmar(OTRO)[2];
    expect(conOtro).toContain('Durante 3 días');
    expect(conOtro).toContain('Si cuatro personas distintas');
  });

  it('solo nombra sanciones de la aplicación: nada penal ni de juramento', () => {
    const todo = [
      ...advertenciaAntesDeFirmar(REGIMEN),
      ...Object.values(pasosDelRegimen(REGIMEN)),
      notaSobreLasFaltas(REGIMEN),
      detalleDeSuspension(REGIMEN),
      detalleDeFaltaCumplida(REGIMEN),
      avisoAntesDeDeclararFalsa(REGIMEN),
    ].join(' ');

    expect(todo).not.toMatch(/penal|delito|juramento|prueba|autoridad/i);
  });

  it('sin el régimen no inventa números: lo dice sin ellos', () => {
    const todo = [
      ...advertenciaAntesDeFirmar(null),
      ...Object.values(pasosDelRegimen(undefined)),
      notaSobreLasFaltas(null),
      detalleDeSuspension(null),
      detalleDeFaltaCumplida(null),
      avisoAntesDeDeclararFalsa(null),
    ].join(' ');

    expect(todo).not.toMatch(/\d/);
    expect(todo).toContain('unos días');
    expect(todo).toContain('varias personas distintas');
  });

  it('empieza con mayúscula cuando el número abre la frase', () => {
    expect(pasosDelRegimen(REGIMEN).SUSPENDIDA).toMatch(/^Dos personas distintas lo declararon/);
    expect(detalleDeSuspension(REGIMEN)).toMatch(/^Dos personas distintas declararon falsas/);
  });
});
