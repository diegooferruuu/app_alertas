/**
 * Texto de la declaración jurada, por versiones.
 *
 * Es lo que la persona lee y firma desde su teléfono. Desde la v5 no menciona
 * responsabilidad penal ni le atribuye a la declaración efectos ante una
 * autoridad, porque el prototipo no está integrado con ninguna (observación del
 * tribunal en la defensa interna). Dice lo que el sistema sí hace: atribuye la
 * declaración a quien la firmó, con su documento registrado, sin verificar que
 * sea cierta, y aplica las sanciones de la propia aplicación.
 *
 * ⚠️ Pendiente de consulta legal: el nombre «constancia probatoria» y el
 * tratamiento que la Ley 164 y su reglamentación dan a esta firma electrónica.
 *
 * Las versiones publicadas **no se tocan nunca**, aunque digan lo que la v5 ya
 * no dice: hay declaraciones firmadas que las referencian y su hash está
 * guardado. `texto-legal.spec.ts` fija esos hashes.
 *
 * Está redactado en primera persona a propósito: la persona escribirá su nombre
 * a mano justo después, y la frase que escribe debe cerrar sentido con lo que
 * acaba de leer.
 */

export const VERSION_INICIAL = 'v1';

export const TEXTO_LEGAL_V1 = `DECLARACIÓN JURADA DE DENUNCIA POR DESAPARICIÓN

Declaro bajo juramento ser {{VINCULO}} de la persona que reporto como desaparecida, y que los datos que he consignado en esta denuncia son verdaderos.

RESPONSABILIDAD PENAL

Conozco que presentar una denuncia falsa constituye un delito conforme a la legislación boliviana y acarrea responsabilidad penal. Entiendo que esta declaración puede ser presentada como prueba ante una autoridad competente.

REGISTRO PERMANENTE DE MI IDENTIDAD

Acepto que mi identidad, el documento con el que registré mi cuenta y el vínculo que acabo de declarar queden asociados de forma permanente e inalterable a esta denuncia.

Comprendo que la persona a la que reporto puede solicitar una constancia con estos datos, y que esa constancia le será entregada sin necesidad de que justifique su solicitud. Acepto esta atribución como condición para que la alerta se difunda.

CONSECUENCIAS DENTRO DEL SISTEMA

Entiendo que, si la persona reportada desactiva esta alerta:

1. La alerta dejará de difundirse de inmediato y los avistamientos asociados serán eliminados.
2. Mi puntaje de reputación será penalizado y mi cuenta quedará restringida por un plazo, durante el cual no podré crear nuevas denuncias.
3. Si esto ocurre por segunda vez, mi cuenta será suspendida y mi documento quedará bloqueado para volver a registrarse.
4. Si reporto dos veces a la misma persona y ambas veces desactiva la alerta, la suspensión será inmediata.

Comprendo que estas consecuencias son automáticas y que no existe una instancia administradora ante la cual apelar.

ALCANCE DE LA DIFUSIÓN

Entiendo que esta denuncia se difundirá mediante notificaciones a personas que se encuentren en la zona del último lugar conocido, que ese alcance es limitado y que la alerta caducará por sí sola si nadie corrobora el caso dentro del plazo establecido.

Declaro haber leído íntegramente este texto antes de aceptarlo.`;

/**
 * Segunda versión: el régimen de faltas.
 *
 * Reemplaza las consecuencias de la v1 —puntaje de reputación y restricción
 * temporal— por las del régimen vigente, y nombra el único respaldo que amplía
 * una alerta: el número de caso de la FELCC. Lo demás es idéntico a la v1.
 *
 * La v1 **no se toca nunca**: las declaraciones ya firmadas la referencian y su
 * hash está guardado. Cambiar el texto de una versión publicada haría que esas
 * constancias dejaran de verificar.
 */
export const VERSION_REGIMEN_FALTAS = 'v2';

