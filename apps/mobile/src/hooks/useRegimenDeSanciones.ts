import { useEffect, useState } from 'react';
import sancionesService, { RegimenDeSanciones } from '../services/sanciones.service';

/**
 * Los números del régimen de sanciones, para explicarlo sin escribirlos a mano.
 *
 * `null` mientras no llegan o si no se pudieron pedir: los textos de
 * `utils/regimen-de-sanciones` lo dicen entonces sin números.
 */
export const useRegimenDeSanciones = (): RegimenDeSanciones | null => {
  const [regimen, setRegimen] = useState<RegimenDeSanciones | null>(null);

  useEffect(() => {
    let vigente = true;
    sancionesService
      .regimen()
      .then((r) => vigente && setRegimen(r))
      .catch(() => {
        // Sin red se muestra el texto sin números; la firma igual necesita red.
      });
    return () => {
      vigente = false;
    };
  }, []);

  return regimen;
};
