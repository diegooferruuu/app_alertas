import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Alert,
  ActivityIndicator,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useAuthStore } from '../../store/auth.store';
import { descartarArchivo, prepararParaEnviar } from '../../services/imagenes';
import { mostrarAviso } from '../../services/avisos-de-fallo';
import { conexionActual, useConexion } from '../../hooks/useConexion';
import { useEnvioAlServidor } from '../../hooks/useEnvioAlServidor';
import { AvisoSinConexion } from '../../components/AvisoSinConexion';
import { EsperaDelServidor } from '../../components/EsperaDelServidor';
import { avisoDeFallo, avisoSinConexion } from '../../utils/fallos-de-conexion';

const SelfieScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { registrarDocumento, logout } = useAuthStore();
  const conexion = useConexion();
  const envio = useEnvioAlServidor();
  const [selfieImage, setSelfieImage] = useState<string | null>(null);

  const takeSelfie = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(
        'Permiso requerido',
        'Necesitamos acceso a tu cámara para tomar la selfie en vivo.',
      );
      return;
    }

    // La selfie SIEMPRE se captura en vivo con la cámara (no se permite galería)
    const result = await ImagePicker.launchCameraAsync({
      cameraType: ImagePicker.CameraType.front,
      quality: 0.8,
      allowsEditing: false,
    });

    if (!result.canceled) {
      const { uri, width } = result.assets[0];
      setSelfieImage(await prepararParaEnviar(uri, width));
      // La selfie original queda en la caché de la app: se borra.
      descartarArchivo(uri);
    }
  };

  const handleRegistrar = async () => {
    if (!selfieImage) {
      Alert.alert('Selfie requerida', 'Por favor toma una selfie para continuar.');
      return;
    }

    // Sin ninguna red no se intenta: el aviso sale al instante.
    if ((await conexionActual()) === 'sin_conexion') {
      mostrarAviso(avisoSinConexion('registrar_documento'), { reintentar: handleRegistrar });
      return;
    }

    try {
      // Reintentar es seguro aunque el envío anterior haya llegado y solo se
      // perdiera la respuesta: el servidor registra el documento una sola vez.
      const resultado = await envio.enviar((senal) => registrarDocumento(selfieImage, senal));
      const meIdentifican = resultado.denunciasQueTeIdentifican;

      // El carnet ya tenía una cuenta, que la persona eliminó antes: volvió esa,
      // con su historial, y la sesión de la recién creada dejó de existir. Se
      // entra de nuevo con el mismo correo y contraseña.
      if (resultado.cuentaRecuperada) {
        Alert.alert('Recuperamos tu cuenta', resultado.mensaje, [
          { text: 'Iniciar sesión', onPress: () => logout() },
        ]);
        return;
      }

      // H4.4 — Vía de acceso para la persona reportada sin cuenta previa.
      //
      // Pudieron denunciarla antes de que existiera en el sistema. Ahora que su
      // documento quedó registrado, el servidor ya sabe cuántas denuncias la
      // identifican, y se la lleva a cerrarlas en el acto: es lo que hace
      // real el «minutos, no horas» sin depender de la notificación push.
      if (meIdentifican > 0) {
        Alert.alert(
          'Hay una alerta que te identifica',
          meIdentifican === 1
            ? 'Existe una denuncia que te identifica por tu documento. Si estás bien, o si es falsa, puedes cerrarla.'
            : `Existen ${meIdentifican} denuncias que te identifican por tu documento. Si estás bien, o si son falsas, puedes cerrarlas.`,
          [
            {
              text: 'Ver',
              onPress: () => navigation.navigate('AlertasSobreMi'),
            },
          ],
        );
        return;
      }

      // Registrado el documento, volvemos a la app principal: ya puede reportar,
      // porque sus denuncias quedan atribuidas a este documento.
      Alert.alert(
        'Documento registrado',
        'Tu documento quedó registrado. Ya puedes reportar.',
        [{ text: 'Continuar', onPress: () => navigation.navigate('MainTabs') }],
      );
    } catch (err) {
      mostrarAviso(avisoDeFallo(err, 'registrar_documento', await conexionActual()), {
        reintentar: handleRegistrar,
        iniciarSesion: logout,
      });
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Selfie</Text>
      <Text style={styles.subtitle}>
        El servidor compara esta foto con el rostro impreso en el carnet que
        fotografiaste. Si no se parecen, el documento no se registra.
      </Text>

      <AvisoSinConexion
        estado={conexion}
        detalle="Puedes tomar las fotos ahora. Para continuar vas a necesitar conexión."
      />

      <View style={styles.hints}>
        <Text style={styles.hint}>• Asegúrate de tener buena iluminación</Text>
        <Text style={styles.hint}>• Mira directamente a la cámara</Text>
        <Text style={styles.hint}>• No uses gafas ni cubras tu rostro</Text>
      </View>

      {/*
        El proyecto prohíbe decir «verificado» o «validado»: la comparación no
        autentica a nadie. Establece que quien se toma la selfie se parece a
        quien aparece impreso en el documento, que es bastante menos, y la
        pantalla no puede prometer más de lo que el sistema comprueba.
      */}
      <Text style={styles.aclaracion}>
        Tu selfie no se guarda: se compara y se descarta.
      </Text>

      {selfieImage ? (
        <View style={styles.previewContainer}>
          <Image
            source={{ uri: `data:image/jpeg;base64,${selfieImage}` }}
            style={styles.preview}
          />
          <TouchableOpacity style={styles.retakeBtn} onPress={takeSelfie}>
            <Text style={styles.retakeBtnText}>Tomar otra selfie</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <TouchableOpacity style={styles.cameraBox} onPress={takeSelfie}>
          <Text style={styles.cameraIcon}>🤳</Text>
          <Text style={styles.cameraText}>Tomar selfie</Text>
        </TouchableOpacity>
      )}

      <TouchableOpacity
        style={[styles.button, (!selfieImage || envio.enviando) && styles.buttonDisabled]}
        onPress={handleRegistrar}
        disabled={!selfieImage || envio.enviando}
      >
        {envio.enviando ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>Registrar documento</Text>
        )}
      </TouchableOpacity>

      <EsperaDelServidor
        enviando={envio.enviando}
        demorado={envio.demorado}
        queHace="Comparando tu selfie con la foto de tu carnet…"
        onCancelar={envio.cancelar}
      />

      <View style={styles.steps}>
        <View style={styles.stepDot} />
        <View style={styles.stepDot} />
        <View style={[styles.stepDot, styles.stepActive]} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 24,
    paddingTop: 32,
  },
  title: {
    fontSize: 26,
    fontWeight: 'bold',
    marginBottom: 8,
    color: '#1a1a1a',
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 20,
    lineHeight: 20,
  },
  hints: {
    backgroundColor: '#f0f7ff',
    borderRadius: 10,
    padding: 14,
    marginBottom: 24,
  },
  aclaracion: {
    fontSize: 12,
    color: '#888',
    textAlign: 'center',
    marginBottom: 16,
    lineHeight: 17,
  },
  hint: {
    fontSize: 13,
    color: '#444',
    marginBottom: 4,
    lineHeight: 20,
  },
  cameraBox: {
    height: 220,
    borderWidth: 2,
    borderColor: '#007AFF',
    borderStyle: 'dashed',
    borderRadius: 120,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f0f7ff',
    alignSelf: 'center',
    width: 220,
    marginBottom: 24,
  },
  cameraIcon: {
    fontSize: 48,
    marginBottom: 8,
  },
  cameraText: {
    color: '#007AFF',
    fontSize: 15,
    fontWeight: '600',
  },
  previewContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  preview: {
    width: 220,
    height: 220,
    borderRadius: 110,
    resizeMode: 'cover',
    borderWidth: 3,
    borderColor: '#007AFF',
  },
  retakeBtn: {
    marginTop: 12,
    paddingVertical: 6,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#007AFF',
  },
  retakeBtnText: {
    color: '#007AFF',
    fontSize: 13,
    fontWeight: '600',
  },
  button: {
    backgroundColor: '#34C759',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonDisabled: {
    backgroundColor: '#b0c4de',
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  steps: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginTop: 32,
  },
  stepDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#ddd',
  },
  stepActive: {
    backgroundColor: '#34C759',
  },
});

export { SelfieScreen };
