import { create } from 'zustand';
import authService, {
  DatosDeRegistro,
  LoginResponse,
  User,
} from '../services/auth.service';
import { storage } from '../utils/storage';
import { avisoDeFallo } from '../utils/fallos-de-conexion';

/**
 * Datos del carnet que la persona declara. Ya no incluye el nombre: se declaró,
 * desglosado, al crear la cuenta, y es el de la cuenta el que el servidor
 * contrasta contra el carnet.
 */
interface PersonalData {
  ci_number: string;
  /** Solo si el carnet lo tiene: `1K` en `12345678-1K`. */
  ci_complemento?: string;
  birth_place: string;
  birth_date: string;
}

interface VerificationDraft {
  personalData: PersonalData | null;
  idFrontBase64: string | null;
  idBackBase64: string | null;
}

interface AuthStore {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  documentoRegistrado: boolean;
  verificationDraft: VerificationDraft;

  login: (email: string, password: string) => Promise<void>;
  register: (datos: DatosDeRegistro) => Promise<void>;
  logout: () => Promise<void>;
  eliminarCuenta: (password: string) => Promise<string>;
  extraerDatosDocumento: (
    frontBase64: string,
    backBase64: string,
    senal?: AbortSignal,
  ) => Promise<void>;
  /** Devuelve cuántas denuncias activas identifican a esta persona (H4.4). */
  registrarDocumento: (selfieBase64: string, senal?: AbortSignal) => Promise<ResultadoDelRegistro>;
  getProfile: () => Promise<void>;
  restaurarSesion: () => Promise<void>;
  setError: (error: string | null) => void;
  setPersonalData: (data: PersonalData) => void;
}

/** Lo que la pantalla de la selfie necesita saber del registro del documento. */
export interface ResultadoDelRegistro {
  denunciasQueTeIdentifican: number;
  cuentaRecuperada: boolean;
  mensaje: string;
}