export const TEXTO_LEGAL_V2 = `DECLARACIÓN JURADA DE DENUNCIA POR DESAPARICIÓN

Declaro bajo juramento ser {{VINCULO}} de la persona que reporto como desaparecida, y que los datos que he consignado en esta denuncia son verdaderos.

RESPONSABILIDAD PENAL

Conozco que presentar una denuncia falsa constituye un delito conforme a la legislación boliviana y acarrea responsabilidad penal. Entiendo que esta declaración puede ser presentada como prueba ante una autoridad competente.

REGISTRO PERMANENTE DE MI IDENTIDAD

Acepto que mi identidad, el documento con el que registré mi cuenta y el vínculo que acabo de declarar queden asociados de forma permanente e inalterable a esta denuncia.

Comprendo que la persona a la que reporto puede solicitar una constancia con estos datos, y que esa constancia le será entregada sin necesidad de que justifique su solicitud. Acepto esta atribución como condición para que la alerta se difunda.

CONSECUENCIAS DENTRO DEL SISTEMA

Entiendo que la persona reportada puede cerrar esta alerta en cualquier momento, declarando que está bien o que esta denuncia es falsa, y que en ambos casos la alerta dejará de difundirse de inmediato.

Si declara que está bien, no recibiré ninguna sanción. Podrá decidir, además, si puedo volver a denunciarla.

Si declara que esta denuncia es falsa:

1. Recibiré una falta, que quedará registrada de forma permanente.
2. No podré volver a denunciar a esa persona.
3. Mientras tenga una falta, las alertas que presente solo se difundirán si registro el número de caso de la FELCC.
4. Si dos personas distintas declaran falsas denuncias mías, mi cuenta será suspendida y mi documento quedará bloqueado para volver a registrarse.

Comprendo que estas consecuencias son automáticas y que no existe una instancia administradora ante la cual apelar.

ALCANCE DE LA DIFUSIÓN

Entiendo que esta denuncia se difundirá mediante notificaciones a personas que se encuentren en la zona del último lugar conocido, que ese alcance es limitado y que la alerta caducará por sí sola si el caso no se respalda con el número de caso de la FELCC dentro del plazo establecido.

Declaro haber leído íntegramente este texto antes de aceptarlo.`;

/**
 * Tercera versión: sin la FELCC (2026-10-04).
 *
 * Quita el número de caso de la FELCC, que el sistema no podía comprobar —no es
 * público—, y describe lo que lo reemplaza: la suspensión de siete días que deja
 * cada falta, y la prolongación de la alerta sin volver a notificar, firmada
 * bajo este mismo juramento. Agrega que la alerta no reemplaza la denuncia ante
 * la Policía. Lo demás es idéntico a la v2.
 *
 * Los siete días y las tres prolongaciones van escritos a propósito: es lo que
 * la persona acepta. Si cambian `DIAS_SUSPENSION_TEMPORAL` o
 * `MAX_PROLONGACIONES`, corresponde publicar otra versión.
 *
 * La v1 y la v2 **no se tocan nunca**, por la misma razón de siempre: hay
 * declaraciones firmadas que las referencian.
 */
export const VERSION_SIN_FELCC = 'v3';

export const TEXTO_LEGAL_V3 = `DECLARACIÓN JURADA DE DENUNCIA POR DESAPARICIÓN

Declaro bajo juramento ser {{VINCULO}} de la persona que reporto como desaparecida, y que los datos que he consignado en esta denuncia son verdaderos.

RESPONSABILIDAD PENAL

Conozco que presentar una denuncia falsa constituye un delito conforme a la legislación boliviana y acarrea responsabilidad penal. Entiendo que esta declaración puede ser presentada como prueba ante una autoridad competente.

REGISTRO PERMANENTE DE MI IDENTIDAD

Acepto que mi identidad, el documento con el que registré mi cuenta y el vínculo que acabo de declarar queden asociados de forma permanente e inalterable a esta denuncia.

Comprendo que la persona a la que reporto puede solicitar una constancia con estos datos, y que esa constancia le será entregada sin necesidad de que justifique su solicitud. Acepto esta atribución como condición para que la alerta se difunda.

CONSECUENCIAS DENTRO DEL SISTEMA

Entiendo que la persona reportada puede cerrar esta alerta en cualquier momento, declarando que está bien o que esta denuncia es falsa, y que en ambos casos la alerta dejará de difundirse de inmediato.

Si declara que está bien, no recibiré ninguna sanción. Podrá decidir, además, si puedo volver a denunciarla.

Si declara que esta denuncia es falsa:

1. Recibiré una falta, que quedará registrada de forma permanente.
2. No podré volver a denunciar a esa persona.
3. Durante siete días no podré registrar, firmar ni prolongar denuncias, y las demás alertas que tenga en difusión dejarán de difundirse.
4. Si dos personas distintas declaran falsas denuncias mías, mi cuenta será suspendida y mi documento quedará bloqueado para volver a registrarse.

Comprendo que estas consecuencias son automáticas y que no existe una instancia administradora ante la cual apelar.

ALCANCE DE LA DIFUSIÓN

Entiendo que esta denuncia se difundirá mediante una notificación a las personas que se encuentren en la zona del último lugar conocido, que ese alcance es limitado y que la alerta caducará por sí sola al cumplirse el plazo establecido.

Podré prolongar la alerta hasta tres veces, sin que se vuelva a notificar a nadie. Cada vez que la prolongue declararé, bajo este mismo juramento, que la persona sigue sin aparecer.

Entiendo que esta alerta no reemplaza la denuncia ante la Policía, que corresponde presentar en la FELCC.

Declaro haber leído íntegramente este texto antes de aceptarlo.`;

