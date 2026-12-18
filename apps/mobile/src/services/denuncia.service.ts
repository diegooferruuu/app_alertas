import { apiClient } from './api';

/**
 * Cuánto respaldo tiene el caso: si ya se firmó la declaración y se difunde.
 * Hubo un tercero, CORROBORADA, con el caso de la FELCC; se quitó porque ese
 * número no es público y el sistema no podía comprobarlo.
 */
export type NivelConfianza = 'REGISTRADA' | 'PROVISIONAL';

/** Si la denuncia sigue viva, y por qué dejó de estarlo. */
export type EstadoDenuncia = 'ACTIVA' | 'CADUCADA' | 'INVALIDADA' | 'CERRADA';

export interface Denuncia {
  id: string;
  /**
   * Si la firmó quien está usando la aplicación.
   *
   * El servidor no envía el identificador de quien denunció, ni siquiera al
   * propio autor: era el primer eslabón para llegar desde una denuncia hasta la
   * ficha de quien la puso. Lo único que hacía falta de aquel campo era esto.
   */
  es_mia: boolean;
  nombre_persona_buscada: string | null;
  /**
   * Relato libre. Retirado del formulario: solo lo traen las denuncias
   * anteriores al desglose en campos cerrados.
   */
  description: string | null;
  fecha_nacimiento: string | null;
  sexo: string | null;
  estatura_rango: string | null;
  contextura: string | null;
  color_piel: string | null;
  color_cabello: string | null;
  color_ojos: string | null;
  senas_particulares: string[] | null;
  ultimo_avistamiento_en: string | null;
  prenda_superior: string | null;
  color_prenda_superior: string | null;
  prenda_inferior: string | null;
  color_prenda_inferior: string | null;
  calzado: string | null;
  circunstancia: string | null;
  condicion_relevante: string[] | null;
  latitude: number;
  longitude: number;
  /**
   * Solo llega en el detalle de una denuncia.
   *
   * Las consultas de listado y de cercanía no traen el contenido de las
   * imágenes: son la ruta crítica del sistema y no pueden arrastrar cientos de
   * kilobytes por fila.
   */
  fotografias?: Array<{ id: string; contenido: string }>;
  /**
   * Si quien la presentó autorizó difundir la foto de la persona buscada, que
   * es menor de edad. Falso en la de un adulto. Ver `utils/minoria-edad`.
   */
  fotografia_menor_autorizada: boolean;
  /**
   * Si la foto y el relato se ocultaron tras un reporte de contenido. A quien
   * no la presentó, el servidor ya no se los manda; a quien la presentó, sí.
   */
  contenido_oculto?: boolean;
  nivel_confianza: NivelConfianza;
  estado: EstadoDenuncia;
  radio_actual_m: number | null;
  expira_en: string | null;
  /** Cuántas veces la prolongó quien la presentó. */
  prolongaciones: number;
  /** Cuándo la dio por terminada quien la presentó: «La encontramos». */
  cerrada_en: string | null;
  created_at: string;
  distance_meters?: number;
}

/**
 * Por qué se reporta el contenido de una alerta. No hay «es falsa»: eso solo
 * puede declararlo la persona reportada, desde «Alertas sobre mí».
 */
export type MotivoDeReporte =
  | 'imagen_inapropiada'
  | 'contenido_ofensivo'
  | 'no_es_una_desaparicion'
  | 'menor_sin_autorizacion'
  | 'otro';

/**
 * Lo que se envía al crear una denuncia.
 *
 * No existe aquí ningún campo de texto libre salvo el nombre de la persona
 * buscada, ni ningún campo referido a un tercero. El servidor rechaza con 400
 * cualquier propiedad que no esté en esta lista, así que añadir una aquí sin
 * añadirla allá no abre ninguna puerta: la cierra el servidor.
 */
export interface CreateDenunciaPayload {
  nombre_persona_buscada: string;
  /** Documento de la persona buscada. El servidor solo guarda su hash. */
  ci_persona_buscada: string;
  /** Solo si el carnet lo tiene: `1K` en `12345678-1K`. */
  ci_complemento_persona_buscada?: string;
  fecha_nacimiento: string;
  sexo: string;
  estatura_rango: string;
  contextura: string;
  color_piel: string;
  color_cabello: string;
  color_ojos: string;
  senas_particulares?: string[];
  ultimo_avistamiento_en: string;
  prenda_superior: string;
  color_prenda_superior: string;
  prenda_inferior: string;
  color_prenda_inferior: string;
  calzado?: string;
  circunstancia: string;
  condicion_relevante?: string[];
  latitude: number;
  longitude: number;
  /**
   * Obligatoria para un adulto. La de un menor, solo con
   * `fotografia_menor_autorizada`, y entonces también obligatoria. Ver
   * `utils/minoria-edad`; el servidor impone la misma regla.
   */
  fotografia_base64?: string;
  /** «Difundir su fotografía», si la persona buscada es menor. Ausente es no. */
  fotografia_menor_autorizada?: boolean;
}