export const useAuthStore = create<AuthStore>((set, get) => ({
  user: null,
  isAuthenticated: false,
  isLoading: false,
  error: null,
  documentoRegistrado: false,
  verificationDraft: {
    personalData: null,
    idFrontBase64: null,
    idBackBase64: null,
  },

  setPersonalData: (data: PersonalData) => {
    set((state) => ({
      verificationDraft: { ...state.verificationDraft, personalData: data },
    }));
  },

  extraerDatosDocumento: async (frontBase64: string, backBase64: string, senal?: AbortSignal) => {
    set({ isLoading: true, error: null });
    try {
      const { personalData } = get().verificationDraft;
      if (!personalData) {
        throw new Error('Faltan los datos personales. Reinicia el proceso.');
      }

      // Valida la calidad/coincidencia del carnet contra el OCR del backend
      await authService.extraerDatosDocumento(
        {
          id_front_base64: frontBase64,
          id_back_base64: backBase64,
          personal_data: {
            ci_number: personalData.ci_number,
            ci_complemento: personalData.ci_complemento,
            birth_place: personalData.birth_place,
            birth_date: personalData.birth_date,
          },
        },
        senal,
      );

      // Solo si pasó la validación, guardamos las fotos para el paso final
      set((state) => ({
        verificationDraft: {
          ...state.verificationDraft,
          idFrontBase64: frontBase64,
          idBackBase64: backBase64,
        },
      }));
    } catch (error: any) {
      // En español y sin el texto técnico de axios; la pantalla muestra el aviso.
      set({ error: avisoDeFallo(error, 'leer_carnet')?.mensaje ?? null });
      throw error;
    } finally {
      set({ isLoading: false });
    }
  },

  login: async (email: string, password: string) => {
    set({ isLoading: true, error: null });
    try {
      const response = await authService.login(email, password);
      set({
        user: response.user as User,
        isAuthenticated: true,
        documentoRegistrado: response.user.documento_registrado,
      });
      // El login devuelve un usuario mínimo; el perfil completo trae el estado
      // de cuenta y la reputación, sin los cuales no se puede explicar por qué
      // una cuenta sancionada no puede reportar.
      await get().getProfile();
    } catch (error: any) {
      set({ error: avisoDeFallo(error, 'iniciar_sesion')?.mensaje ?? null });
      throw error;
    } finally {
      set({ isLoading: false });
    }
  },

  register: async (datos: DatosDeRegistro) => {
    set({ isLoading: true, error: null });
    try {
      const response = await authService.register(datos);
      set({
        user: response.user as User,
        isAuthenticated: true,
        documentoRegistrado: response.user.documento_registrado,
      });
      await get().getProfile();
    } catch (error: any) {
      set({ error: avisoDeFallo(error, 'crear_cuenta')?.mensaje ?? null });
      throw error;
    } finally {
      set({ isLoading: false });
    }
  },

  logout: async () => {
    set({ isLoading: true });
    try {
      await authService.logout();
      set({
        user: null,
        isAuthenticated: false,
        documentoRegistrado: false,
        error: null,
        verificationDraft: { personalData: null, idFrontBase64: null, idBackBase64: null },
      });
    } finally {
      set({ isLoading: false });
    }
  },

  eliminarCuenta: async (password: string) => {
    // Sin `isLoading` global: el error de una contraseña equivocada se muestra
    // en la propia pantalla, y la sesión sigue hasta que la eliminación sale.
    const { mensaje } = await authService.eliminarCuenta(password);
    await get().logout();
    return mensaje;
  },

  registrarDocumento: async (selfieBase64: string, senal?: AbortSignal) => {
    set({ isLoading: true, error: null });
    try {
      const { personalData, idFrontBase64, idBackBase64 } = get().verificationDraft;

      if (!personalData || !idFrontBase64 || !idBackBase64) {
        throw new Error('Datos de verificación incompletos. Reinicia el proceso.');
      }

      const resultado = await authService.registrarDocumento(
        {
          id_front_base64: idFrontBase64,
          id_back_base64: idBackBase64,
          selfie_base64: selfieBase64,
          personal_data: {
            ci_number: personalData.ci_number,
            ci_complemento: personalData.ci_complemento,
            birth_place: personalData.birth_place,
            birth_date: personalData.birth_date,
          },
        },
        senal,
      );

      set({
        documentoRegistrado: true,
        verificationDraft: { personalData: null, idFrontBase64: null, idBackBase64: null },
      });
      // Si volvió una cuenta eliminada, esta sesión ya no existe: pedir el
      // perfil daría un 401. La pantalla avisa y cierra la sesión.
      if (!resultado.cuenta_recuperada) await get().getProfile();

      return {
        denunciasQueTeIdentifican: resultado.denuncias_que_te_identifican ?? 0,
        cuentaRecuperada: Boolean(resultado.cuenta_recuperada),
        mensaje: resultado.message,
      };
    } catch (error: any) {
      set({ error: avisoDeFallo(error, 'registrar_documento')?.mensaje ?? null });
      throw error;
    } finally {
      set({ isLoading: false });
    }
  },

  getProfile: async () => {
    try {
      const profile = await authService.getProfile();
      set({
        user: profile,
        documentoRegistrado: profile.documento_registrado,
      });
    } catch (error) {
      console.error('Failed to fetch profile:', error);
    }
  },

  /**
   * Retoma, al abrir la app, la sesión que quedó guardada.
   *
   * Antes solo pedía el perfil y nunca daba la sesión por iniciada, así que cada
   * arranque llevaba a la pantalla de entrada. Y como el registro del teléfono y
   * la ubicación esperan a la sesión, quien abría la app sin volver a entrar
   * dejaba de informar dónde está: a las 72 horas dejaba de recibir alertas.
   *
   * Si el perfil no llega porque la sesión venció y no se pudo renovar, el
   * cliente ya borró las credenciales y toca entrar de nuevo.
   */
  restaurarSesion: async () => {
    if (!(await storage.getItem('accessToken'))) return;
    try {
      const profile = await authService.getProfile();
      set({
        user: profile,
        isAuthenticated: true,
        documentoRegistrado: profile.documento_registrado,
      });
    } catch (error) {
      console.error('No se pudo retomar la sesión:', error);
    }
  },

  setError: (error: string | null) => {
    set({ error });
  },
}));
