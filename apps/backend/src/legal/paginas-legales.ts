import { escaparHtml } from '../denuncias/ficha-publica';

/**
 * Las páginas públicas que exige Google Play: la política de privacidad, la de
 * eliminación de cuenta, que tiene que funcionar sin la aplicación, y los
 * estándares de seguridad infantil, obligatorios en la categoría Social.
 *
 * Lo que dicen tiene que ser verdad del código, no una plantilla: si cambia lo
 * que se guarda, cambia esto. Cada afirmación remite a lo que la sostiene:
 *  - la foto del carnet y la selfie no se guardan: `VerificationService`;
 *  - el número del carnet solo en hash: `hashDeDocumento`;
 *  - la zona de ~1 km y no el punto: `aZonaDeAvistamiento`;
 *  - el avistamiento no llega al servidor (I2): `usos_canal_avistamiento` solo
 *    guarda el canal, la alerta y el minuto;
 *  - lo que se borra y lo que queda al eliminar: `CuentasService`;
 *  - la foto de un menor, solo si su madre, padre o tutor la autoriza:
 *    `DenunciasService.fotografiaPermitida` y `FirmasService`;
 *  - el único texto libre es el nombre: `CreateDenunciaDto`;
 *  - una imagen se borra del todo, no solo se oculta: `deploy/borrar-imagen.sh`.
 */

/** Cuándo cambió por última vez lo que dicen estas páginas. */
export const VIGENTE_DESDE = '18 de diciembre de 2026';

const ESTILOS = `
  :root { --fondo: #f3f4f6; --hoja: #ffffff; --texto: #16181d; --suave: #5b6270;
          --linea: #e3e5ea; --acento: #b32c24; }
  @media (prefers-color-scheme: dark) {
    :root { --fondo: #111317; --hoja: #1b1e24; --texto: #eef0f4; --suave: #a3a9b6;
            --linea: #2c3039; --acento: #ff7b70; }
  }
  * { box-sizing: border-box; }
  body { margin: 0; background: var(--fondo); color: var(--texto);
         font: 16px/1.6 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
  main { max-width: 680px; margin: 0 auto; padding: 16px; }
  .hoja { background: var(--hoja); border-radius: 16px; padding: 24px 20px; }
  .rotulo { margin: 0; color: var(--acento); font-size: 13px; font-weight: 700;
            letter-spacing: 0.08em; text-transform: uppercase; }
  h1 { margin: 4px 0 4px; font-size: 28px; line-height: 1.2; text-wrap: balance; }
  .fecha { margin: 0 0 20px; color: var(--suave); font-size: 14px; }
  h2 { margin: 28px 0 8px; font-size: 19px; line-height: 1.3; text-wrap: balance; }
  p, li { max-width: 65ch; }
  ul, ol { padding-left: 22px; }
  li { margin: 4px 0; }
  .paso { padding: 14px 16px; border: 1px solid var(--linea); border-radius: 12px; margin: 12px 0; }
  .paso h2 { margin-top: 0; }
  a { color: var(--acento); }
  footer { margin: 16px 4px 0; color: var(--suave); font-size: 13px; }
`;

const pagina = (titulo: string, cuerpo: string): string =>
  `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escaparHtml(titulo)}</title>
<style>${ESTILOS}</style>
</head>
<body>
<main>
${cuerpo}
</main>
</body>
</html>
`;

const enlaceDeCorreo = (correo: string, asunto?: string): string => {
  const destino = asunto
    ? `mailto:${correo}?subject=${encodeURIComponent(asunto)}`
    : `mailto:${correo}`;
  return `<a href="${escaparHtml(destino)}">${escaparHtml(correo)}</a>`;
};

