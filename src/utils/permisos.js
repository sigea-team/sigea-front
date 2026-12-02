/**
 * @file permisos.js
 * @description Reglas de visibilidad por rol compartidas por el menú lateral y las rutas.
 * <p>
 * Importante: esto solo decide qué se MUESTRA en la interfaz. La seguridad real está en el
 * backend, que valida el JWT y los permisos en cada endpoint (por ejemplo,
 * GET /api/v1/auditoria exige el permiso AUDITORIA_VER o el rol ADMIN y responde 403 si no).
 * </p>
 * @module utils/permisos
 */

/** Nombres de rol que el sistema reconoce como administrador. */
export const ROLES_ADMINISTRADOR = ['ADMIN', 'ADMINISTRADOR'];

/**
 * Verifica si la cuenta de usuario posee rol de administrador en sus credenciales/asignaciones.
 * @param {{ rol?: string, roles?: string[] } | null | undefined} usuario
 * @returns {boolean}
 */
export function tieneRolAdministrador(usuario) {
  if (!usuario || typeof usuario !== 'object') return false;
  const roles = [
    ...(Array.isArray(usuario.roles) ? usuario.roles : []),
    ...(usuario.rol ? [usuario.rol] : []),
  ];
  return roles.some((r) => ROLES_ADMINISTRADOR.includes(String(r).trim().toUpperCase()));
}

/**
 * Indica si el usuario de la sesión puede operar con funciones activas de administrador.
 * Requiere que la cuenta tenga rol de administrador Y que no haya ingresado expresamente
 * en un perfil restringido (como ASISTENTE o PONENTE).
 *
 * @param {{ rol?: string, roles?: string[], modoIngreso?: string } | null | undefined} usuario
 * @returns {boolean}
 */
export function esAdministrador(usuario) {
  if (!usuario || typeof usuario !== 'object') return false;
  if (!tieneRolAdministrador(usuario)) return false;

  // Si el usuario ingresó expresamente en modo Asistente o Ponente, opera con la vista restringida
  if (usuario.modoIngreso && usuario.modoIngreso !== 'ADMINISTRADOR' && usuario.modoIngreso !== 'ADMIN') {
    return false;
  }

  return true;
}


/** Permiso que habilita evaluar propuestas e ingresar con el perfil «Evaluador» (HU-17). */
export const PERMISO_EVALUAR = 'PROPUESTAS_EVALUAR';

/**
 * Permisos que NO habilitan el perfil de gestión: el de evaluar tiene su propio perfil de ingreso, y los de
 * solo consulta (ver eventos o propuestas) los puede tener un participante sin gestionar nada.
 * Cualquier otro permiso del catálogo es de gestión, así los permisos nuevos que agreguen
 * otras historias habilitan el perfil sin tocar esta lista.
 */
const PERMISOS_SIN_PERFIL_GESTION = [PERMISO_EVALUAR, 'EVENTOS_VER', 'PROPUESTAS_VER'];

/**
 * Indica si la cuenta puede ingresar con el perfil de gestión (botón «Administrador» del login):
 * es administrador o tiene al menos un permiso de gestión por alguno de sus roles (HU-02).
 * Así un rol creado por el administrador, por ejemplo «COORDINADOR» con EVENTOS_CREAR, puede usarse.
 * @param {{ roles?: string[], rol?: string, permisos?: string[] } | null | undefined} usuario
 * @returns {boolean}
 */
export function tienePermisoGestion(usuario) {
  if (tieneRolAdministrador(usuario)) return true;
  if (!usuario || !Array.isArray(usuario.permisos)) return false;
  return usuario.permisos.some(
    (p) => !PERMISOS_SIN_PERFIL_GESTION.includes(String(p).trim().toUpperCase())
  );
}

/**
 * Indica si la sesión entró con el perfil de gestión. Una sesión sin perfil registrado se trata
 * como de gestión, igual que en {@link esAdministrador}.
 * @param {{ modoIngreso?: string } | null | undefined} usuario
 * @returns {boolean}
 */
export function enPerfilGestion(usuario) {
  const modo = String(usuario?.modoIngreso || '').toUpperCase();
  return !modo || modo === 'ADMINISTRADOR' || modo === 'ADMIN';
}

/**
 * Regla única para mostrar una función de gestión (menú, ruta o botón): la sesión entró con el
 * perfil de gestión y la cuenta es administradora o tiene alguno de los permisos indicados.
 * Es la misma regla del backend, que acepta el permiso o el rol ADMIN en cada endpoint.
 * @example puede(usuario, 'EVENTOS_CREAR')
 * @example puede(usuario, 'ROLES_VER', 'USUARIOS_GESTIONAR_ROLES')
 * @param {{ modoIngreso?: string, roles?: string[], permisos?: string[] } | null | undefined} usuario
 * @param {...string} codigos - Basta con tener uno.
 * @returns {boolean}
 */
export function puede(usuario, ...codigos) {
  if (!usuario || !enPerfilGestion(usuario)) return false;
  return tieneRolAdministrador(usuario) || codigos.some((c) => tienePermiso(usuario, c));
}

/**
 * Indica si la sesión trabaja en modo de gestión: entró con el perfil de gestión y la cuenta puede usarlo.
 * Sirve para decidir entre la vista de gestión y la de participante (por ejemplo, el panel de inicio).
 * @param {{ modoIngreso?: string, roles?: string[], permisos?: string[] } | null | undefined} usuario
 * @returns {boolean}
 */
