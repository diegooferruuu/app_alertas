import { EntityManager } from 'typeorm';
import { Denuncia } from './entities/denuncia.entity';
import { FotografiaDenuncia } from './entities/fotografia-denuncia.entity';

/**
 * Al cerrarse el caso, la fotografía de un menor se borra.
 *
 * Se autorizó para buscarlo, y cerrado el caso —apareció, o la persona
 * reportada cerró la alerta— ya no hay a quién buscar: guardarla solo dejaría la
 * imagen de un niño en la base. Lo dice la cláusula del texto legal v4.
 *
 * La de un adulto se queda, como siempre: es parte de lo que se entrega a la
 * autoridad junto con la declaración. Ninguna de las dos entra en el contenido
 * sellado, así que borrarla no rompe la constancia.
 *
 * Recibe el `EntityManager` de la transacción del cierre: o se cierra y se
 * borra, o ninguna de las dos.
 */
export const borrarFotografiaDeMenor = async (
  manager: EntityManager,
  denuncia: Pick<Denuncia, 'id' | 'fotografia_menor_autorizada'>,
): Promise<void> => {
  if (!denuncia.fotografia_menor_autorizada) return;
  await manager.getRepository(FotografiaDenuncia).delete({ denuncia_id: denuncia.id });
};