/** Lo que se borra y lo que queda: es lo mismo en las dos páginas, y no puede decir cosas distintas. */
const queSeBorraYQueQueda = (): string => `<p>Se borran:</p>
<ul>
<li>tu nombre, tu correo, tu teléfono y tu contraseña;</li>
<li>tu última ubicación y los datos de tus teléfonos para las notificaciones.</li>
</ul>
<p>Se conserva, porque la denuncia de una desaparición es una declaración jurada y tiene que seguir siendo atribuible, y para que eliminar la cuenta no sirva para evadir una sanción:</p>
<ul>
<li>el número de tu carnet, solo en forma de hash (una huella que no permite leerlo);</li>
<li>las denuncias que presentaste y las declaraciones juradas que firmaste, con el nombre de tu documento si firmaste alguna;</li>
<li>las faltas que tengas por denuncias que la persona afectada declaró falsas, y, si tu cuenta estaba suspendida, el bloqueo de tu carnet.</li>
</ul>
<p>Tus alertas activas dejan de difundirse en el momento. Si más adelante vuelves a registrarte con el mismo carnet, recuperas esa cuenta con su historial.</p>`;

export const htmlPoliticaDePrivacidad = (correo: string): string =>
  pagina(
    'Política de privacidad · Alerta Temprana',
    `<article class="hoja">
<p class="rotulo">Alerta Temprana</p>
<h1>Política de privacidad</h1>
<p class="fecha">Vigente desde el ${VIGENTE_DESDE}</p>

<p>Alerta Temprana avisa a las personas que están cerca cuando alguien denuncia la desaparición de una persona, y facilita avisar a la Policía si la ven. Es un proyecto académico desarrollado por Diego Ferrufino, responsable de los datos que se describen aquí. Contacto: ${enlaceDeCorreo(correo)}.</p>

<h2>Qué datos guardamos</h2>
<ul>
<li><strong>Tu cuenta:</strong> nombres y apellidos, correo, teléfono y tu contraseña, que se guarda solo como hash.</li>
<li><strong>Tu carnet de identidad:</strong> para registrar tu documento pedimos una foto del carnet y una selfie. Las procesamos en nuestro servidor para leer el número y el nombre y para comparar tu rostro con el de la foto del carnet, y las descartamos en el mismo momento: no guardamos las imágenes ni ninguna medida de tu rostro. Del carnet guardamos el número solo en forma de hash y el nombre que coincidió.</li>
<li><strong>Tu ubicación:</strong> la última ubicación que envía la aplicación mientras la usas, para saber si estás dentro del radio de una alerta. Cada envío reemplaza al anterior. La aplicación no usa tu ubicación en segundo plano.</li>
<li><strong>Las denuncias que presentas:</strong> los datos de la persona buscada (nombre, número de carnet en hash, descripción física, vestimenta y una foto; la de un menor de edad, solo si su madre, su padre o su tutor legal autoriza difundirla) y la zona aproximada, de alrededor de 1 km, donde se la vio por última vez. Nunca el punto exacto.</li>
<li><strong>Tus declaraciones juradas:</strong> el texto que aceptaste, la frase que escribiste para firmar y la firma de tu teléfono con su clave pública. La clave privada no sale de tu teléfono.</li>
<li><strong>Tus teléfonos:</strong> el identificador para enviarte notificaciones y si es Android o iPhone.</li>
<li><strong>Los reportes de contenido</strong> que hagas sobre una alerta.</li>
</ul>
<p>El reporte de un avistamiento <strong>no pasa por nuestro servidor</strong>: tu teléfono lo arma y tú lo entregas a la Policía, en una llamada o por WhatsApp como imagen, con tu nombre, el lugar y la hora que marcaste. Solo registramos, sin saber quién, que se usó un canal para una alerta.</p>

<h2>Para qué los usamos</h2>
<ul>
<li>Para avisarte de las alertas cercanas y mostrarte el mapa.</li>
<li>Para que cada denuncia quede atribuida a una identidad: es lo que desalienta las denuncias falsas.</li>
<li>Para aplicar las sanciones automáticas cuando la persona afectada declara falsa una denuncia.</li>
<li>Para medir si las alertas llegan, sin usar el contenido de tus mensajes.</li>
</ul>
<p>No hay publicidad, no vendemos datos y no los usamos para nada más.</p>

<h2>Quién más los ve</h2>
<ul>
<li><strong>Las personas cercanas</strong> ven la alerta: los datos de la persona buscada. Nunca ven quién la denunció.</li>
<li><strong>Cualquiera con el enlace de una alerta</strong> ve su ficha pública, que tampoco incluye a quien la denunció y deja de mostrarse si la alerta se retira.</li>
<li><strong>La persona reportada</strong> en una denuncia firmada puede pedir una constancia con el nombre de quien firmó la declaración jurada, la haya retirado o no. Quien firmó puede pedir la suya, sin los demás nombres. Cada entrega queda registrada.</li>
<li><strong>Proveedores que hacen funcionar el servicio:</strong> Expo, Google y Apple reciben el identificador de tu teléfono y el texto de cada notificación (por ejemplo, el nombre de la persona buscada) para entregarla; Google Maps dibuja el mapa de la aplicación; Oracle Cloud aloja el servidor.</li>
<li><strong>Las autoridades</strong>, si una orden legal lo exige, o si en una alerta se publica material de abuso sexual infantil: en ese caso lo denunciamos con los datos de la cuenta que lo publicó (ver los <a href="/seguridad-infantil">estándares de seguridad infantil</a>).</li>
</ul>

<h2>Cuánto tiempo y cómo eliminar tu cuenta</h2>
<p>Guardamos tus datos mientras tengas la cuenta. Puedes eliminarla cuando quieras desde la aplicación (Perfil → Eliminar mi cuenta) o, sin la aplicación, como se explica en <a href="/eliminar-cuenta">esta página</a>.</p>
${queSeBorraYQueQueda()}

<h2>Seguridad</h2>
<p>Toda la comunicación con el servidor va cifrada (HTTPS). Las contraseñas y los números de carnet se guardan como hash, y las declaraciones juradas forman una cadena que permite detectar si alguien alteró una.</p>

<h2>Menores de edad</h2>
<p>La aplicación es para mayores de 18 años. Si la persona buscada es menor de edad, su fotografía no se guarda, salvo que quien la denuncia active «Difundir su fotografía» y, al firmar la declaración jurada, declare ser su madre, su padre o su tutor legal. Esa foto se puede retirar en cualquier momento y se borra al cerrarse el caso. Si alguien difundió la foto de tu hijo o hija sin serlo, repórtala desde la alerta con <strong>Foto de un menor sin autorización</strong>.</p>

<h2>Cambios</h2>
<p>Si esta política cambia, la nueva versión se publica en esta misma dirección con su fecha.</p>
</article>
<footer>Alerta Temprana · ${enlaceDeCorreo(correo)}</footer>`
  );

