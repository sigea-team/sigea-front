import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import InformesPage from './InformesPage';
import { crearCatalogosMock, crearInformesApiMock } from '../features/informes/mocks/informesMock';

export default {
  title: 'Pages/InformesPage',
  component: InformesPage,
  tags: ['autodocs'],
  parameters: { layout: 'fullscreen' },
  args: { catalogos: crearCatalogosMock({ ms: 20 }), descargar: () => {} },
};

/** Elige el tipo y el evento y genera el informe (la vista previa aparece con la tabla). */
async function generar(canvas, tipo, eventoId) {
  await userEvent.click(await canvas.findByRole('radio', { name: tipo }));
  if (eventoId) {
    await waitFor(() => expect(canvas.getByRole('combobox', { name: 'Evento' }).querySelector(`option[value="${eventoId}"]`)).toBeTruthy());
    await userEvent.selectOptions(canvas.getByRole('combobox', { name: 'Evento' }), String(eventoId));
  }
  await userEvent.click(canvas.getByRole('button', { name: /Generar informe/ }));
}

/**
 * Criterios 1 y 3: generar con filtros, ver la vista previa y exportar a PDF y Excel. Si después se cambian los
 * filtros, la exportación queda desactivada hasta generar de nuevo.
 */
export const Normal = {
  args: { api: crearInformesApiMock({ ms: 20 }), descargar: fn() },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await generar(canvas, /^Gastos ejecutados/, 7);
    await expect(await canvas.findByRole('table')).toBeInTheDocument();
    await expect(canvas.getByText('Total (todos los registros)')).toBeInTheDocument();

    await userEvent.click(canvas.getByRole('button', { name: 'PDF' }));
    await waitFor(() => expect(args.descargar).toHaveBeenCalledTimes(1));
    await expect(args.descargar.mock.calls[0][1]).toMatch(/\.pdf$/);
    await userEvent.click(canvas.getByRole('button', { name: 'Excel' }));
    await waitFor(() => expect(args.descargar).toHaveBeenCalledTimes(2));
    await expect(args.descargar.mock.calls[1][1]).toMatch(/\.xlsx$/);

    await userEvent.selectOptions(canvas.getByRole('combobox', { name: 'Evento' }), 'todos');
    await expect(canvas.getByText(/Cambió los filtros/)).toBeInTheDocument();
    await expect(canvas.getByRole('button', { name: 'PDF' })).toBeDisabled();
    await userEvent.click(canvas.getByRole('button', { name: /Generar informe/ }));
    await waitFor(() => expect(canvas.getByRole('button', { name: 'PDF' })).not.toBeDisabled());
  },
};

/** Criterio 2: los filtros no arrojan resultados; se muestra el aviso y no se ofrece exportar. */
export const SinDatos = {
  args: { api: crearInformesApiMock({ ms: 20 }), descargar: fn() },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await generar(canvas, /^Gastos ejecutados/, 8);
    await expect(await canvas.findByText('No hay datos para estos filtros')).toBeInTheDocument();
    await expect(canvas.queryByRole('button', { name: 'PDF' })).toBeNull();
    await expect(canvas.queryByRole('table')).toBeNull();
  },
};

/** Criterio 4: la primera exportación falla por un problema técnico y «Reintentar» la completa. */
export const ExportacionFalla = {
  args: { api: crearInformesApiMock({ ms: 20, fallosExportacion: 1 }), descargar: fn() },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await generar(canvas, /^Gastos ejecutados/, 7);
    await canvas.findByRole('table');
    await userEvent.click(canvas.getByRole('button', { name: 'PDF' }));
    const alerta = await canvas.findByRole('alert');
    await expect(alerta).toHaveTextContent('No se pudo exportar a PDF');
    await expect(args.descargar).not.toHaveBeenCalled();
    await userEvent.click(canvas.getByRole('button', { name: 'Reintentar PDF' }));
    await waitFor(() => expect(args.descargar).toHaveBeenCalledTimes(1));
    await expect(canvas.queryByRole('alert')).toBeNull();
  },
};

/** Validación en el navegador: sin tipo y con el rango de fechas invertido no se llama al backend. */
export const Validaciones = {
  args: { api: crearInformesApiMock({ ms: 20 }) },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: /Generar informe/ }));
    await expect(canvas.getByText('Seleccione el tipo de información del informe.')).toBeInTheDocument();
    await userEvent.click(canvas.getByRole('radio', { name: /^Gastos ejecutados/ }));
    await userEvent.type(canvas.getByLabelText('Fecha desde'), '2026-12-01');
    await userEvent.type(canvas.getByLabelText('Fecha hasta'), '2026-11-01');
    await userEvent.click(canvas.getByRole('button', { name: /Generar informe/ }));
    await expect(canvas.getByText('La fecha inicial no puede ser posterior a la fecha final.')).toBeInTheDocument();
    await expect(canvas.queryByRole('table')).toBeNull();
  },
};

/** Llega desde el dashboard de indicadores con el tipo y el evento ya elegidos. */
export const DesdeDashboard = {
  args: { api: crearInformesApiMock({ ms: 20 }), parametrosIniciales: { tipo: 'INDICADORES', eventoId: 7 } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByRole('radio', { name: /^Indicadores por evento/ })).toBeChecked();
    await waitFor(() => expect(canvas.getByRole('combobox', { name: 'Evento' })).toHaveValue('7'));
  },
};

/** Más de 50 registros: vista previa paginada. */
export const MuchosRegistros = {
  args: { api: crearInformesApiMock({ ms: 20, muchos: true }) },
};

/** Una de las listas del formulario no cargó: aviso de carga parcial; el informe se genera igual con «Todos». */
export const ListasIncompletas = {
  args: { api: crearInformesApiMock({ ms: 20 }), catalogos: crearCatalogosMock({ ms: 20, fallan: ['eventos'] }) },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText(/No se pudo cargar la lista de eventos/)).toBeInTheDocument();
    await generar(canvas, /^Gastos ejecutados/);
    await expect(await canvas.findByRole('table')).toBeInTheDocument();
  },
};

/** El informe supera el máximo de registros (422): se pide acotar los filtros. */
export const DemasiadoGrande = {
  args: { api: crearInformesApiMock({ ms: 20, demasiadoGrande: true }) },
};

/** No se pudo cargar el catálogo de tipos (sin conexión): «Reintentar». */
export const SinConexion = {
  args: { api: crearInformesApiMock({ ms: 20, catalogoFalla: true }) },
};

/** La cuenta no tiene REPORTES_VER, EVENTOS_EDITAR ni es administrador (403). */
export const SinPermiso = {
  args: { api: crearInformesApiMock({ ms: 20, prohibido: true }) },
};
