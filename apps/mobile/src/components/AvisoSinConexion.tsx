import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { EstadoDeConexion } from '../utils/fallos-de-conexion';

const TITULOS: Partial<Record<EstadoDeConexion, string>> = {
  sin_conexion: 'Sin conexión a internet',
  sin_internet: 'Tu red no parece tener internet',
};

/**
 * Franja fija arriba de la pantalla mientras el teléfono no tenga conexión.
 *
 * Es un estado, no un evento: dura mientras dure, y se va sola cuando vuelve la
 * red. Por eso va en la pantalla y no en una ventana emergente, que habría que
 * cerrar y no se enteraría de que la conexión volvió. No bloquea nada: las fotos
 * se toman y los datos se escriben sin internet; hace falta al enviarlos. Cada
 * pantalla dice en `detalle` qué puede hacerse igual.
 */
export const AvisoSinConexion: React.FC<{
  estado: EstadoDeConexion;
  /** Qué se puede hacer igual y qué no, en esta pantalla. */
  detalle: string;
}> = ({ estado, detalle }) => {
  const titulo = TITULOS[estado];
  if (!titulo) return null;
  return (
    <View
      style={styles.franja}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
    >
      <Ionicons name="cloud-offline-outline" size={20} color="#8F5600" />
      <View style={styles.cuerpo}>
        <Text style={styles.titulo}>{titulo}</Text>
        <Text style={styles.detalle}>
          {estado === 'sin_internet'
            ? 'Revisa el wifi o los datos móviles antes de continuar.'
            : detalle}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  franja: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 12,
    marginBottom: 16,
    borderRadius: 10,
    backgroundColor: '#FDF6E7',
    borderWidth: 1,
    borderColor: '#F0DDB5',
  },
  cuerpo: { flex: 1, gap: 2 },
  titulo: { fontSize: 14, fontWeight: '700', color: '#5C3A00' },
  detalle: { fontSize: 13, lineHeight: 18, color: '#5C3A00' },
});
