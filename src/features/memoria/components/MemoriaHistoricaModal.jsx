import { useEffect, useState } from 'react';
import { Archive, FileDown, RotateCw } from 'lucide-react';
import ModalShell from '../../eventos/components/ModalShell';
import Button from '../../../components/ui/Button';
import MemoriaHistoricaDetalle from './MemoriaHistoricaDetalle';
import { memoriaHistoricaService } from '../../../api/memoriaHistoricaService';
import { interpretarErrorMemoria } from '../memoriaUtils';
import { descargarBlob } from '../../certificados/certificadoUtils';

/**
 * @file MemoriaHistoricaModal.jsx
 * @description Consulta de la memoria histórica de un evento (HU-28, Criterio 2). Carga la memoria consolidada y la
 * muestra solo para consulta. Se abre desde Eventos (menú «Más») y desde la página Memoria histórica. «Descargar PDF»
 * baja el documento de la memoria (RF53) generado por el backend.
 * @module features/memoria/components/MemoriaHistoricaModal
 */

/**
 * @param {Object} props
 * @param {{ id: number, nombre: string }} props.evento
 * @param {typeof memoriaHistoricaService} [props.api]
 * @param {function(): void} props.onClose
 * @param {function(): void} [props.onEliminar] - Si se da, muestra «Eliminar con autorización especial».
 * @param {function(Blob, string): void} [props.descargar] - Por defecto descarga el archivo en el navegador.
 */
export default function MemoriaHistoricaModal({
  evento,
  api = memoriaHistoricaService,
  onClose,
  onEliminar,
  descargar = descargarBlob,
}) {
  const [memoria, setMemoria] = useState(null);
  const [error, setError] = useState(null);
  const [version, setVersion] = useState(0);
  const [descargando, setDescargando] = useState(false);
  const [errorPdf, setErrorPdf] = useState(null);

  const descargarPdf = async () => {
    setDescargando(true);
    setErrorPdf(null);
    try {
      const { archivo, nombre } = await api.descargarPdf(evento.id, memoria?.nombre || evento.nombre);
      descargar(archivo, nombre);
    } catch (err) {
      setErrorPdf(interpretarErrorMemoria(err));
    } finally {
      setDescargando(false);
    }
  };

  useEffect(() => {
    let activo = true;
    api
      .obtenerMemoria(evento.id)
      .then((datos) => {
        if (!activo) return;
        setMemoria(datos);
        setError(null);
      })
      .catch((err) => {
        if (activo) setError(interpretarErrorMemoria(err));
      });
    return () => {
      activo = false;
    };
  }, [api, evento.id, version]);

  const reintentar = () => {
    setError(null);
    setMemoria(null);
    setVersion((v) => v + 1);
  };

  let contenido;
  if (error) {
    contenido = (
      <div className="p-4 rounded-[12px] bg-brand-100 border border-brand-600 text-brand-700 text-sm space-y-1" role="alert">
        <p className="font-semibold">{error.titulo}</p>
        <div className="flex items-center justify-between gap-4">
          <span>{error.mensaje}</span>
          {error.status !== 404 && (
            <button type="button" onClick={reintentar} className="inline-flex items-center gap-1 font-semibold underline cursor-pointer shrink-0">
              <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
              Reintentar
            </button>
          )}
        </div>
      </div>
    );
  } else if (!memoria) {
    contenido = (
      <p className="text-sm text-ink-600 py-6 text-center" role="status">
        Cargando la memoria histórica...
      </p>
    );
  } else {
    contenido = (
      <div className="space-y-4">
        {errorPdf && (
          <div className="p-3 rounded-[12px] bg-brand-100 border border-brand-600 text-brand-700 text-sm flex items-center justify-between gap-4" role="alert">
            <span>
              <span className="font-semibold">No se pudo descargar el PDF.</span> {errorPdf.mensaje}
            </span>
            <button type="button" onClick={descargarPdf} disabled={descargando} className="inline-flex items-center gap-1 font-semibold underline cursor-pointer shrink-0">
              <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
              Reintentar
            </button>
          </div>
        )}
        <MemoriaHistoricaDetalle memoria={memoria} />
      </div>
    );
  }

  return (
    <ModalShell
      titulo="Memoria histórica"
      subtitulo={evento.nombre}
      icono={Archive}
      onClose={onClose}
      ancho="max-w-5xl"
      tituloId="memoria-historica-titulo"
      pie={
        <>
          {onEliminar && memoria && (
            <Button type="button" variant="outline" onClick={onEliminar} className="h-10 px-4 text-sm mr-auto">
              Eliminar con autorización especial
            </Button>
          )}
          {memoria && (
            <Button
              type="button"
              variant="outline"
              onClick={descargarPdf}
              disabled={descargando}
              aria-busy={descargando}
              className="h-10 px-4 text-sm inline-flex items-center gap-2"
            >
              <FileDown className="w-4 h-4" aria-hidden="true" />
              {descargando ? 'Generando PDF...' : 'Descargar PDF'}
            </Button>
          )}
          <Button type="button" variant="secondary" onClick={onClose} className="h-10 px-4 text-sm">
            Cerrar
          </Button>
        </>
      }
    >
      {contenido}
    </ModalShell>
  );
}
