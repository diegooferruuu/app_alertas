import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Linking,
} from 'react-native';
import { useAuth } from '../../hooks/useAuth';
import { API_URL } from '../../services/api';
import { paginaPublica } from '../../utils/sitio';
import { CampoContrasena } from '../../components/CampoContrasena';
import { Formulario } from '../../components/Formulario';
import { RequisitosContrasena } from '../../components/RequisitosContrasena';
import { estadoDeLaContrasena } from '../../utils/contrasena';
import { mostrarAviso } from '../../services/avisos-de-fallo';
import { conexionActual, useConexion } from '../../hooks/useConexion';
import { AvisoSinConexion } from '../../components/AvisoSinConexion';
import { avisoDeFallo, avisoSinConexion } from '../../utils/fallos-de-conexion';

export const RegisterScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  // El nombre se pide por partes y no como una sola línea. Un campo único admite
  // «Ana Q.» o el apellido en el lugar del nombre, y este nombre no es una
  // etiqueta: es la identidad a la que quedará atribuida una denuncia.
  const [primerNombre, setPrimerNombre] = useState('');
  const [segundoNombre, setSegundoNombre] = useState('');
  const [primerApellido, setPrimerApellido] = useState('');
  const [segundoApellido, setSegundoApellido] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [repetirPassword, setRepetirPassword] = useState('');
  const { register, isLoading } = useAuth();
  const conexion = useConexion();

  const contrasena = estadoDeLaContrasena(password, repetirPassword);

  // El borde rojo del campo, solo cuando ya hay algo escrito en la repetición:
  // marcarlo desde la primera tecla es regañar a alguien que aún está
  // escribiendo. La lista de requisitos ya dice que falta que coincidan.
  const contrasenasNoCoinciden =
    repetirPassword.length > 0 && password !== repetirPassword;

  const handleRegister = async () => {
    if (
      !primerNombre.trim() ||
      !primerApellido.trim() ||
      !segundoApellido.trim() ||
      !email ||
      !phone ||
      !password
    ) {
      Alert.alert(
        'Faltan datos',
        'Completa todos los campos. El segundo nombre es el único opcional.',
      );
      return;
    }

    // El botón ya está apagado sin esto; se comprueba igual para no depender
    // de que la pantalla lo pinte a tiempo.
    if (!contrasena.valida) return;

    if ((await conexionActual()) === 'sin_conexion') {
      mostrarAviso(avisoSinConexion('crear_cuenta'), { reintentar: handleRegister });
      return;
    }

    try {
      // El documento de identidad se registra después, cuando la persona vaya a
      // reportar: crear la cuenta no lo exige.
      await register({
        email: email.trim(),
        password,
        phone: phone.trim(),
        primer_nombre: primerNombre.trim(),
        // Ausente es un dato, no una cadena vacía: mucha gente no tiene segundo
        // nombre, y el servidor distingue los dos casos.
        segundo_nombre: segundoNombre.trim() || undefined,
        primer_apellido: primerApellido.trim(),
        segundo_apellido: segundoApellido.trim(),
      });
    } catch (error) {
      mostrarAviso(avisoDeFallo(error, 'crear_cuenta', await conexionActual()), {
        reintentar: handleRegister,
      });
    }
  };

  return (
    <Formulario style={styles.fondo} contentContainerStyle={styles.container}>
      <Text style={styles.title}>Crear cuenta</Text>
      <Text style={styles.subtitle}>Alerta Temprana</Text>

      <AvisoSinConexion
        estado={conexion}
        detalle="Puedes llenar tus datos ahora. Para crear la cuenta vas a necesitar conexión."
      />

      <Text style={styles.seccion}>Tu nombre</Text>
      <Text style={styles.ayuda}>
        Escríbelo como aparece en tu cédula de identidad.
      </Text>

      <TextInput
        style={styles.input}
        placeholder="Primer nombre"
        placeholderTextColor="#8a8a8a"
        value={primerNombre}
        onChangeText={setPrimerNombre}
        editable={!isLoading}
        autoCapitalize="words"
      />

      <TextInput
        style={styles.input}
        placeholder="Segundo nombre (opcional)"
        placeholderTextColor="#8a8a8a"
        value={segundoNombre}
        onChangeText={setSegundoNombre}
        editable={!isLoading}
        autoCapitalize="words"
      />

      <TextInput
        style={styles.input}
        placeholder="Primer apellido"
        placeholderTextColor="#8a8a8a"
        value={primerApellido}
        onChangeText={setPrimerApellido}
        editable={!isLoading}
        autoCapitalize="words"
      />

      <TextInput
        style={styles.input}
        placeholder="Segundo apellido"
        placeholderTextColor="#8a8a8a"
        value={segundoApellido}
        onChangeText={setSegundoApellido}
        editable={!isLoading}
        autoCapitalize="words"
      />

      <Text style={styles.seccion}>Tus datos de contacto</Text>

      <TextInput
        style={styles.input}
        placeholder="Correo electrónico"
        placeholderTextColor="#8a8a8a"
        value={email}
        onChangeText={setEmail}
        editable={!isLoading}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
      />

      <TextInput
        style={styles.input}
        placeholder="Teléfono"
        placeholderTextColor="#8a8a8a"
        value={phone}
        onChangeText={setPhone}
        editable={!isLoading}
        keyboardType="phone-pad"
      />

      <Text style={styles.seccion}>Tu contraseña</Text>

      {/* Encima de los campos y no debajo: así queda a la vista con el teclado
          abierto, que tapa todo lo que hay bajo el campo en el que se escribe. */}
      <RequisitosContrasena requisitos={contrasena.requisitos} />

      <CampoContrasena
        placeholder="Contraseña"
        value={password}
        onChangeText={setPassword}
        editable={!isLoading}
        etiquetaVisibilidad="Mostrar u ocultar la contraseña"
        clase="nueva"
      />

      <CampoContrasena
        placeholder="Repetir contraseña"
        value={repetirPassword}
        onChangeText={setRepetirPassword}
        editable={!isLoading}
        clase="nueva"
        etiquetaVisibilidad="Mostrar u ocultar la repetición de la contraseña"
        style={contrasenasNoCoinciden ? styles.inputConError : undefined}
      />


      <Text style={styles.privacidad}>
        Al crear tu cuenta aceptas la{' '}
        <Text
          style={styles.privacidadEnlace}
          accessibilityRole="link"
          onPress={() => Linking.openURL(paginaPublica(API_URL, 'privacidad'))}
        >
          política de privacidad
        </Text>
        .
      </Text>

      <TouchableOpacity
        style={[styles.button, (isLoading || !contrasena.valida) && styles.buttonDisabled]}
        onPress={handleRegister}
        disabled={isLoading || !contrasena.valida}
        accessibilityState={{ disabled: isLoading || !contrasena.valida }}
      >
        {isLoading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>Crear cuenta</Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity
        onPress={() => navigation.navigate('Login')}
        disabled={isLoading}
      >
        <Text style={styles.link}>¿Ya tienes cuenta? Inicia sesión</Text>
      </TouchableOpacity>
    </Formulario>
  );
};

const styles = StyleSheet.create({
  fondo: {
    flex: 1,
    backgroundColor: '#fff',
  },
  container: {
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 10,
    textAlign: 'center',
    marginTop: 20,
  },
  subtitle: {
    fontSize: 16,
    marginBottom: 20,
    textAlign: 'center',
    color: '#666',
  },
  seccion: {
    fontSize: 15,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
    marginTop: 6,
  },
  ayuda: {
    color: '#666',
    fontSize: 12,
    marginBottom: 12,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    padding: 12,
    marginBottom: 15,
    borderRadius: 8,
    fontSize: 16,
    color: '#1a1a1a',
  },
  inputConError: {
    borderColor: '#FF3B30',
  },
  button: {
    backgroundColor: '#007AFF',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 20,
  },
  privacidad: { fontSize: 13, color: '#666', textAlign: 'center', marginBottom: 12, lineHeight: 19 },
  privacidadEnlace: { color: '#007AFF', fontWeight: '600' },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  link: {
    color: '#007AFF',
    textAlign: 'center',
    marginTop: 15,
    marginBottom: 30,
    fontSize: 14,
  },
});