/**
 * Cuarta versión: la fotografía de un menor (2026-12-18).
 *
 * Agrega la cláusula con la que quien denuncia, como madre, padre o tutor
 * legal, autoriza difundir la foto de la persona buscada menor de edad. Es
 * condicional —«si…»— para que el texto siga siendo uno solo para todos: a
 * quien no activó la opción no le obliga a nada. Lo demás es idéntico a la v3.
 *
 * La v1, la v2 y la v3 **no se tocan nunca**: hay declaraciones firmadas que
 * las referencian.
 */
export const VERSION_FOTOGRAFIA_MENOR = 'v4';

export const TEXTO_LEGAL_V4 = `DECLARACIÓN JURADA DE DENUNCIA POR DESAPARICIÓN

Declaro bajo juramento ser {{VINCULO}} de la persona que reporto como desaparecida, y que los datos que he consignado en esta denuncia son verdaderos.

RESPONSABILIDAD PENAL

Conozco que presentar una denuncia falsa constituye un delito conforme a la legislación boliviana y acarrea responsabilidad penal. Entiendo que esta declaración puede ser presentada como prueba ante una autoridad competente.

REGISTRO PERMANENTE DE MI IDENTIDAD

Acepto que mi identidad, el documento con el que registré mi cuenta y el vínculo que acabo de declarar queden asociados de forma permanente e inalterable a esta denuncia.

Comprendo que la persona a la que reporto puede solicitar una constancia con estos datos, y que esa constancia le será entregada sin necesidad de que justifique su solicitud. Acepto esta atribución como condición para que la alerta se difunda.

CONSECUENCIAS DENTRO DEL SISTEMA

Entiendo que la persona reportada puede cerrar esta alerta en cualquier momento, declarando que está bien o que esta denuncia es falsa, y que en ambos casos la alerta dejará de difundirse de inmediato.

Si declara que está bien, no recibiré ninguna sanción. Podrá decidir, además, si puedo volver a denunciarla.

Si declara que esta denuncia es falsa:

1. Recibiré una falta, que quedará registrada de forma permanente.
2. No podré volver a denunciar a esa persona.
3. Durante siete días no podré registrar, firmar ni prolongar denuncias, y las demás alertas que tenga en difusión dejarán de difundirse.
4. Si dos personas distintas declaran falsas denuncias mías, mi cuenta será suspendida y mi documento quedará bloqueado para volver a registrarse.

Comprendo que estas consecuencias son automáticas y que no existe una instancia administradora ante la cual apelar.

ALCANCE DE LA DIFUSIÓN

Entiendo que esta denuncia se difundirá mediante una notificación a las personas que se encuentren en la zona del último lugar conocido, que ese alcance es limitado y que la alerta caducará por sí sola al cumplirse el plazo establecido.

Podré prolongar la alerta hasta tres veces, sin que se vuelva a notificar a nadie. Cada vez que la prolongue declararé, bajo este mismo juramento, que la persona sigue sin aparecer.

Entiendo que esta alerta no reemplaza la denuncia ante la Policía, que corresponde presentar en la FELCC.

FOTOGRAFÍA DE UNA PERSONA MENOR DE EDAD

Si la persona que reporto es menor de edad y activé «Difundir su fotografía», declaro que soy su madre, su padre o su tutor legal, y autorizo que su fotografía se muestre en la alerta y en su ficha pública. Entiendo que lo que se difunde no se puede recoger: podré retirar la fotografía en cualquier momento, pero no las copias que otras personas ya hayan hecho. Al cerrarse el caso, la fotografía se borrará.

Declaro haber leído íntegramente este texto antes de aceptarlo.`;

