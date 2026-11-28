import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import ExportarInforme from './ExportarInforme';
import { crearInformesApiMock } from '../mocks/informesMock';

export default {
  title: 'Informes/ExportarInforme',
  component: ExportarInforme,
  tags: ['autodocs'],
  decorators: [(Story) => <div className="p-6"><Story /></div>],
  args: {
    parametros: { tipo: 'GASTOS', eventoId: 7 },
    descargar: () => {},
  },
};

/** Criterio 3: descarga el PDF o el Excel con el nombre que da el backend. */
export const Normal = {
  args: { api: crearInformesApiMock() },
};

/** Criterio 4: la primera exportación falla por un problema técnico; «Reintentar» la completa. */
export const FallaYReintento = {
  args: { api: crearInformesApiMock({ ms: 20, fallosExportacion: 1 }), descargar: fn() },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Excel' }));
    await expect(await canvas.findByRole('alert')).toHaveTextContent('No se pudo exportar a Excel');
    await userEvent.click(canvas.getByRole('button', { name: 'Reintentar Excel' }));
    await waitFor(() => expect(args.descargar).toHaveBeenCalledTimes(1));
    await expect(args.descargar.mock.calls[0][1]).toMatch(/\.xlsx$/);
    await expect(await canvas.findByText(/Se descargó/)).toBeInTheDocument();
  },
};

/** Criterio 4: sin conexión con el servidor (también se puede reintentar). */
export const SinConexion = {
  args: { api: crearInformesApiMock({ sinConexion: true }) },
};

/** Criterio 2: los filtros no arrojan resultados (409 INFORME_SIN_DATOS, no se reintenta). */
export const SinDatos = {
  args: { api: crearInformesApiMock({ ms: 20 }), parametros: { tipo: 'GASTOS', eventoId: 8 }, descargar: fn() },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'PDF' }));
    await expect(await canvas.findByRole('alert')).toHaveTextContent('No hay datos para exportar');
    await expect(canvas.queryByRole('button', { name: /Reintentar/ })).toBeNull();
    await expect(args.descargar).not.toHaveBeenCalled();
  },
};

/** Desactivado con su motivo (por ejemplo, filtros cambiados después de generar). */
export const Deshabilitado = {
  args: {
    api: crearInformesApiMock({ ms: 20 }),
    deshabilitado: true,
    motivoDeshabilitado: 'Los filtros cambiaron: genere de nuevo el informe para exportarlo.',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('button', { name: 'PDF' })).toBeDisabled();
    await expect(canvas.getByRole('button', { name: 'Excel' })).toBeDisabled();
  },
};

/** Versión compacta del encabezado del dashboard de indicadores. */
export const Compacto = {
  args: { api: crearInformesApiMock(), compacto: true, titulo: 'Descargar indicadores', parametros: { tipo: 'INDICADORES', eventoId: 7 } },
};
