import { describe, it, expect } from 'vitest';
import { agruparPermisosPorModulo, esRolEvaluador, validarRol, mensajeErrorApi } from './rolUtils';
import {
  esSesionGestion,
  gestionaEventos,
  puede,
  puedeAccionEvento,
  puedeEvaluar,
  tienePermiso,
  tienePermisoGestion,
  veEvaluaciones,
  veEventos,
} from '../../utils/permisos';
import { normalizarSesion } from '../../store/authStore';
import { crearRolesApiMock, PERMISOS_MOCK } from './mocks/rolesMock';

const TOKEN = 'aaa.bbb.ccc';

describe('HU-02 - rolUtils', () => {
  it('agrupa los permisos por módulo con etiqueta legible', () => {
    const grupos = agruparPermisosPorModulo(PERMISOS_MOCK);
    const evaluacion = grupos.find((g) => g.modulo === 'EVALUACION');
    expect(evaluacion.etiqueta).toBe('Evaluación de propuestas');
    expect(evaluacion.permisos.map((p) => p.codigo)).toEqual(['PROPUESTAS_EVALUAR']);
    expect(grupos.find((g) => g.modulo === 'ROLES').permisos).toHaveLength(2);
  });

  it('reconoce los roles que habilitan el perfil Evaluador', () => {
    expect(esRolEvaluador({ permisos: [{ codigo: 'PROPUESTAS_EVALUAR' }] })).toBe(true);
    expect(esRolEvaluador({ permisos: [{ codigo: 'PROPUESTAS_VER' }] })).toBe(false);
    expect(esRolEvaluador({})).toBe(false);
  });

  it('valida nombre obligatorio y longitudes', () => {
    expect(validarRol({ nombre: '  ' }).nombre).toBeDefined();
    expect(validarRol({ nombre: 'X'.repeat(51) }).nombre).toBeDefined();
    expect(validarRol({ nombre: 'EVALUADOR', descripcion: 'ok' })).toEqual({});
  });

  it('extrae el mensaje del backend o uno legible por defecto', () => {
    expect(mensajeErrorApi({ response: { status: 409, data: { message: 'Duplicado' } } }, 'x')).toBe('Duplicado');
    expect(mensajeErrorApi({ response: { status: 403, data: {} } }, 'x')).toMatch(/permiso/);
    expect(mensajeErrorApi({}, 'x')).toMatch(/servidor/);
  });
});

describe('HU-02 - acceso al perfil Evaluador', () => {
  it('la sesión conserva los permisos que envía el backend al iniciar sesión', () => {
    const sesion = normalizarSesion({ token: TOKEN, correo: 'a@b.co', roles: ['participante'], permisos: ['propuestas_evaluar'] });
    expect(sesion.usuario.permisos).toEqual(['PROPUESTAS_EVALUAR']);
    expect(normalizarSesion({ token: TOKEN, roles: [] }).usuario.permisos).toEqual([]);
  });

  it('solo puede evaluar quien tiene PROPUESTAS_EVALUAR o es administrador', () => {
    expect(puedeEvaluar({ roles: ['PARTICIPANTE'], permisos: [] })).toBe(false);
    expect(puedeEvaluar({ roles: ['PARTICIPANTE'], permisos: [], modoIngreso: 'EVALUADOR' })).toBe(false);
    expect(puedeEvaluar({ roles: ['EVALUADOR'], permisos: ['PROPUESTAS_EVALUAR'] })).toBe(true);
    expect(puedeEvaluar({ roles: ['ADMIN'], permisos: [] })).toBe(true);
    expect(tienePermiso(null, 'PROPUESTAS_EVALUAR')).toBe(false);
  });

  it('al asignar el rol evaluador el usuario obtiene el permiso (contrato del mock)', async () => {
    const api = crearRolesApiMock({ demora: 0 });
    const luis = (await api.listarUsuarios()).find((u) => u.usuarioId === 3);
    expect(luis.permisos).not.toContain('PROPUESTAS_EVALUAR');

    const actualizado = await api.actualizarRolesUsuario(3, [2, 3]);
    expect(actualizado.permisos).toContain('PROPUESTAS_EVALUAR');
    expect(actualizado.roles.map((r) => r.nombre)).toEqual(['PARTICIPANTE', 'EVALUADOR']);
  });
});

