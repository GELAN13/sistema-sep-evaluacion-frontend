/** Captura del cuestionario institucional. */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Alert,
  Badge,
  Card,
  EmptyState,
  PageLoader,
  ProgressBar,
  ScoreBadge
} from '../../components/ui/Ui';
import { Icon } from '../../components/ui/Icon';
import { Modal } from '../../components/ui/Modal';
import { useAuth } from '../../context/AuthContext';
import { ESCALA, calificarPromedio, metaModulo, nombreCortoModulo } from '../../models/evaluacionModel';
import { evaluacionService } from '../../services/evaluacionService';
import { mensajeDeError } from '../../api/axiosClient';
import { formatearFecha, formatearPromedio } from '../../utils/format';
import { ESTADOS_CUESTIONARIO } from '../../utils/constantes';

/** Indica si una respuesta escalar es válida (1 a 5). */
const valorEscalaValido = (valor) => {
  const numero = Number(valor);
  return Number.isInteger(numero) && numero >= 1 && numero <= 5;
};

/** Indica si un reactivo ya tiene una respuesta capturada. */
const tieneRespuesta = (pregunta, valor) => {
  if (pregunta.tipo_respuesta === 'escala') return valorEscalaValido(valor);
  return String(valor ?? '').trim() !== '';
};

