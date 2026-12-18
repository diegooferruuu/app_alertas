import { Alert } from 'react-native';
import { AvisoDeFallo } from '../utils/fallos-de-conexion';

/**
 * Muestra el aviso de un envío que falló, en una ventana emergente.
 *
 * Ventana y no texto en la pantalla porque responde a algo que la persona
 * acaba de pedir y que no se hizo: tiene que enterarse aunque no esté mirando
 * el botón, y decidir qué sigue. Cuando el problema es la conexión o el
 * servidor, ofrece reintentar con las mismas fotos; cuando es el contenido
 * —el carnet no se lee, la selfie no es consistente—, reintentar igual daría
 * lo mismo, y solo se informa.
 */
export function mostrarAviso(
  aviso: AvisoDeFallo | null,
  acciones: { reintentar?: () => void; iniciarSesion?: () => void } = {},
): void {
  if (!aviso) return;

  if (aviso.reintentable && acciones.reintentar) {
    Alert.alert(aviso.titulo, aviso.mensaje, [
      { text: 'Más tarde', style: 'cancel' },
      { text: 'Reintentar', onPress: acciones.reintentar },
    ]);
    return;
  }
  if (aviso.tipo === 'sesion' && acciones.iniciarSesion) {
    Alert.alert(aviso.titulo, aviso.mensaje, [
      { text: 'Iniciar sesión', onPress: acciones.iniciarSesion },
    ]);
    return;
  }
  Alert.alert(aviso.titulo, aviso.mensaje, [{ text: 'Entendido' }]);
}