/**
 * Cómo se le explica a una persona el estado de su denuncia.
 *
 * Una denuncia caducada conserva su nivel de confianza —es el registro de hasta
 * dónde se difundió—, así que mostrar el nivel a secas diría «Difundida» sobre
 * una alerta que ya no se está difundiendo. Cuando el estado no es ACTIVA, manda
 * el estado.
 */
export const ESTADO_META: Record<
  Exclude<EstadoDenuncia, 'ACTIVA'>,
  { label: string; desc: string; color: string }
> = {
  CADUCADA: {
    label: 'Alerta vencida',
    // Lo leen también quienes no la presentaron: no se le habla al autor.
    desc: 'Venció su plazo. Sigue registrada, y quien la presentó puede prolongarla unas veces más.',
    color: '#8E8E93',
  },
  INVALIDADA: {
    label: 'Alerta retirada',
    desc: 'La persona reportada cerró esta alerta.',
    color: '#B32C24',
  },
  CERRADA: {
    label: 'Caso cerrado',
    // Solo la ven quien la presentó y la persona reportada: para los demás,
    // una cerrada ya no existe.
    desc: 'Quien la presentó informó que la persona apareció.',
    color: '#0E7247',
  },
};

/** Cómo se le explica a una persona el nivel de confianza de su denuncia. */
export const NIVEL_META: Record<
  NivelConfianza,
  { label: string; desc: string; color: string }
> = {
  REGISTRADA: {
    label: 'Registrada',
    desc: 'Todavía no se difunde. Firma la declaración para que se alerte a la zona.',
    color: '#8E8E93',
  },
  PROVISIONAL: {
    label: 'Difundida',
    desc: 'Se alertó a la zona cercana, y sigue a la vista en el mapa hasta que venza.',
    color: '#FF9500',
  },
};

/**
 * Corrección de una denuncia sin declarar. Mismos campos cerrados que al crear,
 * todos opcionales. Sin `description`: el relato libre se retiró, y admitirlo al
 * editar dejaría abierta la puerta que se cerró al crear.
 */
export interface UpdateDenunciaPayload {
  nombre_persona_buscada?: string;
  fecha_nacimiento?: string;
  sexo?: string;
  estatura_rango?: string;
  contextura?: string;
  color_piel?: string;
  color_cabello?: string;
  color_ojos?: string;
  senas_particulares?: string[];
  ultimo_avistamiento_en?: string;
  prenda_superior?: string;
  color_prenda_superior?: string;
  prenda_inferior?: string;
  color_prenda_inferior?: string;
  calzado?: string;
  circunstancia?: string;
  condicion_relevante?: string[];
  fotografia_base64?: string;
  /** Desactivarla borra la foto del menor; activarla exige que haya una. */
  fotografia_menor_autorizada?: boolean;
}

class DenunciaService {
  async create(payload: CreateDenunciaPayload): Promise<Denuncia> {
    const response = await apiClient.post<Denuncia>('/denuncias', payload);
    return response.data;
  }

  async getNearby(lat: number, lng: number, radius = 5000): Promise<Denuncia[]> {
    const response = await apiClient.get<Denuncia[]>('/denuncias/cercanas', {
      params: { lat, lng, radius },
    });
    return response.data;
  }

  async getRecent(): Promise<Denuncia[]> {
    const response = await apiClient.get<Denuncia[]>('/denuncias');
    return response.data;
  }

  async getOne(id: string): Promise<Denuncia> {
    const response = await apiClient.get<Denuncia>(`/denuncias/${id}`);
    return response.data;
  }

  async getMine(): Promise<Denuncia[]> {
    const response = await apiClient.get<Denuncia[]>('/denuncias/mias');
    return response.data;
  }

  async update(id: string, payload: UpdateDenunciaPayload): Promise<Denuncia> {
    const response = await apiClient.patch<Denuncia>(`/denuncias/${id}`, payload);
    return response.data;
  }

  /**
   * «La encontramos»: da el caso por terminado. La alerta deja de difundirse y
   * no se puede reactivar. La persona reportada conserva su derecho a
   * declararla falsa.
   */
  async darPorEncontrada(id: string): Promise<Denuncia & { mensaje: string }> {
    const response = await apiClient.post<Denuncia & { mensaje: string }>(
      `/denuncias/${id}/encontrada`,
    );
    return response.data;
  }

  /**
   * Retira la foto de un menor cuya difusión se autorizó: deja de verse y se
   * borra. Se puede siempre, también después de firmar.
   */
  async retirarFotografia(id: string): Promise<Denuncia & { mensaje: string }> {
    const response = await apiClient.post<Denuncia & { mensaje: string }>(
      `/denuncias/${id}/retirar-fotografia`,
    );
    return response.data;
  }

  /**
   * «Reportar contenido»: avisa a quien opera el sistema, que decide si ocultar
   * la foto. No oculta ni detiene nada por sí solo.
   */
  async reportarContenido(
    id: string,
    motivo: MotivoDeReporte,
    detalle?: string,
  ): Promise<{ mensaje: string }> {
    const response = await apiClient.post<{ mensaje: string }>(`/denuncias/${id}/reportes`, {
      motivo,
      ...(detalle?.trim() ? { detalle: detalle.trim() } : {}),
    });
    return response.data;
  }

