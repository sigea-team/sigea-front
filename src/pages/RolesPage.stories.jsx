import { MemoryRouter } from 'react-router-dom';
import RolesPage from './RolesPage';
import { crearRolesApiMock } from '../features/roles/mocks/rolesMock';

export default {
  title: 'Pages/RolesPage',
  component: RolesPage,
  tags: ['autodocs'],
  parameters: { layout: 'fullscreen' },
  decorators: [
    (Story) => (
      <MemoryRouter initialEntries={['/roles']}>
        <Story />
      </MemoryRouter>
    ),
  ],
};

const ADMIN = { roles: ['ADMIN'], permisos: [], modoIngreso: 'ADMINISTRADOR' };

/** Roles y usuarios servidos por una API en memoria con el mismo contrato que el backend. */
export const ConDatos = {
  render: () => <RolesPage api={crearRolesApiMock()} usuario={ADMIN} />,
};

/** Rol creado por el administrador con solo ROLES_VER y USUARIOS_VER: ve todo, sin botones de cambio. */
export const SoloLectura = {
  render: () => (
    <RolesPage
      api={crearRolesApiMock()}
      usuario={{ roles: ['AUDITOR_ROLES'], permisos: ['ROLES_VER', 'USUARIOS_VER'], modoIngreso: 'ADMINISTRADOR' }}
    />
  ),
};

/** Error del backend al cargar. */
export const ErrorDeCarga = {
  render: () => {
    const falla = () => Promise.reject({ response: { status: 500, data: { message: 'Error interno del servidor.' } } });
    const api = { ...crearRolesApiMock(), listarRoles: falla };
    return <RolesPage api={api} usuario={ADMIN} />;
  },
};
