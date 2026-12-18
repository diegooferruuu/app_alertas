import React from 'react';
import { View, Text, StyleSheet, Switch, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

/**
 * «Difundir su fotografía», en la denuncia de un menor de edad.
 *
 * Viene apagada: la foto de un menor no sale si nadie lo decide. La decide
 * quien denuncia, y al firmar la declaración tendrá que declararse su madre, su
 * padre o su tutor legal; el servidor rechaza la firma con cualquier otro
 * vínculo.
 *
 * Encenderla pide confirmar, porque lo difundido no se puede recoger: la
 * persona tiene que leer eso antes de decidir, no después. Apagarla no pide
 * nada: reducir la exposición de un menor nunca necesita una segunda pregunta.
 */
export const DifundirFotografiaMenor: React.FC<{
  autorizada: boolean;
  onChange: (autorizada: boolean) => void;
}> = ({ autorizada, onChange }) => {
  const alCambiar = (valor: boolean) => {
    if (!valor) {
      onChange(false);
      return;
    }
    Alert.alert(
      '¿Difundir su fotografía?',
      'Solo puede autorizarlo su madre, su padre o su tutor legal. Al firmar la declaración lo declararás bajo juramento.\n\n' +
        'Lo que se difunde no se puede recoger: podrás retirar la foto cuando quieras, pero no las copias que otras personas ya hayan hecho. Al cerrarse el caso, la foto se borra.',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Autorizar', onPress: () => onChange(true) },
      ],
    );
  };

  const color = autorizada ? COLOR_AUTORIZADA : COLOR_SIN_FOTO;

  return (
    <View
      style={[
        estilos.caja,
        { backgroundColor: color.fondo, borderColor: color.borde },
      ]}
    >
      <View style={estilos.fila}>
        <Ionicons
          name={autorizada ? 'image-outline' : 'shield-checkmark-outline'}
          size={20}
          color={color.texto}
        />
        <Text style={[estilos.titulo, { color: color.texto }]}>Difundir su fotografía</Text>
        <Switch
          value={autorizada}
          onValueChange={alCambiar}
          accessibilityLabel="Difundir su fotografía"
          trackColor={{ false: '#d5d5d5', true: '#7FA3F0' }}
          thumbColor={autorizada ? COLOR_AUTORIZADA.texto : '#f4f4f4'}
        />
      </View>
      <Text style={[estilos.texto, { color: color.texto }]}>
        {autorizada
          ? 'La alerta llevará su foto. Al firmar declararás ser su madre, su padre o su tutor legal. Puedes retirarla cuando quieras, y al cerrarse el caso se borra.'
          : 'Como la persona buscada es menor de edad, la alerta no lleva fotografía: se difundirá con la descripción física. Si eres su madre, su padre o su tutor legal, puedes autorizar que se difunda.'}
      </Text>
    </View>
  );
};

/** Ámbar mientras no lleva foto, como el aviso de siempre; azul cuando la lleva. */
const COLOR_SIN_FOTO = { fondo: '#FFF8EC', borde: '#F0DCB8', texto: '#8F5600' };
const COLOR_AUTORIZADA = { fondo: '#EEF3FF', borde: '#C9D7F7', texto: '#1F4FD8' };

const estilos = StyleSheet.create({
  caja: { borderWidth: 1, borderRadius: 10, padding: 14, gap: 8 },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  titulo: { flex: 1, fontSize: 15, fontWeight: '700' },
  texto: { fontSize: 14, lineHeight: 20 },
});