  // No hay método para eliminar: el servidor no expone esa operación. Una
  // denuncia queda atribuida a quien la firmó y no se puede hacer desaparecer.
}

export default new DenunciaService();

/** Primera fotografía de una denuncia, si el detalle la trajo. */
export const primeraFotografia = (denuncia: Denuncia): string | null =>
  denuncia.fotografias?.[0]?.contenido ?? null;

/**
 * Qué mostrarle a una persona sobre su denuncia: el estado cuando dejó de estar
 * activa, y el nivel de confianza mientras siga en curso.
 */
export const situacionDe = (
  denuncia: Pick<Denuncia, 'estado' | 'nivel_confianza'>,
): { label: string; desc: string; color: string } =>
  denuncia.estado === 'ACTIVA'
    ? NIVEL_META[denuncia.nivel_confianza]
    : ESTADO_META[denuncia.estado];

/**
 * Presentación de una denuncia en la interfaz. El sistema atiende un único tipo
 * de caso, así que no hay categorías que distinguir.
 */
export const DENUNCIA_META = {
  label: 'Desaparición',
  icon: 'search',
  color: '#FF3B30',
};

/** Texto legal vigente de la declaración jurada. */
export interface TextoLegal {
  version_id: string;
  version: string;
  texto: string;
  hash_texto: string;
}

export interface Vinculo {
  valor: string;
  etiqueta: string;
  /**
   * Si puede autorizar la foto de un menor: madre, padre o tutor legal. Lo dice
   * el servidor, que es quien lo comprueba al firmar.
   */
  representa_al_menor: boolean;
}

export interface FirmarPayload {
  version_texto_legal_id: string;
  vinculo_declarado: string;
  nombre_escrito: string;
  device_id?: string;
  /** La firma del teléfono: obligatoria. Ver `firma-dispositivo.ts`. */
  clave_dispositivo_id: string;
  firma_dispositivo: string;
}

export interface ResultadoFirma {
  firmada: true;
  nivel_confianza: NivelConfianza;
}

export interface ProlongarPayload {
  /** La versión del texto legal que se mostró al prolongar. */
  version_texto_legal_id: string;
  /** La firma del teléfono sobre la prolongación. Ver `firma-dispositivo.ts`. */
  clave_dispositivo_id: string;
  firma_dispositivo: string;
}

export interface ResultadoProlongacion {
  expira_en: string;
  prolongaciones: number;
  prolongaciones_restantes: number;
}

/**
 * Veces que se puede prolongar una alerta. Lo impone el servidor, que rechaza
 * la que pase el tope; aquí solo sirve para decir cuántas quedan.
 */
export const MAX_PROLONGACIONES = 3;

class DeclaracionService {
  async textoLegal(): Promise<TextoLegal> {
    const response = await apiClient.get<TextoLegal>('/declaraciones/texto-legal');
    return response.data;
  }

  /**
   * Los vínculos los sirve el servidor.
   *
   * Mantener aquí una copia de la lista permitiría que se desincronizara y que
   * la app ofreciera un valor que el servidor rechaza.
   */
  async vinculos(): Promise<Vinculo[]> {
    const response = await apiClient.get<Vinculo[]>('/declaraciones/vinculos');
    return response.data;
  }

  /** El hash del contenido que el teléfono va a firmar. */
  async contenidoAFirmar(denunciaId: string): Promise<{ hash_contenido_denuncia: string }> {
    const response = await apiClient.get<{ hash_contenido_denuncia: string }>(
      `/declaraciones/denuncias/${denunciaId}/contenido`,
    );
    return response.data;
  }

  /** Registra la clave pública del teléfono. Idempotente: se llama antes de cada firma. */
  async registrarClave(clavePublica: string): Promise<{ id: string }> {
    const response = await apiClient.post<{ id: string }>('/declaraciones/claves', {
      clave_publica: clavePublica,
    });
    return response.data;
  }

  async firmar(denunciaId: string, payload: FirmarPayload): Promise<ResultadoFirma> {
    const response = await apiClient.post<ResultadoFirma>(
      `/declaraciones/denuncias/${denunciaId}/firmar`,
      payload,
    );
    return response.data;
  }

  /**
   * Mantiene la alerta a la vista otro plazo, contado desde ahora, sin
   * notificar a nadie. También devuelve al mapa una alerta vencida. Firmado con
   * el teléfono: es afirmar de nuevo que la persona sigue sin aparecer.
   */
  async prolongar(
    denunciaId: string,
    payload: ProlongarPayload,
  ): Promise<ResultadoProlongacion> {
    const response = await apiClient.post<ResultadoProlongacion>(
      `/declaraciones/denuncias/${denunciaId}/prolongar`,
      payload,
    );
    return response.data;
  }
}

export const declaracionService = new DeclaracionService();