/**
 * Quinta versión: sin referencias penales (2026-12-18).
 *
 * Quita la sección «Responsabilidad penal» —que la denuncia falsa es un delito
 * y que la declaración puede presentarse como prueba ante una autoridad— y el
 * «bajo juramento». En su lugar dice que la declaración queda atribuida a quien
 * la firma, que la aplicación no verifica que sea cierta, que la constancia no
 * tiene efectos legales propios y que esto no es una denuncia ante una
 * autoridad. Las sanciones, el alcance y la fotografía de un menor siguen como
 * en la v4.
 *
 * Los siete días, las dos personas y las tres prolongaciones van escritos: es
 * lo que la persona acepta, y el texto no puede cambiar después de publicarse.
 * `texto-legal.spec.ts` falla si cambian los valores por defecto de
 * `denuncias.config.ts` sin publicar otra versión.
 */
export const VERSION_SIN_REFERENCIAS_PENALES = 'v5';

export const TEXTO_LEGAL_V5 = `DECLARACIÓN JURADA DE DENUNCIA POR DESAPARICIÓN

Declaro, con mi documento registrado en esta aplicación, que soy {{VINCULO}} de la persona que reporto como desaparecida y que la información de esta denuncia es verdadera según mi conocimiento.

ATRIBUCIÓN DE ESTA DECLARACIÓN

Entiendo que esta declaración queda atribuida a mí: la firmo desde mi teléfono, queda vinculada a mi documento registrado y no puede modificarse después de firmarla. La aplicación no verifica que lo declarado sea cierto: lo atribuye a quien lo declara, y aplica las sanciones que siguen si la persona reportada declara falsa esta denuncia.

La persona que reporto puede solicitar, sin necesidad de justificar su solicitud, una constancia que muestra quién presentó la denuncia, cuándo y con qué contenido. La aplicación no le atribuye efectos legales propios a esa constancia.

Esta declaración no constituye una denuncia ante una autoridad, y esta alerta no reemplaza la denuncia ante la Policía, que corresponde presentar en la FELCC.

SANCIONES DE LA APLICACIÓN

Entiendo que la persona reportada puede cerrar esta alerta en cualquier momento, declarando que está bien o que esta denuncia es falsa, y que en ambos casos la alerta dejará de difundirse de inmediato.

Si declara que está bien, no recibiré ninguna sanción. Podrá decidir, además, si puedo volver a denunciarla.

Si declara que esta denuncia es falsa:

1. Recibiré una falta, que quedará registrada de forma permanente.
2. No podré volver a denunciar a esa persona.
3. Durante siete días no podré registrar, firmar ni prolongar denuncias, y las demás alertas que tenga en difusión dejarán de difundirse.
4. Si dos personas distintas declaran falsas denuncias mías, mi cuenta será suspendida de forma definitiva y mi documento quedará bloqueado para volver a registrarse.

Comprendo que estas sanciones son automáticas y que no existe una instancia administradora ante la cual apelar.

ALCANCE DE LA DIFUSIÓN

Entiendo que esta denuncia se difundirá mediante una notificación a las personas que se encuentren en la zona del último lugar conocido, que ese alcance es limitado y que la alerta caducará por sí sola al cumplirse el plazo establecido.

Podré prolongar la alerta hasta tres veces, sin que se vuelva a notificar a nadie. Cada vez que la prolongue declararé que la persona sigue sin aparecer, y esa declaración quedará atribuida a mí igual que esta.

FOTOGRAFÍA DE UNA PERSONA MENOR DE EDAD

Si la persona que reporto es menor de edad y activé «Difundir su fotografía», declaro que soy su madre, su padre o su tutor legal, y autorizo que su fotografía se muestre en la alerta y en su ficha pública. Entiendo que lo que se difunde no se puede recoger: podré retirar la fotografía en cualquier momento, pero no las copias que otras personas ya hayan hecho. Al cerrarse el caso, la fotografía se borrará.

Declaro haber leído íntegramente este texto antes de aceptarlo.`;
