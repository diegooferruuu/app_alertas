import { VinculoDeclarado, VINCULOS_VALIDOS, representaAlMenor } from './vinculos';

describe('quién puede autorizar la foto de un menor', () => {
  it('su madre, su padre o su tutor legal', () => {
    expect(representaAlMenor(VinculoDeclarado.MADRE)).toBe(true);
    expect(representaAlMenor(VinculoDeclarado.PADRE)).toBe(true);
    expect(representaAlMenor(VinculoDeclarado.TUTOR_LEGAL)).toBe(true);
  });

  it('nadie más, aunque sea familiar: denunciar sí, decidir sobre su imagen no', () => {
    const otros = VINCULOS_VALIDOS.filter(
      (v) =>
        v !== VinculoDeclarado.MADRE &&
        v !== VinculoDeclarado.PADRE &&
        v !== VinculoDeclarado.TUTOR_LEGAL,
    );
    expect(otros).toEqual([
      VinculoDeclarado.HIJO_A,
      VinculoDeclarado.HERMANO_A,
      VinculoDeclarado.CONYUGE,
      VinculoDeclarado.OTRO_FAMILIAR,
      VinculoDeclarado.TERCERO_NO_FAMILIAR,
    ]);
    for (const vinculo of otros) expect(representaAlMenor(vinculo)).toBe(false);
  });
});
