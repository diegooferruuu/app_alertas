# Réplica de demostración

Una copia del sistema para la exposición de la tesis, con datos inventados y su
propia base. Producción no se entera: otra base, otros secretos y otros números.

| | Producción | Demo |
|---|---|---|
| Dirección | `https://alertatemprana.download/api` | `https://demo.152-67-46-104.sslip.io/api` |
| Directorio en el servidor | `~/alertas` (clon del repositorio) | `~/alertas-demo` (fuera del clon) |
| Pila de Docker | `alertas-beta` | `alertas-demo` |
| Base | la real | `alertas_demo`, cargada desde `tools/datos-demo.sh` |
| «Llamar» y WhatsApp | 110 y la línea de la Policía | el celular de prueba |
| App | la de Google Play | perfil `demo` de `apps/mobile/eas.json`: APK «Alerta Temprana Demo» |

La app de demo es la misma app, con el mismo paquete: en un celular hay una o la
otra. Las notificaciones y el mapa funcionan igual que en la de Play.

## Qué hay en la base

Lo que deja `tools/datos-demo.sh`: seis cuentas con documento registrado
(contraseña `Demo1234`) y seis denuncias firmadas en Cochabamba, cinco
difundiéndose y una vencida. El guion imprime al final qué probar con cada
cuenta.

| Cuenta | Para mostrar |
|---|---|
| `ana@demo.bo` | Su denuncia sobre Luis: prolongar, «La encontramos», una denuncia nueva |
| `luis@demo.bo` | La persona reportada: «Alertas sobre mí», «Esta denuncia es falsa», la constancia |
| `caro@demo.bo` | «Vi a esta persona», y la alerta vencida de su padre |
| `marco@`, `elena@`, `wilma@demo.bo` | Las otras alertas del mapa |

Para que la alerta de una denuncia nueva llegue a otro teléfono, los dos tienen
que estar dentro del radio (2 km) y con cuentas distintas.

## El día de la exposición

Los casos se difunden 24 horas (12 el de Daniela). La mañana de la exposición:

```bash
ssh oracle '~/alertas-demo/renovar.sh'
```

Primero borra la cuenta de pruebas, la del carnet `CI_PRUEBAS` (el mismo de
`tools/datos-demo.sh`), con sus denuncias, las denuncias sobre ese carnet y todo
su rastro, para que el registro del documento se pueda mostrar en vivo. Si un
ensayo se cortó antes de registrar el documento, la cuenta tiene el correo pero
no el carnet: se le pasa el correo y la borra también.

```bash
ssh oracle '~/alertas-demo/renovar.sh tu@correo'
```

Nunca borra una cuenta `@demo.bo`: si el carnet o el correo fueran de una de
ellas, se detiene sin tocar nada.

Después deshace lo que se haya ensayado con esas cuentas, para poder mostrarlo
otra vez:

- «Esta denuncia es falsa» o «Estoy bien» de Luis, y la falta y los 7 días sin
  denunciar que le deja a Ana.
- «La encontramos».
- Las prolongaciones, incluido «Volver a mostrar la alerta» sobre el padre de
  Caro.
- Los reportes de contenido.
- Las denuncias nuevas: si quedaran, ocuparían uno de los dos lugares de
  alertas a la vez de la cuenta.

Al final, los cinco casos quedan difundiéndose con su plazo completo, y la
vencida, vencida. Los pedidos de constancia y los «Vi a esta persona» se quedan,
porque no impiden repetir nada.

Lo que no deshace es que se elimine una cuenta `@demo.bo` desde la app ni un
cambio en sus datos. Para eso, o para volver exactamente al punto de partida, se
recarga el volcado que quedó en el servidor:

```bash
ssh oracle '~/alertas-demo/cargar.sh ~/alertas-demo/datos-demo.dump && ~/alertas-demo/renovar.sh'
```

Borra también las sesiones y los dispositivos: hay que volver a entrar en cada
celular.

En cada celular de la exposición:

1. Cerrar sesión en la app de Play y desinstalarla (la firma es distinta: no se
   instala una encima de la otra).
