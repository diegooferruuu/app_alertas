import React, { useState } from 'react';
import {
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useAuth } from '../../hooks/useAuth';
import { CampoContrasena } from '../../components/CampoContrasena';
import { Formulario } from '../../components/Formulario';
import { mostrarAviso } from '../../services/avisos-de-fallo';
import { conexionActual, useConexion } from '../../hooks/useConexion';
import { AvisoSinConexion } from '../../components/AvisoSinConexion';
import { avisoDeFallo, avisoSinConexion } from '../../utils/fallos-de-conexion';

export const LoginScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { login, isLoading } = useAuth();
  const conexion = useConexion();

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Faltan datos', 'Completa el correo y la contraseña.');
      return;
    }

    if ((await conexionActual()) === 'sin_conexion') {
      mostrarAviso(avisoSinConexion('iniciar_sesion'), { reintentar: handleLogin });
      return;
    }

    try {
      // Se recorta antes de enviar. Los teclados de los teléfonos añaden un
      // espacio al aceptar una sugerencia, y el servidor respondía
      // «Credenciales inválidas» —indistinguible de una contraseña equivocada—.
      // El servidor también lo normaliza; esto evita el viaje de ida y vuelta.
      await login(email.trim(), password);
    } catch (error) {
      // Credenciales equivocadas: el mensaje del servidor, en español. Red o
      // servidor caído: un aviso que lo dice y deja reintentar.
      mostrarAviso(avisoDeFallo(error, 'iniciar_sesion', await conexionActual()), {
        reintentar: handleLogin,
      });
    }
  };

  return (
    <Formulario contentContainerStyle={styles.container}>
      <Text style={styles.title}>Alerta Temprana</Text>
      <Text style={styles.subtitle}>Iniciar sesión</Text>

      <AvisoSinConexion
        estado={conexion}
        detalle="Para iniciar sesión vas a necesitar conexión."
      />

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

      {/*
        Con ojito, igual que en el registro. No es solo comodidad: el campo
        anterior era un TextInput suelto sin declarar qué clase de contraseña
        contenía, y ahí el autorrelleno del sistema puede escribir un valor
        distinto del tecleado sin que se note. Poder ver lo escrito convierte un
        «credenciales inválidas» inexplicable en algo que se diagnostica solo.
      */}
      <CampoContrasena
        placeholder="Contraseña"
        value={password}
        onChangeText={setPassword}
        editable={!isLoading}
        clase="existente"
      />

      <TouchableOpacity
        style={[styles.button, isLoading && styles.buttonDisabled]}
        onPress={handleLogin}
        disabled={isLoading}
      >
        {isLoading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>Iniciar sesión</Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity
        onPress={() => navigation.navigate('Register')}
        disabled={isLoading}
      >
        <Text style={styles.link}>¿No tienes cuenta? Crea una</Text>
      </TouchableOpacity>
    </Formulario>
  );
};

const styles = StyleSheet.create({
  container: {
    // `flexGrow` y no `flex`: dentro de un desplazable, así ocupa al menos la
    // pantalla entera y el contenido sigue centrado.
    flexGrow: 1,
    padding: 20,
    justifyContent: 'center',
    backgroundColor: '#fff',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 10,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 18,
    marginBottom: 20,
    textAlign: 'center',
    color: '#666',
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
  button: {
    backgroundColor: '#007AFF',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 20,
  },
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
    fontSize: 14,
  },
});