export const htmlEliminarCuenta = (correo: string): string =>
  pagina(
    'Eliminar tu cuenta · Alerta Temprana',
    `<article class="hoja">
<p class="rotulo">Alerta Temprana</p>
<h1>Eliminar tu cuenta</h1>
<p class="fecha">Vigente desde el ${VIGENTE_DESDE}</p>

<div class="paso">
<h2>Desde la aplicación</h2>
<p>Abre <strong>Perfil</strong>, toca <strong>Eliminar mi cuenta</strong> y confírmalo con tu contraseña. Se elimina en el momento.</p>
</div>

<div class="paso">
<h2>Sin la aplicación</h2>
<p>Escribe a ${enlaceDeCorreo(correo, 'Eliminar mi cuenta')} <strong>desde el correo de tu cuenta</strong>, con el asunto «Eliminar mi cuenta». Así sabemos que el pedido es tuyo. La eliminamos en un plazo máximo de 30 días y te lo confirmamos por el mismo medio.</p>
</div>

<h2>Qué se borra y qué se conserva</h2>
${queSeBorraYQueQueda()}
<p>Más detalle en la <a href="/privacidad">política de privacidad</a>.</p>
</article>
<footer>Alerta Temprana · ${enlaceDeCorreo(correo)}</footer>`
  );

