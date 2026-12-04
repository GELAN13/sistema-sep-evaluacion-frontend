/** Registro público de responsables institucionales. */
import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { Alert, PageLoader } from '../../components/ui/Ui';
import { Icon } from '../../components/ui/Icon';
import { FileDropzone } from '../../components/ui/FileDropzone';
import { useAuth } from '../../context/AuthContext';
import { rutaInicioDeRol } from '../../models/rolesModel';
import { catalogosService } from '../../services/catalogosService';
import { solicitudesService } from '../../services/solicitudesService';
import { mensajeDeError } from '../../api/axiosClient';
import { TITULOS } from '../../utils/constantes';

const FORM_INICIAL = {
  titulo: 'Lic.',
  nombre_completo: '',
  cargo: '',
  numero_empleado: '',
  email: '',
  telefono: '',
  subsistema_id: '',
  institucion_id: ''
};

export const RegisterPage = () => {
  const { usuario } = useAuth();
  const [catalogos, setCatalogos] = useState(null);
  const [cargandoCatalogos, setCargandoCatalogos] = useState(true);
  const [errorCatalogos, setErrorCatalogos] = useState('');
  const [form, setForm] = useState(FORM_INICIAL);
  const [archivo, setArchivo] = useState(null);
  const [aceptaAviso, setAceptaAviso] = useState(false);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);
  const [progreso, setProgreso] = useState(null);
  const [exito, setExito] = useState(null);

  const cargarCatalogos = async () => {
    setCargandoCatalogos(true);
    setErrorCatalogos('');
    try {
      setCatalogos(await catalogosService.obtener());
    } catch (err) {
      setErrorCatalogos(
        mensajeDeError(err, 'No fue posible cargar los catálogos institucionales de Veracruz.')
      );
    } finally {
      setCargandoCatalogos(false);
    }
  };

  useEffect(() => {
    cargarCatalogos();
  }, []);

  if (usuario) {
    return <Navigate to={rutaInicioDeRol(usuario.rol)} replace />;
  }

  const instituciones = useMemo(() => {
    if (!catalogos || !form.subsistema_id) return [];
    return catalogos.instituciones.filter(
      (institucion) => String(institucion.subsistema_id) === String(form.subsistema_id)
    );
  }, [catalogos, form.subsistema_id]);

  const subsistemaSeleccionado = catalogos?.subsistemas?.find(
    (subsistema) => String(subsistema.id) === String(form.subsistema_id)
  );
  const institucionSeleccionada = instituciones.find(
    (institucion) => String(institucion.id) === String(form.institucion_id)
  );

  const actualizar = (campo, valor) => {
    setForm((anterior) => {
      const siguiente = { ...anterior, [campo]: valor };
      if (campo === 'subsistema_id') siguiente.institucion_id = '';
      return siguiente;
    });
    setError('');
  };

  const validar = () => {
    if (form.nombre_completo.trim().length < 5) {
      return 'Escriba el nombre completo del responsable institucional.';
    }
    if (form.cargo.trim().length < 5) {
      return 'Indique el cargo o nombramiento del responsable.';
    }
    if (form.numero_empleado.trim().length < 3) {
      return 'Indique el número de empleado o matrícula institucional.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) {
      return 'El correo electrónico no tiene un formato válido.';
    }
    if (!/^[0-9+()\s-]{7,30}$/.test(form.telefono.trim())) {
      return 'El teléfono no tiene un formato válido.';
    }
    if (!form.subsistema_id) return 'Seleccione la universidad o subsistema educativo.';
    if (!form.institucion_id) return 'Seleccione la facultad, plantel o institución.';
    if (!archivo) return 'Adjunte el documento de validación institucional.';
    if (!aceptaAviso) return 'Debe aceptar el aviso de privacidad para continuar.';
    return null;
  };

  const handleSubmit = async (evento) => {
    evento.preventDefault();
    const mensaje = validar();
    if (mensaje) {
      setError(mensaje);
      return;
    }

    setError('');
    setCargando(true);
    setProgreso(0);
    try {
      const resultado = await solicitudesService.registrar(
        {
          ...form,
          nombre_completo: form.nombre_completo.trim(),
          cargo: form.cargo.trim(),
          numero_empleado: form.numero_empleado.trim(),
          email: form.email.trim(),
          telefono: form.telefono.trim(),
          subsistema_id: Number(form.subsistema_id),
          institucion_id: Number(form.institucion_id)
        },
        archivo,
        setProgreso
      );
      setExito(resultado);
    } catch (err) {
      setError(mensajeDeError(err, 'No fue posible completar el registro.'));
    } finally {
      setCargando(false);
      setProgreso(null);
    }
  };

  if (exito) {
    return (
      <AuthLayout>
        <div className="register-wrap">
          <div className="card register-success">
            <span className="register-success__icon">
              <Icon name="check" size={32} />
            </span>
            <span className="eyebrow">Solicitud registrada</span>
            <h1>Su solicitud quedó en revisión</h1>
            <p>
              La Secretaría de Educación de Veracruz revisará el documento de validación de{' '}
              <strong>{exito.solicitud.nombre_completo}</strong> para{' '}
              <strong>{exito.solicitud.institucion}</strong>.
            </p>
            <div className="folio-card">
              <span>Folio de seguimiento</span>
              <strong>{exito.solicitud.folio}</strong>
              <small>Conserve este folio para consultar el estado de su solicitud.</small>
            </div>
            <p className="register-success__note">
              Cuando el acceso sea aprobado recibirá un correo con su contraseña temporal. Si la
              solicitud requiere corrección, se le notificará el motivo.
            </p>
            <div className="register-success__actions">
              <Link to="/consulta-solicitud" className="btn btn--primary">
                Consultar estado
                <Icon name="arrowRight" size={18} />
              </Link>
              <Link to="/login" className="btn btn--secondary">
                Ir al inicio de sesión
              </Link>
            </div>
          </div>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      <div className="register-grid">
        <aside className="register-hero">
          <div className="register-hero__content">
            <span className="eyebrow eyebrow--light">Gobierno del Estado de Veracruz · SEV</span>
            <h1>Registro de responsables institucionales</h1>
            <p>
              Solicite acceso al Sistema de Evaluación Diagnóstica para IES. La SEV validará su
              documento y le enviará sus credenciales por correo electrónico.
            </p>

            <ul className="register-hero__list">
              <li>
                <span>01</span>
                Responsable de institución pública federal o estatal
              </li>
              <li>
                <span>02</span>
                Responsable de universidad privada con RVOE SEV o SEP
              </li>
              <li>
                <span>03</span>
                Validación documental por la Dirección General de Evaluación
              </li>
              <li>
                <span>04</span>
                Notificación de acceso por correo institucional
              </li>
            </ul>

            <div className="register-hero__note">
              <Icon name="shield" size={18} />
              <span>Registro oficial supervisado por la Secretaría de Educación de Veracruz.</span>
            </div>
          </div>
          <div className="register-hero__pattern" aria-hidden="true" />
        </aside>

        <section className="register-panel" aria-labelledby="register-title">
          <div className="register-panel__head">
            <span className="eyebrow">Acceso institucional · Veracruz</span>
            <h2 id="register-title">Solicitud de acceso</h2>
            <p>
              Complete los datos del responsable y adjunte el documento que acredite su
              representación institucional.
            </p>
          </div>

          {cargandoCatalogos && <PageLoader label="Cargando instituciones del Estado de Veracruz…" />}

          {errorCatalogos && (
            <Alert type="error" title="No se pudieron cargar los catálogos">
              {errorCatalogos}
              <div className="mt-2">
                <button type="button" className="btn btn--secondary btn--sm" onClick={cargarCatalogos}>
                  <Icon name="refresh" size={16} />
                  Reintentar
                </button>
              </div>
            </Alert>
          )}

          {!cargandoCatalogos && !errorCatalogos && catalogos && (
            <form className="form register-form" onSubmit={handleSubmit} noValidate>
              <div className="form-section">
                <label className="section-label">1. Datos del responsable</label>

                <div className="form-grid form-grid--title">
                  <div className="field">
                    <label htmlFor="titulo">Grado académico</label>
                    <select
                      id="titulo"
                      value={form.titulo}
                      onChange={(evento) => actualizar('titulo', evento.target.value)}
                    >
                      {TITULOS.map((titulo) => (
                        <option key={titulo} value={titulo}>
                          {titulo}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="nombre_completo">Nombre completo</label>
                    <input
                      id="nombre_completo"
                      type="text"
                      required
                      minLength={5}
                      maxLength={150}
                      autoComplete="name"
                      value={form.nombre_completo}
                      onChange={(evento) => actualizar('nombre_completo', evento.target.value)}
                      placeholder="Ej. Luis Fernando Ramírez Ortega"
                    />
                  </div>
                </div>

                <div className="field">
                  <label htmlFor="cargo">Cargo o nombramiento</label>
                  <input
                    id="cargo"
                    type="text"
                    required
                    minLength={5}
                    maxLength={120}
                    value={form.cargo}
                    onChange={(evento) => actualizar('cargo', evento.target.value)}
                    placeholder="Ej. Secretario Académico de la Facultad de Contaduría"
                  />
                </div>

                <div className="form-grid">
                  <div className="field">
                    <label htmlFor="numero_empleado">Número de empleado o matrícula</label>
                    <input
                      id="numero_empleado"
                      type="text"
                      required
                      minLength={3}
                      maxLength={50}
                      value={form.numero_empleado}
                      onChange={(evento) => actualizar('numero_empleado', evento.target.value)}
                      placeholder="Ej. UV-20451"
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="telefono">Teléfono de contacto</label>
                    <input
                      id="telefono"
                      type="tel"
                      required
                      minLength={7}
                      maxLength={30}
                      autoComplete="tel"
                      value={form.telefono}
                      onChange={(evento) => actualizar('telefono', evento.target.value)}
                      placeholder="228 123 4567"
                    />
                  </div>
                </div>

                <div className="field">
                  <label htmlFor="email">Correo electrónico institucional</label>
                  <input
                    id="email"
                    type="email"
                    required
                    autoComplete="email"
                    value={form.email}
                    onChange={(evento) => actualizar('email', evento.target.value)}
                    placeholder="responsable@universidad.edu.mx"
                  />
                  <span className="field__hint">
                    A este correo se enviarán la notificación y las credenciales de acceso.
                  </span>
                </div>
              </div>

              <div className="form-section">
                <label className="section-label">2. Institución de educación superior</label>
                <div className="form-grid">
                  <div className="field">
                    <label htmlFor="subsistema_id">Universidad o subsistema</label>
                    <select
                      id="subsistema_id"
                      required
                      value={form.subsistema_id}
                      onChange={(evento) => actualizar('subsistema_id', evento.target.value)}
                    >
                      <option value="">Seleccione una universidad</option>
                      {catalogos.subsistemas.map((subsistema) => (
                        <option key={subsistema.id} value={subsistema.id}>
                          {subsistema.nombre} — {subsistema.control_detalle}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="institucion_id">Facultad, plantel o institución</label>
                    <select
                      id="institucion_id"
                      required
                      disabled={!form.subsistema_id}
                      value={form.institucion_id}
                      onChange={(evento) => actualizar('institucion_id', evento.target.value)}
                    >
                      <option value="">
                        {form.subsistema_id
                          ? 'Seleccione la facultad o plantel'
                          : 'Primero seleccione la universidad'}
                      </option>
                      {instituciones.map((institucion) => (
                        <option key={institucion.id} value={institucion.id}>
                          {institucion.nombre} — {institucion.municipio}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {subsistemaSeleccionado && (
                  <div className="selection-summary">
                    <Icon name="building" size={18} />
                    <div>
                      <strong>{subsistemaSeleccionado.nombre}</strong>
                      <span>
                        {subsistemaSeleccionado.control_detalle} · Región{' '}
                        {subsistemaSeleccionado.region}
                        {institucionSeleccionada
                          ? ` · ${institucionSeleccionada.nombre} (${institucionSeleccionada.clave_cct})`
                          : ''}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <div className="form-section">
                <label className="section-label">3. Documento de validación</label>
                <FileDropzone
                  archivo={archivo}
                  onArchivo={setArchivo}
                  onError={setError}
                  disabled={cargando}
                  progreso={progreso}
                />
              </div>

              <div className="form-section">
                <label className="section-label">4. Aviso de privacidad</label>
                {catalogos.aviso && (
                  <details className="privacy-box">
                    <summary>
                      <Icon name="shield" size={17} />
                      Leer el aviso de privacidad (versión {catalogos.aviso.version})
                    </summary>
                    <div className="privacy-box__content">{catalogos.aviso.contenido}</div>
                  </details>
                )}
                <label className="checkbox-field">
                  <input
                    type="checkbox"
                    checked={aceptaAviso}
                    onChange={(evento) => setAceptaAviso(evento.target.checked)}
                  />
                  <span>
                    He leído y acepto el aviso de privacidad para el tratamiento de mis datos
                    personales.
                  </span>
                </label>
              </div>

              {error && (
                <Alert type="error" onClose={() => setError('')}>
                  {error}
                </Alert>
              )}

              <div className="form-actions">
                <button type="submit" className="btn btn--primary" disabled={cargando}>
                  {cargando ? (
                    <>
                      <span className="btn-spinner" aria-hidden="true" />
                      Enviando solicitud…
                    </>
                  ) : (
                    <>
                      Enviar solicitud a la SEV
                      <Icon name="arrowRight" size={18} />
                    </>
                  )}
                </button>
                <Link to="/login" className="btn btn--ghost">
                  Volver al inicio de sesión
                </Link>
              </div>
            </form>
          )}
        </section>
      </div>
    </AuthLayout>
  );
};
