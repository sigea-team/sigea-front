import { httpClient } from './httpClient';
import { leerTexto, nombreArchivoDeCabecera } from '../features/informes/informeUtils';
import { nombrePdfMemoria } from '../features/memoria/memoriaUtils';

/**
 * @file memoriaHistoricaService.js
 * @description Cliente de la API de la memoria histórica de los eventos (HU-28: RF55, CU-32). Usa el `httpClient`
 * compartido, que agrega el token JWT.
 * - Cierre formal: /api/v1/eventos/{eventoId}/memoria-historica (revisión previa, cierre y consulta).
 * - Listado: /api/v1/memoria-historica.
 * - Eliminación con autorización especial: /api/v1/eventos/{eventoId}/memoria-historica/eliminacion.
 * - Documento PDF (RF53): /api/v1/eventos/{eventoId}/memoria-historica/pdf.
 * @module api/memoriaHistoricaService
 */

const base = (eventoId) => `/eventos/${eventoId}/memoria-historica`;

/**
 * Revisión previa al cierre formal: si ya está en la memoria, si se puede cerrar y los procesos pendientes
 * (CU-32, flujo alterno).
 * Endpoint: GET /api/v1/eventos/{eventoId}/memoria-historica/cierre
 * @param {number} eventoId
 * @returns {Promise<{ eventoId: number, nombre: string, estado: string, fechaFin: string, consolidada: boolean,
 *   fechaConsolidacion: string|null, puedeCerrarse: boolean, motivoNoCerrable: string|null,
 *   pendientes: Array<{ codigo: string, cantidad: number, descripcion: string }> }>}
 */
export async function revisarCierre(eventoId) {
  const { data } = await httpClient.get(`${base(eventoId)}/cierre`);
  return data;
}

/**
 * Cierra formalmente el evento y consolida su memoria histórica (Criterio 1). Desde ese momento la información del
 * evento es solo de consulta.
 * - 409 CIERRE_CON_PENDIENTES con `pendientes` si hay procesos pendientes y no se confirmó.
 * - 409 EVENTO_NO_FINALIZADO o MEMORIA_YA_CONSOLIDADA.
 * Endpoint: POST /api/v1/eventos/{eventoId}/memoria-historica
 * @param {number} eventoId
 * @param {{ confirmarPendientes?: boolean, resumen?: string|null }} solicitud
 * @returns {Promise<Object>} La memoria consolidada.
 */
export async function cerrarFormalmente(eventoId, solicitud) {
  const { data } = await httpClient.post(base(eventoId), solicitud);
  return data;
}

/**
 * Memoria histórica de un evento, solo consulta (Criterio 2). 404 MEMORIA_NO_ENCONTRADA si no se ha cerrado
 * formalmente.
 * Endpoint: GET /api/v1/eventos/{eventoId}/memoria-historica
 * @param {number} eventoId
 * @returns {Promise<Object>} Incluye `contenido` (objeto con la información consolidada) e `indicadores`.
 */
export async function obtenerMemoria(eventoId) {
  const { data } = await httpClient.get(base(eventoId));
  return data;
}

/**
 * Documento PDF de la memoria histórica (RF53): la información consolidada en el cierre formal. Se pide como `blob`
 * porque el endpoint exige el token. Si falla, axios entrega el cuerpo del error también como Blob: se convierte a
 * JSON para leer `codigo` y `message` (por ejemplo 404 MEMORIA_NO_ENCONTRADA).
 * Endpoint: GET /api/v1/eventos/{eventoId}/memoria-historica/pdf
 * @param {number} eventoId
 * @param {string} [nombreEvento] - Para el nombre de respaldo si no llega `Content-Disposition`.
 * @returns {Promise<{ archivo: Blob, nombre: string }>}
 */
export async function descargarPdf(eventoId, nombreEvento) {
  try {
    const respuesta = await httpClient.get(`${base(eventoId)}/pdf`, {
      responseType: 'blob',
      // Un evento con muchos participantes puede tardar más que las demás peticiones.
      timeout: 120000,
    });
    const archivo = respuesta.data;
    if (!archivo || (typeof archivo.size === 'number' && archivo.size === 0)) {
      const err = new Error('El servidor devolvió un archivo vacío.');
      err.response = { status: 500, data: { message: 'El servidor devolvió un PDF vacío. Intenta de nuevo.' } };
      throw err;
    }
    const nombre = nombreArchivoDeCabecera(respuesta.headers?.['content-disposition'], nombrePdfMemoria(nombreEvento));
    return { archivo, nombre };
  } catch (err) {
    const datos = err?.response?.data;
    if (datos && typeof Blob !== 'undefined' && datos instanceof Blob) {
      try {
        err.response.data = JSON.parse(await leerTexto(datos));
      } catch {
        // Cuerpo vacío o que no es JSON: se interpreta solo por el código HTTP.
        err.response.data = {};
      }
    }
    throw err;
  }
}

/**
 * Eventos de la memoria histórica, del más reciente al más antiguo, con sus indicadores principales.
 * Endpoint: GET /api/v1/memoria-historica?semestre=&familiaEventoId=&texto=
 * @param {{ semestre?: string, familiaEventoId?: number, texto?: string }} [filtros]
 * @returns {Promise<Array<Object>>}
 */
export async function listarMemorias(filtros = {}) {
  const params = {};
  if (filtros.semestre) params.semestre = filtros.semestre;
  if (filtros.familiaEventoId) params.familiaEventoId = filtros.familiaEventoId;
  if (filtros.texto) params.texto = filtros.texto;
  const { data } = await httpClient.get('/memoria-historica', { params });
  return Array.isArray(data) ? data : [];
}

/**
 * Elimina un evento de la memoria histórica con autorización especial (Criterio 3). Exige el permiso
 * MEMORIA_HISTORICA_ELIMINAR, el nombre exacto del evento y un motivo; queda en la auditoría.
 * - 400 CONFIRMACION_INVALIDA si el nombre no coincide; 409 ELIMINACION_NO_PERMITIDA.
 * Endpoint: POST /api/v1/eventos/{eventoId}/memoria-historica/eliminacion
 * @param {number} eventoId
 * @param {{ nombreEvento: string, motivo: string }} solicitud
 */
export async function eliminarConAutorizacion(eventoId, solicitud) {
  const { data } = await httpClient.post(`${base(eventoId)}/eliminacion`, solicitud);
  return data;
}

export const memoriaHistoricaService = {
  revisarCierre,
  cerrarFormalmente,
  obtenerMemoria,
  descargarPdf,
  listarMemorias,
  eliminarConAutorizacion,
};
