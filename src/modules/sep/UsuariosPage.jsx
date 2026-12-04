/** Gestión de usuarios. */
import { useEffect, useMemo, useState } from 'react';
import { Alert, Badge, Card, EmptyState, KpiCard, PageLoader } from '../../components/ui/Ui';
import { Icon } from '../../components/ui/Icon';
import { Modal } from '../../components/ui/Modal';
import { useAuth } from '../../context/AuthContext';
import { adminService } from '../../services/adminService';
import { catalogosService } from '../../services/catalogosService';
import { mensajeDeError } from '../../api/axiosClient';
import { formatearFecha } from '../../utils/format';
import { ROLES, ROLES_INFO, varianteRol } from '../../models/rolesModel';
import { TITULOS } from '../../utils/constantes';

const FORM_INICIAL = {
  titulo: 'Lic.',
  nombre_completo: '',
  cargo: '',
  numero_empleado: '',
  telefono: '',
  email: '',
  rol: ROLES.INSTITUCION,
  subsistema_id: '',
  institucion_id: ''
};

export const UsuariosPage = () => {
  const { usuario: sesion } = useAuth();
  const [usuarios, setUsuarios] = useState([]);
  const [resumen, setResumen] = useState(null);
  const [catalogo, setCatalogo] = useState({ subsistemas: [], instituciones: [] });
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [filtroRol, setFiltroRol] = useState('');
  const [filtroSubsistema, setFiltroSubsistema] = useState('');
  const [usuarioAccion, setUsuarioAccion] = useState(null);
  const [restablecer, setRestablecer] = useState(null);
  const [crearOpen, setCrearOpen] = useState(false);
  const [form, setForm] = useState(FORM_INICIAL);
  const [procesando, setProcesando] = useState(false);
  const [mensaje, setMensaje] = useState('');
  const [errorAccion, setErrorAccion] = useState('');
  const [credenciales, setCredenciales] = useState(null);

  const cargarUsuarios = async () => {
    setCargando(true);
    setError('');
    try {
      const data = await adminService.listarUsuarios();
      setUsuarios(data.usuarios);
      setResumen(data.resumen);
    } catch (err) {
      setError(mensajeDeError(err, 'No fue posible obtener los usuarios.'));
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarUsuarios();
    catalogosService
      .obtener()
      .then((data) => setCatalogo({ subsistemas: data.subsistemas, instituciones: data.instituciones }))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!mensaje) return undefined;
    const temporizador = setTimeout(() => setMensaje(''), 7000);
    return () => clearTimeout(temporizador);
  }, [mensaje]);

  const institucionesFiltradas = useMemo(() => {
    if (!filtroSubsistema) return catalogo.instituciones;
    return catalogo.instituciones.filter(
      (institucion) => String(institucion.subsistema_id) === String(filtroSubsistema)
    );
  }, [catalogo.instituciones, filtroSubsistema]);

  const filtrados = useMemo(() => {
    const texto = busqueda.trim().toLowerCase();
    return usuarios.filter((usuario) => {
      const coincideRol = !filtroRol || usuario.rol === filtroRol;
      const coincideSubsistema =
        !filtroSubsistema || String(usuario.subsistema_id) === String(filtroSubsistema);
      const coincideTexto =
        !texto ||
        usuario.nombre_completo.toLowerCase().includes(texto) ||
        usuario.email.toLowerCase().includes(texto) ||
        (usuario.subsistema_nombre || '').toLowerCase().includes(texto) ||
        (usuario.institucion_nombre || '').toLowerCase().includes(texto);
      return coincideRol && coincideSubsistema && coincideTexto;
    });
  }, [usuarios, busqueda, filtroRol, filtroSubsistema]);

  const cambiarEstado = async () => {
    if (!usuarioAccion) return;
    setProcesando(true);
    setErrorAccion('');
    const nuevoEstado = !usuarioAccion.activo;
    try {
      const resultado = await adminService.cambiarEstado(usuarioAccion.id, nuevoEstado);
      setUsuarios((anteriores) =>
        anteriores.map((usuario) =>
          usuario.id === resultado.usuario.id
            ? { ...usuario, activo: resultado.usuario.activo }
            : usuario
        )
      );
      setMensaje(resultado.mensaje);
      setUsuarioAccion(null);
    } catch (err) {
      setErrorAccion(mensajeDeError(err, 'No fue posible actualizar el usuario.'));
    } finally {
      setProcesando(false);
    }
  };

  const confirmarRestablecer = async () => {
    if (!restablecer) return;
    setProcesando(true);
    setErrorAccion('');
    try {
      const resultado = await adminService.restablecerPassword(restablecer.id);
      setMensaje(resultado.mensaje);
      if (resultado.password_temporal) {
        setCredenciales({
          email: restablecer.email,
          password: resultado.password_temporal
        });
      }
      setRestablecer(null);
    } catch (err) {
      setErrorAccion(mensajeDeError(err, 'No fue posible restablecer la contraseña.'));
    } finally {
      setProcesando(false);
    }
  };

  const crearUsuario = async (evento) => {
    evento.preventDefault();
    setProcesando(true);
    setErrorAccion('');
    try {
      const resultado = await adminService.crearUsuario({
        ...form,
        nombre_completo: form.nombre_completo.trim(),
        cargo: form.cargo.trim(),
        email: form.email.trim(),
        telefono: form.telefono.trim() || undefined,
        numero_empleado: form.numero_empleado.trim() || undefined,
        subsistema_id: form.subsistema_id ? Number(form.subsistema_id) : undefined,
        institucion_id: form.institucion_id ? Number(form.institucion_id) : undefined
      });
      setMensaje(resultado.mensaje);
      if (resultado.password_temporal) {
        setCredenciales({ email: form.email.trim(), password: resultado.password_temporal });
      }
      setCrearOpen(false);
      setForm(FORM_INICIAL);
      cargarUsuarios();
    } catch (err) {
      setErrorAccion(mensajeDeError(err, 'No fue posible crear el usuario.'));
    } finally {
      setProcesando(false);
    }
  };

  const institucionesFormulario = useMemo(() => {
    if (!form.subsistema_id) return catalogo.instituciones;
    return catalogo.instituciones.filter(
      (institucion) => String(institucion.subsistema_id) === String(form.subsistema_id)
    );
  }, [catalogo.instituciones, form.subsistema_id]);

  if (cargando) return <PageLoader label="Cargando cuentas del sistema…" />;

  return (
    <div className="container page">
      <div className="page-header">
        <div>
          <span className="eyebrow">Administración de cuentas · SEV Veracruz</span>
          <h1>Usuarios y roles del sistema</h1>
          <p>
            Gestione las cuentas de administración, consulta, subsistemas y responsables
            institucionales. Los permisos se validan en el servidor en cada solicitud.
          </p>
        </div>
        <div className="page-header__meta">
          <Badge variant="guinda" dot>
            Cinco roles institucionales
          </Badge>
          <span>Control de acceso</span>
        </div>
      </div>

      {mensaje && (
        <Alert type="success" onClose={() => setMensaje('')}>
          {mensaje}
        </Alert>
      )}
      {error && (
        <Alert type="error" title="Error al cargar usuarios" onClose={() => setError('')}>
          {error}
          <div className="mt-2">
            <button type="button" className="btn btn--secondary btn--sm" onClick={cargarUsuarios}>
              <Icon name="refresh" size={16} />
              Reintentar
            </button>
          </div>
        </Alert>
      )}
      {errorAccion && (
        <Alert type="error" title="No se pudo completar la operación" onClose={() => setErrorAccion('')}>
          {errorAccion}
        </Alert>
      )}
      {credenciales && (
        <Alert type="info" title="Credenciales temporales (el correo no pudo enviarse)" onClose={() => setCredenciales(null)}>
          Comparta estas credenciales por un canal seguro: <strong>{credenciales.email}</strong> · contraseña{' '}
          <code>{credenciales.password}</code>
        </Alert>
      )}

      <div className="kpi-grid kpi-grid--four">
        <KpiCard label="Cuentas totales" value={resumen?.total ?? usuarios.length} icon="users" tone="guinda" meta="Registro" />
        <KpiCard label="Cuentas activas" value={resumen?.activos ?? 0} icon="check" tone="verde" meta="Acceso" />
        <KpiCard label="Subsistemas" value={resumen?.subsistemas ?? 0} icon="building" tone="dorado" meta="Universidad" />
        <KpiCard label="Institucionales" value={resumen?.instituciones ?? 0} icon="book" tone="azul" meta="Facultad" />
      </div>

      <Card
        title="Directorio de usuarios"
        subtitle="La desactivación bloquea el acceso de inmediato, incluso con un token vigente."
        icon="users"
        actions={
          <>
            <button type="button" className="btn btn--ghost btn--sm" onClick={cargarUsuarios}>
              <Icon name="refresh" size={16} />
              Actualizar
            </button>
            <button type="button" className="btn btn--primary btn--sm" onClick={() => setCrearOpen(true)}>
              <Icon name="users" size={16} />
              Nuevo usuario
            </button>
          </>
        }
      >
        <div className="table-toolbar table-toolbar--wrap">
          <div className="search-box">
            <Icon name="search" size={17} />
            <input
              type="search"
              placeholder="Buscar por nombre, correo o entidad…"
              value={busqueda}
              onChange={(evento) => setBusqueda(evento.target.value)}
              aria-label="Buscar usuarios"
            />
          </div>
          <div className="field field--inline">
            <label htmlFor="filtro-rol">Rol</label>
            <select id="filtro-rol" value={filtroRol} onChange={(evento) => setFiltroRol(evento.target.value)}>
              <option value="">Todos los roles</option>
              {Object.values(ROLES).map((rol) => (
                <option key={rol} value={rol}>
                  {ROLES_INFO[rol].titulo}
                </option>
              ))}
            </select>
          </div>
          <div className="field field--inline">
            <label htmlFor="filtro-subsistema-usuarios">Universidad / IES</label>
            <select
              id="filtro-subsistema-usuarios"
              value={filtroSubsistema}
              onChange={(evento) => setFiltroSubsistema(evento.target.value)}
            >
              <option value="">Todas las IES</option>
              {catalogo.subsistemas.map((subsistema) => (
                <option key={subsistema.id} value={subsistema.id}>
                  {subsistema.nombre}
                </option>
              ))}
            </select>
          </div>
        </div>

        {filtrados.length === 0 ? (
          <EmptyState icon="search" title="Sin coincidencias">
            Ajuste la búsqueda o los filtros para encontrar la cuenta.
          </EmptyState>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Usuario</th>
                  <th>Rol</th>
                  <th>Adscripción</th>
                  <th>Último acceso</th>
                  <th>Estado</th>
                  <th className="table__actions">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filtrados.map((usuario) => {
                  const esPropiaCuenta = usuario.id === sesion?.id;
                  return (
                    <tr key={usuario.id}>
                      <td>
                        <strong>
                          {usuario.titulo} {usuario.nombre_completo}
                        </strong>
                        <small className="table__sub">{usuario.email}</small>
                        {usuario.numero_empleado && (
                          <small className="table__sub">N.º empleado: {usuario.numero_empleado}</small>
                        )}
                      </td>
                      <td>
                        <Badge variant={varianteRol[usuario.rol] || 'neutral'}>
                          {ROLES_INFO[usuario.rol]?.tituloCorto || usuario.rol}
                        </Badge>
                      </td>
                      <td>
                        <span>{usuario.institucion_nombre || usuario.subsistema_nombre || 'SEV Veracruz'}</span>
                        {usuario.institucion_nombre && (
                          <small className="table__sub">{usuario.subsistema_nombre}</small>
                        )}
                      </td>
                      <td>{formatearFecha(usuario.ultimo_acceso)}</td>
                      <td>
                        <Badge variant={usuario.activo ? 'excelente' : 'critico'} dot>
                          {usuario.activo ? 'Activa' : 'Inactiva'}
                        </Badge>
                      </td>
                      <td className="table__actions">
                        <div className="row-actions">
                          <button
                            type="button"
                            className="btn btn--ghost btn--sm"
                            onClick={() => {
                              setRestablecer(usuario);
                              setErrorAccion('');
                            }}
                          >
                            <Icon name="lock" size={15} />
                            Restablecer
                          </button>
                          <button
                            type="button"
                            className={`btn btn--sm ${usuario.activo ? 'btn--danger-ghost' : 'btn--secondary'}`}
                            onClick={() => {
                              setUsuarioAccion(usuario);
                              setErrorAccion('');
                            }}
                            disabled={esPropiaCuenta}
                            title={
                              esPropiaCuenta
                                ? 'No puede desactivar su propia cuenta'
                                : usuario.activo
                                  ? 'Desactivar acceso'
                                  : 'Activar acceso'
                            }
                          >
                            {usuario.activo ? 'Desactivar' : 'Activar'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <p className="table-note">
          Se muestran {filtrados.length} de {usuarios.length} cuentas. Las credenciales temporales se
          envían por correo; si el envío falla, el sistema las muestra una sola vez.
        </p>
      </Card>

      {/* Crear usuario */}
      <Modal
        open={crearOpen}
        onClose={() => {
          if (!procesando) setCrearOpen(false);
        }}
        title="Crear usuario"
        subtitle="Se generará una contraseña temporal y se enviará por correo."
        size="lg"
        footer={
          <>
            <button
              type="button"
              className="btn btn--secondary"
              onClick={() => setCrearOpen(false)}
              disabled={procesando}
            >
              Cancelar
            </button>
            <button type="submit" form="form-crear-usuario" className="btn btn--primary" disabled={procesando}>
              {procesando ? 'Creando…' : 'Crear usuario'}
            </button>
          </>
        }
      >
        <form id="form-crear-usuario" className="form" onSubmit={crearUsuario}>
          <div className="form-grid form-grid--title">
            <div className="field">
              <label htmlFor="nuevo-titulo">Grado académico</label>
              <select
                id="nuevo-titulo"
                value={form.titulo}
                onChange={(evento) => setForm((actual) => ({ ...actual, titulo: evento.target.value }))}
              >
                {TITULOS.map((titulo) => (
                  <option key={titulo} value={titulo}>
                    {titulo}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="nuevo-nombre">Nombre completo</label>
              <input
                id="nuevo-nombre"
                type="text"
                required
                minLength={5}
                maxLength={150}
                value={form.nombre_completo}
                onChange={(evento) =>
                  setForm((actual) => ({ ...actual, nombre_completo: evento.target.value }))
                }
              />
            </div>
          </div>

          <div className="form-grid">
            <div className="field">
              <label htmlFor="nuevo-cargo">Cargo</label>
              <input
                id="nuevo-cargo"
                type="text"
                required
                minLength={3}
                maxLength={120}
                value={form.cargo}
                onChange={(evento) => setForm((actual) => ({ ...actual, cargo: evento.target.value }))}
              />
            </div>
            <div className="field">
              <label htmlFor="nuevo-rol">Rol</label>
              <select
                id="nuevo-rol"
                value={form.rol}
                onChange={(evento) =>
                  setForm((actual) => ({
                    ...actual,
                    rol: evento.target.value,
                    subsistema_id: '',
                    institucion_id: ''
                  }))
                }
              >
                {Object.values(ROLES).map((rol) => (
                  <option key={rol} value={rol}>
                    {ROLES_INFO[rol].titulo}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-grid">
            <div className="field">
              <label htmlFor="nuevo-email">Correo institucional</label>
              <input
                id="nuevo-email"
                type="email"
                required
                value={form.email}
                onChange={(evento) => setForm((actual) => ({ ...actual, email: evento.target.value }))}
              />
            </div>
            <div className="field">
              <label htmlFor="nuevo-telefono">Teléfono</label>
              <input
                id="nuevo-telefono"
                type="tel"
                value={form.telefono}
                onChange={(evento) => setForm((actual) => ({ ...actual, telefono: evento.target.value }))}
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="nuevo-numero">Número de empleado o matrícula</label>
            <input
              id="nuevo-numero"
              type="text"
              maxLength={50}
              value={form.numero_empleado}
              onChange={(evento) =>
                setForm((actual) => ({ ...actual, numero_empleado: evento.target.value }))
              }
            />
          </div>

          {(form.rol === ROLES.SUBSISTEMA || form.rol === ROLES.INSTITUCION) && (
            <div className="form-grid">
              <div className="field">
                <label htmlFor="nuevo-subsistema">Universidad / IES</label>
                <select
                  id="nuevo-subsistema"
                  required
                  value={form.subsistema_id}
                  onChange={(evento) =>
                    setForm((actual) => ({
                      ...actual,
                      subsistema_id: evento.target.value,
                      institucion_id: ''
                    }))
                  }
                >
                  <option value="">Seleccione una IES</option>
                  {catalogo.subsistemas.map((subsistema) => (
                    <option key={subsistema.id} value={subsistema.id}>
                      {subsistema.nombre}
                    </option>
                  ))}
                </select>
              </div>
              {form.rol === ROLES.INSTITUCION && (
                <div className="field">
                  <label htmlFor="nuevo-institucion">Institución / Facultad</label>
                  <select
                    id="nuevo-institucion"
                    required
                    disabled={!form.subsistema_id}
                    value={form.institucion_id}
                    onChange={(evento) =>
                      setForm((actual) => ({ ...actual, institucion_id: evento.target.value }))
                    }
                  >
                    <option value="">Seleccione la institución</option>
                    {institucionesFormulario.map((institucion) => (
                      <option key={institucion.id} value={institucion.id}>
                        {institucion.nombre} — {institucion.municipio}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}
        </form>
      </Modal>

      {/* Activar / desactivar */}
      <Modal
        open={Boolean(usuarioAccion)}
        onClose={() => {
          if (!procesando) setUsuarioAccion(null);
        }}
        title={usuarioAccion?.activo ? 'Desactivar acceso' : 'Activar acceso'}
        subtitle={usuarioAccion?.email}
        footer={
          <>
            <button
              type="button"
              className="btn btn--secondary"
              onClick={() => setUsuarioAccion(null)}
              disabled={procesando}
            >
              Cancelar
            </button>
            <button
              type="button"
              className={`btn ${usuarioAccion?.activo ? 'btn--danger' : 'btn--primary'}`}
              onClick={cambiarEstado}
              disabled={procesando}
            >
              {procesando ? 'Procesando…' : usuarioAccion?.activo ? 'Desactivar cuenta' : 'Activar cuenta'}
            </button>
          </>
        }
      >
        <p>
          {usuarioAccion?.activo
            ? 'La cuenta perderá el acceso al sistema de inmediato. Su historial de respuestas se conservará.'
            : 'La cuenta podrá volver a iniciar sesión con sus credenciales actuales.'}
        </p>
        <p className="modal__hint">
          Usuario: <strong>{usuarioAccion?.nombre_completo}</strong>
        </p>
      </Modal>

      {/* Restablecer contraseña */}
      <Modal
        open={Boolean(restablecer)}
        onClose={() => {
          if (!procesando) setRestablecer(null);
        }}
        title="Restablecer contraseña"
        subtitle={restablecer?.email}
        footer={
          <>
            <button
              type="button"
              className="btn btn--secondary"
              onClick={() => setRestablecer(null)}
              disabled={procesando}
            >
              Cancelar
            </button>
            <button
              type="button"
              className="btn btn--primary"
              onClick={confirmarRestablecer}
              disabled={procesando}
            >
              {procesando ? 'Restableciendo…' : 'Generar y enviar contraseña'}
            </button>
          </>
        }
      >
        <p>
          Se generará una contraseña temporal para <strong>{restablecer?.nombre_completo}</strong> y se
          enviará a <strong>{restablecer?.email}</strong>. La contraseña anterior dejará de funcionar.
        </p>
      </Modal>
    </div>
  );
};

export default UsuariosPage;