describe('HU-02 - módulos visibles según el perfil de ingreso', () => {
  const evaluador = { roles: ['PARTICIPANTE', 'EVALUADOR'], permisos: ['PROPUESTAS_EVALUAR'] };

  it('una cuenta con permiso de evaluador que entra como Asistente no ve Evaluaciones', () => {
    expect(veEvaluaciones({ ...evaluador, modoIngreso: 'ASISTENTE' })).toBe(false);
    expect(veEvaluaciones({ ...evaluador, modoIngreso: 'PONENTE' })).toBe(false);
    expect(veEventos({ ...evaluador, modoIngreso: 'ASISTENTE' })).toBe(true);
  });

  it('con el perfil Evaluador ve Evaluaciones y no ve Eventos', () => {
    expect(veEvaluaciones({ ...evaluador, modoIngreso: 'EVALUADOR' })).toBe(true);
    expect(veEventos({ ...evaluador, modoIngreso: 'EVALUADOR' })).toBe(false);
  });

  it('el perfil Evaluador sin el permiso no ve Evaluaciones; el administrador sí', () => {
    expect(veEvaluaciones({ roles: ['PARTICIPANTE'], permisos: [], modoIngreso: 'EVALUADOR' })).toBe(false);
    expect(veEvaluaciones({ roles: ['ADMIN'], permisos: [], modoIngreso: 'ADMINISTRADOR' })).toBe(true);
  });
});

describe('HU-02 - roles creados por el administrador en el perfil de gestión', () => {
  const coordinador = { roles: ['COORDINADOR'], permisos: ['EVENTOS_CREAR', 'AGENDA_GESTIONAR'] };

  it('un rol con permisos de gestión puede entrar por el perfil Administrador; uno sin ellos no', () => {
    expect(tienePermisoGestion(coordinador)).toBe(true);
    expect(tienePermisoGestion({ roles: ['ADMIN'], permisos: [] })).toBe(true);
    expect(tienePermisoGestion({ roles: ['PARTICIPANTE'], permisos: [] })).toBe(false);
    expect(tienePermisoGestion({ roles: ['EVALUADOR'], permisos: ['PROPUESTAS_EVALUAR'] })).toBe(false);
    expect(tienePermisoGestion(null)).toBe(false);
  });

  it('los permisos de solo consulta no abren el perfil de gestión', () => {
    expect(tienePermisoGestion({ roles: ['PARTICIPANTE'], permisos: ['EVENTOS_VER', 'PROPUESTAS_VER'] })).toBe(false);
    expect(tienePermisoGestion({ roles: ['LECTOR'], permisos: ['EVENTOS_VER', 'REPORTES_VER'] })).toBe(true);
  });

  it('en el detalle de un evento ve solo las acciones de sus permisos', () => {
    const sesion = { ...coordinador, modoIngreso: 'ADMINISTRADOR' };
    expect(esSesionGestion(sesion)).toBe(true);
    expect(gestionaEventos(sesion)).toBe(true);
    expect(puedeAccionEvento(sesion, 'agenda')).toBe(true);
    expect(puedeAccionEvento(sesion, 'presupuesto')).toBe(false);
    expect(puedeAccionEvento(sesion, 'eliminar')).toBe(false);
    expect(puedeAccionEvento(sesion, 'accionInexistente')).toBe(false);
    expect(gestionaEventos({ ...coordinador, modoIngreso: 'ASISTENTE' })).toBe(false);
  });

  it('en el perfil de gestión ve solo lo que sus permisos permiten', () => {
    const sesion = { ...coordinador, modoIngreso: 'ADMINISTRADOR' };
    expect(puede(sesion, 'EVENTOS_CREAR')).toBe(true);
    expect(puede(sesion, 'ROLES_VER', 'AGENDA_GESTIONAR')).toBe(true);
    expect(puede(sesion, 'ROLES_VER')).toBe(false);
    expect(puede(sesion, 'AUDITORIA_VER')).toBe(false);
  });

  it('con otro perfil de ingreso no ve funciones de gestión, aunque tenga el permiso', () => {
    expect(puede({ ...coordinador, modoIngreso: 'ASISTENTE' }, 'EVENTOS_CREAR')).toBe(false);
    expect(puede({ ...coordinador, modoIngreso: 'PONENTE' }, 'EVENTOS_CREAR')).toBe(false);
    expect(puede({ roles: ['ADMIN'], permisos: [], modoIngreso: 'ASISTENTE' }, 'ROLES_VER')).toBe(false);
  });

  it('el administrador en el perfil de gestión puede todo', () => {
    const admin = { roles: ['ADMIN'], permisos: [], modoIngreso: 'ADMINISTRADOR' };
    expect(puede(admin, 'ROLES_VER')).toBe(true);
    expect(puede(admin, 'AUDITORIA_VER')).toBe(true);
    expect(puede(null, 'ROLES_VER')).toBe(false);
  });
});