export function esSesionGestion(usuario) {
  return Boolean(usuario) && enPerfilGestion(usuario) && tienePermisoGestion(usuario);
}

/**
 * Permisos que habilitan cada acción del detalle de un evento. Son los mismos que exige el backend
 * en el endpoint de esa acción (además del rol ADMIN).
 */
export const PERMISOS_ACCION_EVENTO = {
  publicar: ['EVENTOS_EDITAR'],
  editar: ['EVENTOS_EDITAR'],
  fechas: ['EVENTOS_EDITAR'],
  parametros: ['EVENTOS_EDITAR'],
  comite: ['EVENTOS_EDITAR'],
  conferencistas: ['EVENTOS_EDITAR'],
  salas: ['EVENTOS_EDITAR'],
  agenda: ['AGENDA_GESTIONAR'],
  encuestas: ['ENCUESTAS_GESTIONAR', 'REPORTES_VER'],
  certificados: ['CERTIFICADOS_EMITIR', 'EVENTOS_EDITAR'],
  presupuesto: ['PRESUPUESTO_VER', 'PRESUPUESTO_GESTIONAR'],
  presupuestoAprobado: ['EVENTOS_VER', 'EVENTOS_EDITAR'],
  ejecucion: ['PRESUPUESTO_VER', 'PRESUPUESTO_GESTIONAR'],
  historial: ['EVENTOS_VER', 'EVENTOS_CREAR'],
  edicion: ['EVENTOS_CREAR'],
  memoria: ['MEMORIA_HISTORICA_GESTIONAR', 'EVENTOS_VER'],
  cierre: ['MEMORIA_HISTORICA_GESTIONAR'],
  eliminar: ['EVENTOS_ELIMINAR'],
  eliminarHistorico: ['MEMORIA_HISTORICA_ELIMINAR'],
};

/**
 * Indica si la sesión puede ejecutar una acción del detalle de un evento.
 * @param {Object|null|undefined} usuario
 * @param {string} tipo - Clave de {@link PERMISOS_ACCION_EVENTO}, por ejemplo 'agenda'.
 * @returns {boolean}
 */
export function puedeAccionEvento(usuario, tipo) {
  const permisos = PERMISOS_ACCION_EVENTO[tipo];
  return Boolean(permisos) && puede(usuario, ...permisos);
}

/**
 * Indica si la sesión ve la página de eventos en modo de gestión (todos los eventos y sus acciones),
 * en lugar del catálogo público con el botón de inscripción.
 * @param {Object|null|undefined} usuario
 * @returns {boolean}
 */
export function gestionaEventos(usuario) {
  return esSesionGestion(usuario) && Object.keys(PERMISOS_ACCION_EVENTO).some((t) => puedeAccionEvento(usuario, t));
}

/**
 * Indica si la cuenta tiene un permiso concreto, obtenido de sus roles (lo envía el backend al iniciar sesión).
 * @param {{ permisos?: string[] } | null | undefined} usuario
 * @param {string} codigo - Código del permiso, por ejemplo 'PROPUESTAS_EVALUAR'.
 * @returns {boolean}
 */
export function tienePermiso(usuario, codigo) {
  if (!usuario || !Array.isArray(usuario.permisos)) return false;
  const buscado = String(codigo).trim().toUpperCase();
  return usuario.permisos.some((p) => String(p).trim().toUpperCase() === buscado);
}

/**
 * Indica si la cuenta puede evaluar propuestas: el administrador le asignó un rol con el permiso
 * PROPUESTAS_EVALUAR, o es administrador. Elegir el perfil «Evaluador» al iniciar sesión no basta.
 * @param {{ roles?: string[], permisos?: string[] } | null | undefined} usuario
 * @returns {boolean}
 */
export function puedeEvaluar(usuario) {
  return tienePermiso(usuario, PERMISO_EVALUAR) || tieneRolAdministrador(usuario);
}

/**
 * Indica si la sesión entró con el perfil «Evaluador».
 * @param {{ modoIngreso?: string } | null | undefined} usuario
 * @returns {boolean}
 */
export function esModoEvaluador(usuario) {
  return String(usuario?.modoIngreso || '').toUpperCase() === 'EVALUADOR';
}

/**
 * Decide si la sesión ve el módulo de Evaluaciones (menú y ruta /evaluaciones).
 * No basta con que la cuenta tenga el permiso: hay que haber entrado con el perfil «Evaluador».
 * Una cuenta con permiso de evaluador que entra como Asistente o Ponente no lo ve.
 * El administrador (en su perfil de administrador) también lo ve.
 * @param {{ modoIngreso?: string, roles?: string[], permisos?: string[] } | null | undefined} usuario
 * @returns {boolean}
 */
export function veEvaluaciones(usuario) {
  return esAdministrador(usuario) || (esModoEvaluador(usuario) && puedeEvaluar(usuario));
}

/**
 * Decide si la sesión ve los módulos de Eventos y Certificados. Con el perfil «Evaluador» la sesión se limita a evaluar
 * propuestas, así que no se muestra.
 * @param {{ modoIngreso?: string } | null | undefined} usuario
 * @returns {boolean}
 */
export function veEventos(usuario) {
  return !esModoEvaluador(usuario);
}
