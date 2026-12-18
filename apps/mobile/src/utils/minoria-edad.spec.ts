import { describe, expect, it } from '@jest/globals';
import { esMenorDeEdad, fotografiaAdmitida } from './minoria-edad';

/** Copia de la regla del servidor: estas pruebas fijan que digan lo mismo. */
describe('fotografía de la persona buscada', () => {
  const HOY = new Date(2026, 11, 18);
  const ADULTO = new Date(1990, 4, 20);
  const MENOR = new Date(2016, 2, 1);

  it('un menor no lleva foto si nadie la autoriza', () => {
    expect(esMenorDeEdad(MENOR, HOY)).toBe(true);
    expect(fotografiaAdmitida(MENOR, false, HOY)).toBe(false);
  });

  it('con la autorización, la de un menor sí', () => {
    expect(fotografiaAdmitida(MENOR, true, HOY)).toBe(true);
  });

  it('la de un adulto siempre, sin autorización', () => {
    expect(fotografiaAdmitida(ADULTO, false, HOY)).toBe(true);
  });

  it('el día que cumple dieciocho ya es adulto', () => {
    expect(fotografiaAdmitida(new Date(2008, 11, 18), false, HOY)).toBe(true);
    expect(fotografiaAdmitida(new Date(2008, 11, 19), false, HOY)).toBe(false);
  });
});