export const CuestionarioInstitucion = () => {
  const { usuario } = useAuth();
  const [datos, setDatos] = useState(null);
  const [periodoId, setPeriodoId] = useState('');
  const [moduloActivo, setModuloActivo] = useState(0);
  const [respuestas, setRespuestas] = useState({});
  const [respuestasGuardadas, setRespuestasGuardadas] = useState({});
  const [aceptaAviso, setAceptaAviso] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [errorCarga, setErrorCarga] = useState('');
  const [errorGuardado, setErrorGuardado] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [modalCierre, setModalCierre] = useState(false);
  const [modalGracias, setModalGracias] = useState(false);
  const [modalReapertura, setModalReapertura] = useState(false);
  const [motivoReapertura, setMotivoReapertura] = useState('');
  const [procesando, setProcesando] = useState(false);
  const contenedorRef = useRef(null);

  const cargar = async (periodoSeleccionado = periodoId) => {
    setCargando(true);
    setErrorCarga('');
    try {
      const data = await evaluacionService.obtenerCuestionario(periodoSeleccionado || undefined);
      const valores = {};
      data.rubros.forEach((rubro) => {
        rubro.preguntas.forEach((pregunta) => {
          if (pregunta.tipo_respuesta === 'escala') {
            if (pregunta.valor !== null && pregunta.valor !== undefined) {
              valores[pregunta.id] = Number(pregunta.valor);
            }
          } else if (pregunta.valor_texto) {
            valores[pregunta.id] = String(pregunta.valor_texto);
          }
        });
      });
      setDatos(data);
      setPeriodoId(String(data.periodo.id));
      setRespuestas(valores);
      setRespuestasGuardadas({ ...valores });
      setAceptaAviso(false);
      if (moduloActivo > data.rubros.length - 1) setModuloActivo(0);
    } catch (err) {
      setErrorCarga(mensajeDeError(err, 'No fue posible cargar el cuestionario.'));
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!mensaje) return undefined;
    const temporizador = setTimeout(() => setMensaje(''), 6000);
    return () => clearTimeout(temporizador);
  }, [mensaje]);

  const hayCambios = useMemo(() => {
    const ids = new Set([...Object.keys(respuestas), ...Object.keys(respuestasGuardadas)]);
    return [...ids].some(
      (id) => String(respuestas[id] ?? '') !== String(respuestasGuardadas[id] ?? '')
    );
  }, [respuestas, respuestasGuardadas]);

  useEffect(() => {
    if (!hayCambios) return undefined;
    const advertir = (evento) => {
      evento.preventDefault();
      evento.returnValue = '';
    };
    window.addEventListener('beforeunload', advertir);
    return () => window.removeEventListener('beforeunload', advertir);
  }, [hayCambios]);

  const rubros = datos?.rubros || [];
  const total = datos?.progreso?.total || 0;
  const preguntasTodas = useMemo(() => rubros.flatMap((rubro) => rubro.preguntas), [rubros]);
  const respondidas = preguntasTodas.filter((pregunta) =>
    tieneRespuesta(pregunta, respuestas[pregunta.id])
  ).length;
  const obligatorias = preguntasTodas.filter((pregunta) => pregunta.obligatoria);
  const faltantesObligatorias = obligatorias.filter(
    (pregunta) => !tieneRespuesta(pregunta, respuestas[pregunta.id])
  );
  const completa = faltantesObligatorias.length === 0;

  const respondidasPorRubro = useMemo(() => {
    const mapa = {};
    rubros.forEach((rubro) => {
      mapa[rubro.id] = rubro.preguntas.filter((pregunta) =>
        tieneRespuesta(pregunta, respuestas[pregunta.id])
      ).length;
    });
    return mapa;
  }, [rubros, respuestas]);

  const seleccionarValor = (preguntaId, valor) => {
    setRespuestas((anteriores) => ({ ...anteriores, [preguntaId]: valor }));
    setMensaje('');
    setErrorGuardado('');
  };

  const guardarTodo = async (silencioso = false) => {
    const payload = preguntasTodas
      .map((pregunta) => {
        const valor = respuestas[pregunta.id];
        if (pregunta.tipo_respuesta === 'escala') {
          if (!valorEscalaValido(valor)) return null;
          return { pregunta_id: Number(pregunta.id), valor: Number(valor) };
        }
        const texto = String(valor ?? '').trim();
        if (!texto) return null;
        return { pregunta_id: Number(pregunta.id), valor_texto: texto };
      })
      .filter(Boolean);

    if (payload.length === 0) {
      setErrorGuardado('Responda al menos un reactivo antes de guardar.');
      return false;
    }

    setGuardando(true);
    setErrorGuardado('');
    try {
      const resultado = await evaluacionService.guardarRespuestas(payload);
      setRespuestasGuardadas({ ...respuestas });
      if (!silencioso) {
        setMensaje(
          `Avance guardado: ${resultado.progreso.respondidas} de ${resultado.progreso.total} reactivos (${resultado.progreso.porcentaje}%).`
        );
      }
      await cargar(periodoId);
      if (!silencioso) setMensaje('Avance guardado correctamente.');
      return true;
    } catch (err) {
      setErrorGuardado(mensajeDeError(err, 'No fue posible guardar la evaluación.'));
      return false;
    } finally {
      setGuardando(false);
    }
  };

  const aceptarAviso = async () => {
    if (!aceptaAviso) {
      setErrorGuardado('Marque la casilla para confirmar que leyó y acepta el aviso de privacidad.');
      return;
    }
    setProcesando(true);
    setErrorGuardado('');
    try {
      const resultado = await evaluacionService.aceptarAviso(datos.aviso?.id);
      setMensaje(resultado.mensaje);
      await cargar(periodoId);
    } catch (err) {
      setErrorGuardado(mensajeDeError(err, 'No fue posible registrar la aceptación del aviso.'));
    } finally {
      setProcesando(false);
    }
  };

  const cerrarEvaluacion = async () => {
    if (!completa) {
      setErrorGuardado(
        `Faltan ${faltantesObligatorias.length} reactivo(s) obligatorio(s) por responder.`
      );
      setModalCierre(false);
      return;
    }
    setProcesando(true);
    setErrorGuardado('');
    try {
      if (hayCambios) {
        const guardado = await guardarTodo(true);
        if (!guardado) return;
      }
      const resultado = await evaluacionService.cerrar(Number(periodoId) || undefined);
      setMensaje(resultado.mensaje);
      setModalCierre(false);
      setModalGracias(true);
      await cargar(periodoId);
    } catch (err) {
      setErrorGuardado(mensajeDeError(err, 'No fue posible cerrar la evaluación.'));
      setModalCierre(false);
    } finally {
      setProcesando(false);
    }
  };

  const solicitarReapertura = async () => {
    if (motivoReapertura.trim().length < 15) {
      setErrorGuardado('Explique el motivo de la reapertura con al menos 15 caracteres.');
      return;
    }
    setProcesando(true);
    setErrorGuardado('');
    try {
      const resultado = await evaluacionService.solicitarReapertura(
        motivoReapertura.trim(),
        Number(periodoId) || undefined
      );
      setMensaje(resultado.mensaje);
      setModalReapertura(false);
      setMotivoReapertura('');
      await cargar(periodoId);
    } catch (err) {
      setErrorGuardado(mensajeDeError(err, 'No fue posible solicitar la reapertura.'));
    } finally {
      setProcesando(false);
    }
  };

  const cambiarModulo = (indice) => {
    setModuloActivo(indice);
    contenedorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const cambiarPeriodo = async (evento) => {
    const valor = evento.target.value;
    setPeriodoId(valor);
    setModuloActivo(0);
    await cargar(valor);
  };

  if (cargando && !datos) return <PageLoader label="Cargando cuestionario de autoevaluación…" />;

  if (errorCarga) {
    return (
      <div className="container page">
        <Alert type="error" title="No fue posible abrir la autoevaluación">
          {errorCarga}
          <div className="mt-2">
            <button type="button" className="btn btn--secondary btn--sm" onClick={() => cargar()}>
              <Icon name="refresh" size={16} />
              Reintentar
            </button>
          </div>
        </Alert>
      </div>
    );
  }

  if (!datos) return null;

  if (!rubros.length) {
    return (
      <div className="container page">
        <EmptyState icon="clipboard" title="Instrumento no disponible">
          La SEV aún no ha configurado dimensiones y reactivos para el periodo seleccionado.
        </EmptyState>
      </div>
    );
  }

  const sinAviso = !datos.aviso_aceptado;
  const cerrado = datos.cerrado;
  const puedeEditar = datos.puede_editar;
  const estadoInfo =
    ESTADOS_CUESTIONARIO[datos.cuestionario?.estado || 'SIN_INICIAR'] ||
    ESTADOS_CUESTIONARIO.SIN_INICIAR;
  const avisoVigente = datos.aviso;

  if (sinAviso) {
    return (
      <div className="container page">
        <div className="page-header">
          <div>
            <span className="eyebrow">Autoevaluación institucional · Paso 1 de 2</span>
            <h1>{datos.institucion.nombre}</h1>
            <p>
              Antes de iniciar la captura del instrumento de siete dimensiones, lea y acepte el aviso de
              privacidad vigente para el periodo {datos.periodo.nombre}.
            </p>
          </div>
          <div className="page-header__meta">
            <Badge variant="guinda" dot>
              {datos.institucion.subsistema_nombre}
            </Badge>
            <span>{datos.institucion.municipio}, Veracruz</span>
          </div>
        </div>

        {mensaje && (
          <Alert type="success" onClose={() => setMensaje('')}>
            {mensaje}
          </Alert>
        )}
        {errorGuardado && (
          <Alert type="error" onClose={() => setErrorGuardado('')}>
            {errorGuardado}
          </Alert>
        )}

        <Card
          title="¿Qué se evalúa y a quién va dirigido?"
          subtitle="Información general antes de iniciar la captura."
          icon="info"
        >
          <p>
            El instrumento evalúa el nivel de madurez institucional de su institución en siete
            dimensiones estratégicas (gobernanza, desarrollo académico, investigación, vinculación,
            inclusión, evaluación institucional y vanguardia tecnológica) mediante una escala de 1
            a 5, e incluye un apartado complementario de historial de evaluación externa.
          </p>
          <p>
            Está dirigido a las instituciones de educación superior públicas y privadas con RVOE en
            Veracruz, a través de la persona responsable designada por la institución. La información
            permite a la SEV generar indicadores comparables y orientar planes de mejora.
          </p>
        </Card>

        <Card
          title={avisoVigente?.titulo || 'Aviso de privacidad'}
          subtitle={
            avisoVigente
              ? `Versión ${avisoVigente.version} · publicada ${formatearFecha(avisoVigente.actualizado_en)}`
              : 'Documento de tratamiento de datos personales'
          }
          icon="shield"
        >
          {avisoVigente ? (
            <>
              <div className="aviso-content aviso-content--gate">{avisoVigente.contenido}</div>
              <label className="checkbox-field checkbox-field--highlight">
                <input
                  type="checkbox"
                  checked={aceptaAviso}
                  onChange={(evento) => setAceptaAviso(evento.target.checked)}
                />
                <span>
                  He leído y comprendido el aviso de privacidad. Otorgo mi consentimiento para el
                  tratamiento de mis datos personales conforme a sus finalidades.
                </span>
              </label>
              <div className="form-actions">
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={aceptarAviso}
                  disabled={procesando || !aceptaAviso}
                >
                  {procesando ? (
                    <>
                      <span className="btn-spinner" aria-hidden="true" />
                      Registrando aceptación…
                    </>
                  ) : (
                    <>
                      <Icon name="check" size={18} />
                      Aceptar e iniciar captura
                    </>
                  )}
                </button>
                <Link to="/institucion/panel" className="btn btn--ghost">
                  Volver al panel
                </Link>
              </div>
            </>
          ) : (
            <Alert type="error" title="Aviso no disponible">
              La SEV no ha publicado un aviso de privacidad vigente. No es posible iniciar la captura
              hasta que se publique.
            </Alert>
          )}
        </Card>
      </div>
    );
  }

  // La escala se administra desde la base de datos; si por alguna razón no
  // llega en la respuesta se usa la definición local como respaldo.
  const escalaVigente = (datos.escala?.length ? datos.escala : ESCALA).map((nivel) => ({
    valor: Number(nivel.valor),
    descripcion: nivel.descripcion || nivel.etiqueta || '',
    significado: nivel.significado || ''
  }));
  const etiquetaEscala = Object.fromEntries(
    escalaVigente.map((nivel) => [nivel.valor, nivel.descripcion])
  );
  const significadoEscala = Object.fromEntries(
    escalaVigente.map((nivel) => [nivel.valor, nivel.significado])
  );

  const actual = rubros[moduloActivo];
  const meta = metaModulo(actual?.numero || 1);
  const esComplementario = Boolean(actual?.es_complementario);
  const respondidasActual = actual ? respondidasPorRubro[actual.id] || 0 : 0;
  const totalActual = actual?.preguntas.length || 0;
  const sinGuardar = Object.keys(respuestas).filter(
    (id) => String(respuestas[id] ?? '') !== String(respuestasGuardadas[id] ?? '')
  ).length;
  const progresoPorcentaje = total > 0 ? Math.round((respondidas / total) * 100) : 0;

  return (
    <div className="container page">
      <div className="page-header">
        <div>
          <span className="eyebrow">Autoevaluación institucional</span>
          <h1>{datos.institucion.nombre}</h1>
          <p>
            {datos.institucion.subsistema_nombre} · {datos.institucion.municipio},{' '}
            {datos.institucion.estado}. Instrumento de siete dimensiones con escala de madurez de 1 a
            5 y un apartado complementario de historial de evaluación externa.
          </p>
        </div>
        <div className="page-header__meta">
          <Badge variant={estadoInfo.variante} dot>
            {estadoInfo.etiqueta}
          </Badge>
          <span>Periodo {datos.periodo.nombre}</span>
        </div>
      </div>

      {mensaje && (
        <Alert type="success" onClose={() => setMensaje('')}>
          {mensaje}
        </Alert>
      )}
      {errorGuardado && (
        <Alert type="error" title="Revisar la operación" onClose={() => setErrorGuardado('')}>
          {errorGuardado}
        </Alert>
      )}

      {datos.periodos.length > 1 && (
        <Card title="Periodo de evaluación" icon="filter" className="period-filter">
          <div className="filters filters--compact">
            <div className="field">
              <label htmlFor="periodo-cuestionario">Consultar periodo</label>
              <select id="periodo-cuestionario" value={periodoId} onChange={cambiarPeriodo}>
                {datos.periodos.map((periodo) => (
                  <option key={periodo.id} value={periodo.id}>
                    {periodo.nombre} — {periodo.cuestionario_estado || 'sin iniciar'} ({periodo.estado})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </Card>
      )}

      {cerrado && (
        <Alert type="success" title="Cuestionario cerrado e inmutable">
          La evaluación se cerró el {formatearFecha(datos.cuestionario?.fecha_cierre)}. Si necesita
          corregir información, solicite una reapertura a la SEV.
          <div className="mt-2 row-actions">
            <Link to="/institucion/resultados" className="btn btn--primary btn--sm">
              <Icon name="chart" size={16} />
              Ver resultados
            </Link>
            <button
              type="button"
              className="btn btn--secondary btn--sm"
              onClick={() => {
                setMotivoReapertura('');
                setModalReapertura(true);
              }}
              disabled={Boolean(datos.cuestionario?.reapertura_solicitada_en)}
            >
              <Icon name="refresh" size={16} />
              {datos.cuestionario?.reapertura_solicitada_en
                ? 'Reapertura ya solicitada'
                : 'Solicitar reapertura'}
            </button>
          </div>
        </Alert>
      )}

      {!puedeEditar && !cerrado && (
        <Alert type="info" title="Captura temporalmente deshabilitada">
          El periodo de evaluación no está abierto. Puede consultar la información, pero no modificar
          respuestas hasta que la SEV habilite un nuevo periodo.
        </Alert>
      )}

      <div className="cuestionario-layout">
        <div className="cuestionario-main" ref={contenedorRef}>
          <Card bodyClassName="card__body--flush" className="module-card">
            <div className="module-tabs" role="tablist" aria-label="Dimensiones de evaluación">
              {rubros.map((rubro, indice) => {
                const respondidasRubro = respondidasPorRubro[rubro.id] || 0;
                const obligatoriasRubro = rubro.preguntas.filter((pregunta) => pregunta.obligatoria);
                const completo =
                  obligatoriasRubro.length > 0 &&
                  obligatoriasRubro.every((pregunta) =>
                    tieneRespuesta(pregunta, respuestas[pregunta.id])
                  );
                return (
                  <button
                    type="button"
                    key={rubro.id}
                    role="tab"
                    aria-selected={moduloActivo === indice}
                    className={`module-tab ${moduloActivo === indice ? 'module-tab--activo' : ''} ${
                      rubro.es_complementario ? 'module-tab--externa' : ''
                    }`}
                    onClick={() => cambiarModulo(indice)}
                  >
                    <span
                      className="module-tab__num"
                      style={{ backgroundColor: metaModulo(rubro.numero).color }}
                    >
                      {rubro.numero}
                    </span>
                    <span className="module-tab__label" title={rubro.nombre}>
                      {nombreCortoModulo(rubro.numero, rubro.nombre)}
                    </span>
                    <span className={`module-tab__status ${completo ? 'module-tab__status--ok' : ''}`}>
                      {completo ? <Icon name="check" size={14} /> : `${respondidasRubro}/${rubro.preguntas.length}`}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="module-content">
              <>
                <header className="module-content__head">
                    <div>
                      <span className="eyebrow">
                        {esComplementario
                          ? 'Datos complementarios · no promedian'
                          : `Dimensión ${actual.numero} de ${rubros.length}`}
                      </span>
                      <h2>
                        <span className="module-dot" style={{ background: meta.color }} />
                        {actual.nombre}
                      </h2>
                      <p>{actual.descripcion}</p>
                      {actual.contexto && (
                        <div className="dimension-context">{actual.contexto}</div>
                      )}
                    </div>
                    <div className="module-content__score">
                      <span>{esComplementario ? 'Reactivos contestados' : 'Avance de la dimensión'}</span>
                      <strong>{respondidasActual}</strong>
                      <small>de {totalActual} reactivos</small>
                    </div>
                  </header>

                  <div className="module-progress">
                    <ProgressBar
                      value={Math.round((respondidasActual / totalActual) * 100)}
                      label={`Reactivos respondidos: ${respondidasActual} de ${totalActual}`}
                    />
                  </div>

                  <div className="questions">
                    {actual.preguntas.map((pregunta) => {
                      const tipo = pregunta.tipo_respuesta || 'escala';
                      const valor = respuestas[pregunta.id] ?? '';
                      const respondida = tieneRespuesta(pregunta, valor);
                      const valorSeleccionado =
                        tipo === 'escala' && valorEscalaValido(valor) ? Number(valor) : null;
                      const opciones = pregunta.opciones || [];
                      return (
                        <article
                          className={`question ${respondida ? 'question--respondida' : ''}`}
                          key={pregunta.id}
                        >
                          <div className="question__head">
                            <span className="question__num">{pregunta.numero}</span>
                            <p>
                              {pregunta.texto}
                              {pregunta.obligatoria && (
                                <span className="question__required" title="Reactivo obligatorio">
                                  {' '}
                                  *
                                </span>
                              )}
                            </p>
                            {respondida && (
                              <span className="question__check" title="Reactivo respondido">
                                <Icon name="check" size={15} />
                              </span>
                            )}
                          </div>
                          {pregunta.ayuda && <p className="question__help">{pregunta.ayuda}</p>}

                          {tipo === 'escala' && (
                            <div
                              className="question__scale"
                              role="radiogroup"
                              aria-label={`Valoración del reactivo ${pregunta.numero}`}
                            >
                              <div className="scale-options">
                                {escalaVigente.map((opcion) => (
                                  <button
                                    type="button"
                                    key={opcion.valor}
                                    role="radio"
                                    aria-checked={valorSeleccionado === opcion.valor}
                                    aria-label={`${opcion.valor}, ${opcion.descripcion}`}
                                    title={
                                      opcion.significado
                                        ? `${opcion.descripcion}: ${opcion.significado}`
                                        : opcion.descripcion
                                    }
                                    className={`scale-option ${
                                      valorSeleccionado === opcion.valor ? 'scale-option--activo' : ''
                                    }`}
                                    onClick={() => seleccionarValor(pregunta.id, opcion.valor)}
                                    disabled={!puedeEditar}
                                  >
                                    <span className="scale-option__num">{opcion.valor}</span>
                                    <span className="scale-option__label">{opcion.descripcion}</span>
                                  </button>
                                ))}
                              </div>
                              <div
                                className={`scale-meaning ${
                                  valorSeleccionado ? '' : 'scale-meaning--empty'
                                }`}
                                aria-live="polite"
                              >
                                {valorSeleccionado ? (
                                  <>
                                    <strong>
                                      {valorSeleccionado} · {etiquetaEscala[valorSeleccionado]}
                                    </strong>
                                    {significadoEscala[valorSeleccionado] && (
                                      <p>{significadoEscala[valorSeleccionado]}</p>
                                    )}
                                  </>
                                ) : (
                                  'Seleccione un valor para ver su significado.'
                                )}
                              </div>
                            </div>
                          )}

                          {tipo === 'opcion' && (
                            <div
                              className="option-grid"
                              role="radiogroup"
                              aria-label={`Opciones del reactivo ${pregunta.numero}`}
                            >
                              {opciones.map((opcion) => (
                                <button
                                  type="button"
                                  key={opcion}
                                  role="radio"
                                  aria-checked={String(valor) === opcion}
                                  className={`option-card ${
                                    String(valor) === opcion ? 'option-card--activo' : ''
                                  }`}
                                  onClick={() => seleccionarValor(pregunta.id, opcion)}
                                  disabled={!puedeEditar}
                                >
                                  <span className="option-card__dot" aria-hidden="true" />
                                  <span>{opcion}</span>
                                </button>
                              ))}
                            </div>
                          )}

                          {tipo === 'anio' && (
                            <div className="question__field">
                              {opciones.length > 0 ? (
                                <select
                                  id={`pregunta-${pregunta.id}`}
                                  aria-label={`Año del reactivo ${pregunta.numero}`}
                                  value={String(valor)}
                                  onChange={(evento) =>
                                    seleccionarValor(pregunta.id, evento.target.value)
                                  }
                                  disabled={!puedeEditar}
                                >
                                  <option value="">Seleccione un año</option>
                                  {opciones.map((opcion) => (
                                    <option key={opcion} value={opcion}>
                                      {opcion}
                                    </option>
                                  ))}
                                </select>
                              ) : (
                                <input
                                  id={`pregunta-${pregunta.id}`}
                                  type="number"
                                  inputMode="numeric"
                                  min="1900"
                                  max={new Date().getFullYear() + 1}
                                  aria-label={`Año del reactivo ${pregunta.numero}`}
                                  placeholder="Escriba el año"
                                  value={valor}
                                  onChange={(evento) =>
                                    seleccionarValor(pregunta.id, evento.target.value)
                                  }
                                  disabled={!puedeEditar}
                                />
                              )}
                            </div>
                          )}

                          {tipo === 'texto' && (
                            <div className="question__field">
                              <textarea
                                id={`pregunta-${pregunta.id}`}
                                rows={3}
                                maxLength={2000}
                                aria-label={`Respuesta del reactivo ${pregunta.numero}`}
                                placeholder="Escriba su respuesta"
                                value={valor}
                                onChange={(evento) =>
                                  seleccionarValor(pregunta.id, evento.target.value)
                                }
                                disabled={!puedeEditar}
                              />
                            </div>
                          )}
                        </article>
                      );
                    })}
                  </div>

                  <div className="module-nav">
                    <button
                      type="button"
                      className="btn btn--secondary"
                      disabled={moduloActivo === 0}
                      onClick={() => cambiarModulo(moduloActivo - 1)}
                    >
                      <Icon name="arrowLeft" size={17} />
                      Dimensión anterior
                    </button>

                    <button
                      type="button"
                      className="btn btn--primary"
                      onClick={() => guardarTodo()}
                      disabled={guardando || !puedeEditar}
                    >
                      {guardando ? (
                        <>
                          <span className="btn-spinner" aria-hidden="true" />
                          Guardando…
                        </>
                      ) : (
                        <>
                          <Icon name="check" size={17} />
                          Guardar avance
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      className="btn btn--secondary"
                      onClick={() => cambiarModulo(moduloActivo + 1)}
                      disabled={moduloActivo >= rubros.length - 1}
                    >
                      Siguiente:{' '}
                      {rubros[moduloActivo + 1]?.es_complementario
                        ? 'datos complementarios'
                        : 'dimensión'}
                      <Icon name="arrowRight" size={17} />
                    </button>
                  </div>
                </>
            </div>
          </Card>
        </div>

        <aside className="cuestionario-side">
          <Card title="Avance de la autoevaluación" icon="clipboard" className="side-card">
            <div className="progress-hero">
              <div className="progress-hero__value">{progresoPorcentaje}%</div>
              <ProgressBar value={progresoPorcentaje} />
              <p>
                {respondidas} de {total} reactivos respondidos
              </p>
            </div>

            {hayCambios && (
              <div className="unsaved-note">
                <Icon name="alert" size={16} />
                <span>{sinGuardar} respuesta(s) sin guardar. Use “Guardar avance”.</span>
              </div>
            )}

            <button
              type="button"
              className="btn btn--primary btn--block"
              onClick={() => guardarTodo()}
              disabled={guardando || !puedeEditar}
            >
              {guardando ? 'Guardando…' : 'Guardar respuestas'}
            </button>

            {puedeEditar && (
              <button
                type="button"
                className={`btn btn--block ${completa ? 'btn--secondary' : 'btn--ghost'}`}
                onClick={() => setModalCierre(true)}
                disabled={!completa}
                title={
                  !completa
                    ? `Faltan ${faltantesObligatorias.length} reactivos obligatorios por responder`
                    : ''
                }
              >
                <Icon name="lock" size={16} />
                Cerrar evaluación
              </button>
            )}

            <dl className="side-meta">
              <div>
                <dt>Periodo</dt>
                <dd>{datos.periodo.nombre}</dd>
              </div>
              <div>
                <dt>Estado</dt>
                <dd>
                  <Badge variant={estadoInfo.variante} dot>
                    {estadoInfo.etiqueta}
                  </Badge>
                </dd>
              </div>
              <div>
                <dt>Último cierre</dt>
                <dd>{formatearFecha(datos.cuestionario?.fecha_cierre)}</dd>
              </div>
            </dl>
          </Card>

          <Card title="Avance por dimensión" icon="chart" className="side-card">
            <div className="side-results">
              {rubros.map((rubro, indice) => {
                const respondidasRubro = respondidasPorRubro[rubro.id] || 0;
                return (
                  <button
                    type="button"
                    key={rubro.id}
                    className="side-result"
                    onClick={() => cambiarModulo(indice)}
                  >
                    <span>{rubro.nombre}</span>
                    <strong>
                      {respondidasRubro}/{rubro.preguntas.length}
                    </strong>
                  </button>
                );
              })}
            </div>
          </Card>

          <Card title="Escala de madurez" icon="info" className="side-card">
            <ol className="scale-legend">
              {escalaVigente.map((opcion) => (
                <li key={opcion.valor}>
                  <span>{opcion.valor}</span>
                  <div className="scale-legend__text">
                    <strong>{opcion.descripcion}</strong>
                    {opcion.significado && (
                      <small className="scale-legend__meaning">{opcion.significado}</small>
                    )}
                  </div>
                </li>
              ))}
            </ol>
            <p className="scale-legend__note">
              1 representa una condición inexistente o no documentada; 5 una práctica evaluada y en
              mejora continua.
            </p>
          </Card>

          {datos.cuestionario && (
            <Card title="Trazabilidad" icon="document" className="side-card">
              <dl className="side-meta">
                <div>
                  <dt>Responsable</dt>
                  <dd>{datos.cuestionario.persona_responsable}</dd>
                </div>
                <div>
                  <dt>Cargo</dt>
                  <dd>{datos.cuestionario.cargo_responsable}</dd>
                </div>
                <div>
                  <dt>Reaperturas</dt>
                  <dd>{datos.cuestionario.veces_reaperturado}</dd>
                </div>
                {datos.cuestionario.motivo_reapertura && (
                  <div>
                    <dt>Motivo de reapertura</dt>
                    <dd>{datos.cuestionario.motivo_reapertura}</dd>
                  </div>
                )}
              </dl>
            </Card>
          )}
        </aside>
      </div>

      <Modal
        open={modalCierre}
        onClose={() => {
          if (!procesando) setModalCierre(false);
        }}
        title="Cerrar evaluación institucional"
        subtitle={`${datos.institucion.nombre} · ${datos.periodo.nombre}`}
        footer={
          <>
            <button
              type="button"
              className="btn btn--secondary"
              onClick={() => setModalCierre(false)}
              disabled={procesando}
            >
              Cancelar
            </button>
            <button
              type="button"
              className="btn btn--primary"
              onClick={cerrarEvaluacion}
              disabled={procesando}
            >
              {procesando ? 'Cerrando…' : 'Confirmar cierre'}
            </button>
          </>
        }
      >
        <p>
          Al confirmar, el cuestionario quedará <strong>cerrado e inmutable</strong>. No podrá modificar
          sus respuestas hasta que la SEV autorice una reapertura.
        </p>
        <p className="modal__hint">
          Reactivos obligatorios respondidos: {obligatorias.length - faltantesObligatorias.length} de{' '}
          {obligatorias.length}. Reactivos totales contestados: {respondidas} de {total}.
        </p>
      </Modal>

      <Modal
        open={modalGracias}
        onClose={() => setModalGracias(false)}
        title="¡Gracias por su participación!"
        subtitle={`${datos.institucion.nombre} · ${datos.periodo.nombre}`}
        size="sm"
        footer={
          <>
            <button
              type="button"
              className="btn btn--secondary"
              onClick={() => setModalGracias(false)}
            >
              Cerrar
            </button>
            <Link to="/institucion/resultados" className="btn btn--primary">
              <Icon name="chart" size={16} />
              Ver resultados
            </Link>
          </>
        }
      >
        <div className="gracias-modal">
          <span className="gracias-modal__icon" aria-hidden="true">
            <Icon name="check" size={30} />
          </span>
          <p>
            Su evaluación institucional se registró y cerró correctamente. La información será
            utilizada por la Secretaría de Educación de Veracruz para integrar los indicadores de
            madurez institucional y orientar acciones de acompañamiento.
          </p>
          <p className="modal__hint">
            Puede cerrar esta ventana con la “X” o consultar sus resultados en cualquier momento.
          </p>
        </div>
      </Modal>

      <Modal
        open={modalReapertura}
        onClose={() => {
          if (!procesando) setModalReapertura(false);
        }}
        title="Solicitar reapertura"
        subtitle={`${datos.institucion.nombre} · ${datos.periodo.nombre}`}
        footer={
          <>
            <button
              type="button"
              className="btn btn--secondary"
              onClick={() => setModalReapertura(false)}
              disabled={procesando}
            >
              Cancelar
            </button>
            <button
              type="button"
              className="btn btn--primary"
              onClick={solicitarReapertura}
              disabled={procesando}
            >
              {procesando ? 'Enviando…' : 'Enviar solicitud'}
            </button>
          </>
        }
      >
        <div className="field">
          <label htmlFor="motivo-reapertura">Motivo de la reapertura</label>
          <textarea
            id="motivo-reapertura"
            rows={4}
            minLength={15}
            maxLength={1000}
            value={motivoReapertura}
            onChange={(evento) => setMotivoReapertura(evento.target.value)}
            placeholder="Explique qué información requiere corregir y por qué."
          />
          <span className="field__hint">
            La SEV revisará la solicitud y notificará la resolución por correo.
          </span>
        </div>
      </Modal>
    </div>
  );
};

export default CuestionarioInstitucion;