export const htmlSeguridadInfantil = (correo: string): string =>
  pagina(
    'Estándares de seguridad infantil · Alerta Temprana',
    `<article class="hoja">
<p class="rotulo">Alerta Temprana</p>
<h1>Estándares de seguridad infantil</h1>
<p class="fecha">Vigente desde el ${VIGENTE_DESDE}</p>

<p>Alerta Temprana, la aplicación de Diego Ferrufino publicada en Google Play, prohíbe por completo la explotación y el abuso sexual infantil (CSAE) y el material de abuso sexual infantil (CSAM). Aquí se explica qué está prohibido, cómo está hecha la aplicación para reducir el riesgo, cómo reportarlo y qué hacemos con cada reporte.</p>

<h2>Qué está prohibido</h2>
<ul>
<li>Publicar imágenes o datos que sexualicen a una niña, un niño o un adolescente, sean reales o generados.</li>
<li>Usar la aplicación para contactar, captar o engañar a menores, o para la trata o la explotación de personas.</li>
<li>Denunciar la desaparición de un menor para localizarlo con cualquier otro fin.</li>
</ul>
<p>Esto vale para todo lo que se publica: el nombre, la descripción y la fotografía de una alerta.</p>

<h2>Cómo está hecha la aplicación</h2>
<ul>
<li><strong>La alerta de un menor de edad no lleva fotografía, salvo que la autorice quien lo representa.</strong> El servidor rechaza la foto de un menor si no se activó «Difundir su fotografía», y solo acepta firmar esa autorización a quien se declara su madre, su padre o su tutor legal en su declaración jurada, vinculada a su documento registrado. La foto se puede retirar en cualquier momento y se borra al cerrarse el caso.</li>
<li><strong>No hay chat ni mensajes entre usuarios, ni perfiles públicos.</strong> Nadie puede escribirle a otra persona desde la aplicación. Quien ve a la persona buscada avisa a la Policía desde su propio teléfono.</li>
<li><strong>El único texto libre es el nombre de la persona buscada.</strong> La descripción física, la vestimenta y las circunstancias se eligen de listas cerradas.</li>
<li><strong>Nadie publica de forma anónima.</strong> Cada alerta queda atribuida a una cuenta con documento de identidad registrado, bajo una declaración jurada firmada desde su teléfono.</li>
<li>La aplicación es para mayores de 18 años.</li>
</ul>

<h2>Cómo reportarlo</h2>
<ul>
<li><strong>Desde la aplicación, sin salir de ella:</strong> abre la alerta, toca <strong>Reportar contenido inapropiado</strong> y elige <strong>Imagen inapropiada</strong>, o <strong>Foto de un menor sin autorización</strong> si eres su madre, su padre o su tutor y no la autorizaste. Puedes agregar un detalle.</li>
<li><strong>Por correo:</strong> ${enlaceDeCorreo(correo, 'Seguridad infantil')}.</li>
<li><strong>Si un menor está en peligro inmediato,</strong> llama a la Policía al 110 antes que nada.</li>
</ul>

<h2>Qué hacemos con un reporte</h2>
<p>Cada reporte llega por correo al responsable, que revisa primero los de imágenes. Si confirmamos material de abuso sexual infantil:</p>
<ol>
<li><strong>Borramos la imagen del sistema</strong> en el momento: no solo se oculta, se elimina. La alerta deja de mostrar foto y descripción, también en su ficha pública.</li>
<li><strong>Lo denunciamos</strong> a la Policía Boliviana y al CyberTipline del National Center for Missing &amp; Exploited Children (NCMEC), con los datos de la cuenta que lo publicó.</li>
<li><strong>Colaboramos</strong> con la investigación que lleve adelante la autoridad.</li>
</ol>
<p>Cumplimos la legislación boliviana de protección de niñas, niños y adolescentes.</p>

<h2>Contacto</h2>
<p>Responsable de seguridad infantil: Diego Ferrufino, ${enlaceDeCorreo(correo, 'Seguridad infantil')}. Puede responder sobre estas prácticas y su cumplimiento.</p>

<h2 lang="en">Summary in English</h2>
<div lang="en">
<p>Alerta Temprana, by Diego Ferrufino, has zero tolerance for child sexual abuse and exploitation (CSAE) and child sexual abuse material (CSAM). Alerts about minors carry no photo unless the reporting user declares, in a signed statement tied to their registered ID document, to be the child's parent or legal guardian; that photo can be withdrawn at any time and is deleted when the case closes. There is no user-to-user messaging, and every alert is tied to an account with a registered ID document. Users report content in the app (<em>Reportar contenido inapropiado</em>) or by email. Confirmed CSAM is deleted from our systems and reported to the Bolivian Police and to NCMEC's CyberTipline. Child safety contact: Diego Ferrufino, ${enlaceDeCorreo(correo)}.</p>
</div>
</article>
<footer>Alerta Temprana · ${enlaceDeCorreo(correo)}</footer>`
  );
