import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

/**
 * Qué está pasando mientras se espera al servidor, debajo del botón.
 *
 * Primero dice qué se está haciendo. Si tarda más de lo normal, lo dice, culpa
 * a lo probable —la conexión— y deja de esperar a quien lo pida. Nunca hay una
 * rueda girando sin explicación ni salida.
 */
export const EsperaDelServidor: React.FC<{
  enviando: boolean;
  demorado: boolean;
  /** Lo que se hace, en gerundio: «Leyendo los datos de tu carnet…». */
  queHace: string;
  onCancelar: () => void;
}> = ({ enviando, demorado, queHace, onCancelar }) => {
  if (!enviando) return null;
  return (
    <View style={styles.contenedor} accessibilityLiveRegion="polite">
      {demorado ? (
        <>
          <Text style={styles.texto}>
            Está tardando más de lo normal. Puede ser tu conexión: seguimos intentando.
          </Text>
          <TouchableOpacity
            onPress={onCancelar}
            accessibilityRole="button"
            hitSlop={{ top: 8, bottom: 8, left: 16, right: 16 }}
          >
            <Text style={styles.cancelar}>Cancelar</Text>
          </TouchableOpacity>
        </>
      ) : (
        <Text style={styles.texto}>{queHace}</Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  contenedor: { alignItems: 'center', gap: 8, marginTop: 12 },
  texto: { fontSize: 13, lineHeight: 18, color: '#555', textAlign: 'center' },
  cancelar: { fontSize: 14, fontWeight: '600', color: '#007AFF' },
});