2. Instalar el APK desde el enlace del build `demo` de EAS.
3. Entrar con una cuenta `@demo.bo` y aceptar notificaciones y ubicación.

## La fotografía de un menor

Por defecto, la alerta de un menor no lleva foto: es el caso de Kevin. Quien
denuncia puede autorizarla, y para mostrarlo:

1. Con una cuenta `@demo.bo`, una denuncia nueva con la fecha de nacimiento de
   un menor. En lugar de la foto aparece «Difundir su fotografía», apagada.
2. Al encenderla, la app pide confirmar: solo puede autorizarlo la madre, el
   padre o el tutor legal, y lo difundido no se puede recoger. Desde ahí la
   foto es obligatoria.
3. Al firmar, solo se ofrecen Madre, Padre y Tutor legal, y el texto de la
   declaración trae la cláusula «Fotografía de una persona menor de edad». El servidor
   rechaza la firma con cualquier otro vínculo.
4. La alerta sale con la foto, también en la ficha pública. En su detalle,
   quien la presentó tiene «Retirar la fotografía»; desde otra cuenta,
   «Reportar contenido» ofrece «Foto de un menor sin autorización».

`renovar.sh` borra esa denuncia, con su foto: es una denuncia nueva de una
cuenta `@demo.bo`.

## Volver a cargar los datos desde cero

En el Mac, con Docker abierto:

```bash
docker exec app_alertas_postgres psql -U postgres -c "DROP DATABASE IF EXISTS app_alertas_demo WITH (FORCE)" -c "CREATE DATABASE app_alertas_demo"
cd apps/backend && DB_NAME=app_alertas_demo pnpm migration:run && cd ../..
```

Arrancar el backend `backend-demo` de `.claude/launch.json` (puerto 3002, pasarela
simulada) y después:

```bash
API=http://localhost:3002/api BASE_DEMO=app_alertas_demo zsh tools/datos-demo.sh
docker exec app_alertas_postgres pg_dump -U postgres -Fc -d app_alertas_demo > datos-demo.dump
scp datos-demo.dump oracle:alertas-demo/
ssh oracle '~/alertas-demo/cargar.sh ~/alertas-demo/datos-demo.dump'
```

`tools/datos-demo.sh` solo corre contra una máquina de desarrollo, y así se
queda: los datos se arman en el Mac y en el servidor solo se cargan.

## Cómo se montó (una sola vez)

1. `~/alertas-demo` con `docker-compose.yml`, `renovar.sh`, `cargar.sh` y un
   `.env` hecho a partir de `.env.example`, con los secretos generados en el
   servidor (`openssl rand -hex 32`) y el celular de prueba.
2. La imagen del backend de producción, congelada:
   `sudo docker tag alertas-backend:latest alertas-backend:demo`. Un despliegue
   de producción no cambia la demo. Para que la demo tome código nuevo, volver a
   etiquetar y `sudo docker compose up -d` en `~/alertas-demo`.
3. Un bloque en `~/alertas/deploy/Caddyfile` del servidor, agregado al final y
   sin versionar (como el de `theo`):

   ```
   demo.152-67-46-104.sslip.io {
   	encode zstd gzip
   	reverse_proxy demo-backend:3000
   }
   ```

   y `sudo docker exec alertas-beta-caddy-1 caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile`.
   El `Caddyfile` anterior quedó en `Caddyfile.antes-de-demo-*`.

`demo-backend` se une a la red de producción solo para que su Caddy lo alcance.
Por eso los servicios se llaman `demo-…`: con los nombres de producción, el Caddy
podría mandarle pedidos de producción a la demo.

## Apagarla después de la exposición

```bash
ssh oracle 'cd ~/alertas-demo && sudo docker compose down -v'
```

Borra la base de la demo. Después, quitar el bloque `demo.…` del `Caddyfile` del
servidor y recargar Caddy como arriba. Mientras siga prendida, cualquiera que
conozca la dirección puede entrar con las cuentas `@demo.bo`: la contraseña está
en el repositorio. No hay datos reales, pero conviene no dejarla meses.
