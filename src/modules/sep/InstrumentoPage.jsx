/** Gestión del instrumento de evaluación. */
import { useEffect, useState } from 'react';
import { Alert, Badge, Card, EmptyState, PageLoader } from '../../components/ui/Ui';
import { Icon } from '../../components/ui/Icon';
import { Modal } from '../../components/ui/Modal';
import { periodosService } from '../../services/periodosService';
import { mensajeDeError } from '../../api/axiosClient';
import { metaModulo } from '../../models/evaluacionModel';
import { formatearFecha } from '../../utils/format';

const TIPOS_RESPUESTA = [
  { valor: 'escala', etiqueta: 'Escala de madurez (1 a 5)' },
  { valor: 'opcion', etiqueta: 'Opción múltiple' },
  { valor: 'anio', etiqueta: 'Año' },
  { valor: 'texto', etiqueta: 'Texto libre' }
];

const etiquetaTipo = (tipo) =>
  TIPOS_RESPUESTA.find((opcion) => opcion.valor === tipo)?.etiqueta || 'Escala';

const PREGUNTA_NUEVA = {
  texto: '',
  tipo_respuesta: 'escala',
  opcionesTexto: '',
  obligatoria: true,
  ayuda: ''
};

export const InstrumentoPage = () => {
  const [vista, setVista] = useState('rubros');
  const [rubros, setRubros] = useState([]);
  const [escala, setEscala] = useState([]);
  const [escalaOriginal, setEscalaOriginal] = useState([]);
  const [aviso, setAviso] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [errorAccion, setErrorAccion] = useState('');
  const [rubroEdit, setRubroEdit] = useState(null);
  const [preguntaEdit, setPreguntaEdit] = useState(null);
  const [nuevaPregunta, setNuevaPregunta] = useState(null);
  const [avisoEdit, setAvisoEdit] = useState(null);
  const [procesando, setProcesando] = useState(false);

  const cargar = async () => {
    setCargando(true);
    setError('');
    try {
      const [rubrosData, avisoData, escalaData] = await Promise.all([
        periodosService.instrumento(),
        periodosService.aviso(),
        periodosService.escala()
      ]);
      setRubros(rubrosData);
      setAviso(avisoData);
      setEscala(escalaData || []);
      setEscalaOriginal((escalaData || []).map((nivel) => ({ ...nivel })));
    } catch (err) {
      setError(mensajeDeError(err, 'No fue posible cargar el instrumento de evaluación.'));
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargar();
  }, []);

  useEffect(() => {
    if (!mensaje) return undefined;
    const temporizador = setTimeout(() => setMensaje(''), 6000);
    return () => clearTimeout(temporizador);
  }, [mensaje]);

  const guardarRubro = async (evento) => {
    evento.preventDefault();
    setProcesando(true);
    setErrorAccion('');
    try {
      const resultado = await periodosService.actualizarRubro(rubroEdit.id, {
        nombre: rubroEdit.nombre,
        descripcion: rubroEdit.descripcion,
        contexto: rubroEdit.contexto,
        activo: rubroEdit.activo
      });
      setMensaje(resultado.mensaje);
      setRubroEdit(null);
      cargar();
    } catch (err) {
      setErrorAccion(mensajeDeError(err, 'No fue posible actualizar el rubro.'));
    } finally {
      setProcesando(false);
    }
  };

  const guardarPregunta = async (evento) => {
    evento.preventDefault();
    setProcesando(true);
    setErrorAccion('');
    try {
      const opciones = String(preguntaEdit.opcionesTexto || '')
        .split(/\r?\n/)
        .map((opcion) => opcion.trim())
        .filter(Boolean);
      const resultado = await periodosService.actualizarPregunta(preguntaEdit.id, {
        texto: preguntaEdit.texto,
        tipo_respuesta: preguntaEdit.tipo_respuesta,
        opciones: ['opcion', 'anio'].includes(preguntaEdit.tipo_respuesta) ? opciones : [],
        obligatoria: Boolean(preguntaEdit.obligatoria),
        ayuda: preguntaEdit.ayuda || '',
        activo: preguntaEdit.activo
      });
      setMensaje(resultado.mensaje);
      setPreguntaEdit(null);
      cargar();
    } catch (err) {
      setErrorAccion(mensajeDeError(err, 'No fue posible actualizar el reactivo.'));
    } finally {
      setProcesando(false);
    }
  };

  const crearPregunta = async (evento) => {
    evento.preventDefault();
    setProcesando(true);
    setErrorAccion('');
    try {
      const opciones = String(nuevaPregunta.opcionesTexto || '')
        .split(/\r?\n/)
        .map((opcion) => opcion.trim())
        .filter(Boolean);
      const resultado = await periodosService.agregarPregunta(nuevaPregunta.rubroId, {
        texto: nuevaPregunta.texto,
        tipo_respuesta: nuevaPregunta.tipo_respuesta,
        opciones: ['opcion', 'anio'].includes(nuevaPregunta.tipo_respuesta) ? opciones : [],
        obligatoria: Boolean(nuevaPregunta.obligatoria),
        ayuda: nuevaPregunta.ayuda || ''
      });
      setMensaje(resultado.mensaje);
      setNuevaPregunta(null);
      cargar();
    } catch (err) {
      setErrorAccion(mensajeDeError(err, 'No fue posible agregar el reactivo.'));
    } finally {
      setProcesando(false);
    }
  };

  const actualizarNivelLocal = (valor, campo, texto) => {
    setEscala((actual) =>
      actual.map((nivel) => (nivel.valor === valor ? { ...nivel, [campo]: texto } : nivel))
    );
  };

  const guardarEscala = async () => {
    setProcesando(true);
    setErrorAccion('');
    try {
      const cambios = escala.filter((nivel) => {
        const original = escalaOriginal.find((item) => item.valor === nivel.valor);
        return (
          !original ||
          original.descripcion !== nivel.descripcion ||
          (original.significado || '') !== (nivel.significado || '')
        );
      });

      if (!cambios.length) {
        setMensaje('No hay cambios pendientes en la escala de madurez.');
        return;
      }

      for (const nivel of cambios) {
        await periodosService.actualizarEscala(nivel.valor, {
          descripcion: nivel.descripcion,
          significado: nivel.significado
        });
      }

      setEscalaOriginal(escala.map((nivel) => ({ ...nivel })));
      setMensaje('Escala de madurez actualizada correctamente.');
    } catch (err) {
      setErrorAccion(mensajeDeError(err, 'No fue posible actualizar la escala de madurez.'));
    } finally {
      setProcesando(false);
    }
  };

  const publicarAviso = async (evento) => {
    evento.preventDefault();
    setProcesando(true);
    setErrorAccion('');
    try {
      const resultado = await periodosService.publicarAviso({
        titulo: avisoEdit.titulo,
        contenido: avisoEdit.contenido,
        version: avisoEdit.version
      });
      setMensaje(resultado.mensaje);
      setAvisoEdit(null);
      cargar();
    } catch (err) {
      setErrorAccion(mensajeDeError(err, 'No fue posible publicar el aviso.'));
    } finally {
      setProcesando(false);
    }
  };

  if (cargando) return <PageLoader label="Cargando instrumento de evaluación…" />;

  const totalPreguntas = rubros.reduce((suma, rubro) => suma + rubro.preguntas.length, 0);
  const totalActivas = rubros.reduce(
    (suma, rubro) => suma + rubro.preguntas.filter((pregunta) => pregunta.activo).length,
    0
  );

  return (
    <div className="container page">
      <div className="page-header">
        <div>
          <span className="eyebrow">Gobierno del instrumento · SEV</span>
          <h1>Instrumento de evaluación</h1>
          <p>
            Administre las siete dimensiones estratégicas, el apartado complementario de evaluación
            externa, sus reactivos, la escala de madurez y el aviso de privacidad vigente. Los cambios
            afectan los cuestionarios que se abran a partir de este momento.
          </p>
        </div>
        <div className="page-header__meta">
          <Badge variant="guinda" dot>
            {rubros.filter((rubro) => !rubro.es_complementario).length} dimensiones · {totalActivas}{' '}
            reactivos activos
          </Badge>
          <span>Versión del instrumento 1.0</span>
        </div>
      </div>

      {mensaje && (
        <Alert type="success" onClose={() => setMensaje('')}>
          {mensaje}
        </Alert>
      )}
      {error && (
        <Alert type="error" title="Error al cargar el instrumento" onClose={() => setError('')}>
          {error}
          <div className="mt-2">
            <button type="button" className="btn btn--secondary btn--sm" onClick={cargar}>
              <Icon name="refresh" size={16} />
              Reintentar
            </button>
          </div>
        </Alert>
      )}
      {errorAccion && (
        <Alert type="error" title="No fue posible completar la acción" onClose={() => setErrorAccion('')}>
          {errorAccion}
        </Alert>
      )}

      <div className="tab-switcher" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={vista === 'rubros'}
          className={`tab-switcher__btn ${vista === 'rubros' ? 'tab-switcher__btn--active' : ''}`}
          onClick={() => setVista('rubros')}
        >
          <Icon name="clipboard" size={17} />
          Dimensiones y reactivos
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={vista === 'escala'}
          className={`tab-switcher__btn ${vista === 'escala' ? 'tab-switcher__btn--active' : ''}`}
          onClick={() => setVista('escala')}
        >
          <Icon name="chart" size={17} />
          Escala de madurez
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={vista === 'aviso'}
          className={`tab-switcher__btn ${vista === 'aviso' ? 'tab-switcher__btn--active' : ''}`}
          onClick={() => setVista('aviso')}
        >
          <Icon name="shield" size={17} />
          Aviso de privacidad
        </button>
      </div>

      {vista === 'rubros' ? (
        <>
          <div className="instrumento-meta">
            <span>
              <strong>{totalPreguntas}</strong> reactivos registrados
            </span>
            <span>
              <strong>{totalActivas}</strong> activos para captura
            </span>
            <span>Escala de madurez de 1 a 5</span>
          </div>

          {rubros.map((rubro) => {
            const meta = metaModulo(rubro.numero);
            const activos = rubro.preguntas.filter((pregunta) => pregunta.activo).length;
            return (
              <Card
                key={rubro.id}
                className="rubro-card"
                title={`${rubro.numero}. ${rubro.nombre}`}
                subtitle={rubro.descripcion}
                icon={meta.icono}
                actions={
                  <>
                    <Badge variant={rubro.activo ? 'excelente' : 'neutral'} dot>
                      {rubro.activo ? 'Activo' : 'Inactivo'}
                    </Badge>
                    <button
                      type="button"
                      className="btn btn--ghost btn--sm"
                      onClick={() => {
                        setRubroEdit({ ...rubro });
                        setErrorAccion('');
                      }}
                    >
                      <Icon name="document" size={15} />
                      Editar dimensión
                    </button>
                    <button
                      type="button"
                      className="btn btn--secondary btn--sm"
                      onClick={() => {
                        setNuevaPregunta({ rubroId: rubro.id, ...PREGUNTA_NUEVA });
                        setErrorAccion('');
                      }}
                    >
                      <Icon name="clipboard" size={15} />
                      Agregar reactivo
                    </button>
                  </>
                }
              >
                <div className="rubro-card__summary">
                  <span>
                    {activos} de {rubro.preguntas.length} reactivos activos
                  </span>
                </div>
                {rubro.contexto && <div className="dimension-context">{rubro.contexto}</div>}
                <ol className="reactivos-list">
                  {rubro.preguntas.map((pregunta) => (
                    <li key={pregunta.id} className={pregunta.activo ? '' : 'reactivos-list__item--off'}>
                      <span className="reactivos-list__num">{pregunta.numero}</span>
                      <p>{pregunta.texto}</p>
                      <div className="reactivos-list__actions">
                        <Badge variant="neutral">{etiquetaTipo(pregunta.tipo_respuesta)}</Badge>
                        {!pregunta.obligatoria && <Badge variant="neutral">Opcional</Badge>}
                        <Badge variant={pregunta.activo ? 'proceso' : 'neutral'}>
                          {pregunta.activo ? 'Activo' : 'Inactivo'}
                        </Badge>
                        <button
                          type="button"
                          className="btn btn--ghost btn--sm"
                          onClick={() => {
                            setPreguntaEdit({
                              ...pregunta,
                              opcionesTexto: (pregunta.opciones || []).join('\n')
                            });
                            setErrorAccion('');
                          }}
                        >
                          Editar
                        </button>
                      </div>
                    </li>
                  ))}
                </ol>
              </Card>
            );
          })}
        </>
      ) : vista === 'escala' ? (
        <Card
          title="Escala de madurez institucional"
          subtitle="Cada valor de la escala tiene una etiqueta corta y un significado que se muestra como subtítulo al responder el cuestionario."
          icon="chart"
          actions={
            <button
              type="button"
              className="btn btn--primary btn--sm"
              onClick={guardarEscala}
              disabled={procesando}
            >
              <Icon name="check" size={16} />
              {procesando ? 'Guardando…' : 'Guardar escala'}
            </button>
          }
        >
          <div className="escala-editor">
            {escala.map((nivel) => (
              <div className="escala-editor__row" key={nivel.valor}>
                <span className="escala-editor__valor">{nivel.valor}</span>
                <div className="escala-editor__fields">
                  <div className="field">
                    <label htmlFor={`nivel-descripcion-${nivel.valor}`}>Etiqueta corta</label>
                    <input
                      id={`nivel-descripcion-${nivel.valor}`}
                      type="text"
                      maxLength={150}
                      value={nivel.descripcion || ''}
                      onChange={(e) =>
                        actualizarNivelLocal(nivel.valor, 'descripcion', e.target.value)
                      }
                    />
                  </div>
                  <div className="field">
                    <label htmlFor={`nivel-significado-${nivel.valor}`}>
                      Significado legible (subtítulo del cuestionario)
                    </label>
                    <textarea
                      id={`nivel-significado-${nivel.valor}`}
                      rows={3}
                      maxLength={2000}
                      value={nivel.significado || ''}
                      onChange={(e) =>
                        actualizarNivelLocal(nivel.valor, 'significado', e.target.value)
                      }
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      ) : (
        <Card
          title="Aviso de privacidad vigente"
          subtitle="Todo responsable debe aceptarlo antes de iniciar la captura del cuestionario."
          icon="shield"
          actions={
            <button
              type="button"
              className="btn btn--primary btn--sm"
              onClick={() => {
                setAvisoEdit({
                  titulo: aviso?.titulo || '',
                  contenido: aviso?.contenido || '',
                  version: aviso?.version || '2.0'
                });
                setErrorAccion('');
              }}
            >
              <Icon name="document" size={16} />
              Publicar nueva versión
            </button>
          }
        >
          {aviso ? (
            <>
              <div className="aviso-meta">
                <div>
                  <span className="detail-label">Título</span>
                  <strong>{aviso.titulo}</strong>
                </div>
                <div>
                  <span className="detail-label">Versión</span>
                  <Badge variant="guinda">{aviso.version}</Badge>
                </div>
                <div>
                  <span className="detail-label">Publicado</span>
                  <strong>{formatearFecha(aviso.actualizado_en)}</strong>
                </div>
              </div>
              <div className="aviso-content">{aviso.contenido}</div>
            </>
          ) : (
            <EmptyState icon="shield" title="Sin aviso publicado">
              Publique el aviso de privacidad para habilitar la captura institucional.
            </EmptyState>
          )}
        </Card>
      )}

      {/* Editar rubro */}
      <Modal
        open={Boolean(rubroEdit)}
        onClose={() => {
          if (!procesando) setRubroEdit(null);
        }}
        title="Editar dimensión"
        subtitle={rubroEdit ? `Dimensión ${rubroEdit.numero}` : ''}
        footer={
          <>
            <button
              type="button"
              className="btn btn--secondary"
              onClick={() => setRubroEdit(null)}
              disabled={procesando}
            >
              Cancelar
            </button>
            <button type="submit" form="form-rubro" className="btn btn--primary" disabled={procesando}>
              {procesando ? 'Guardando…' : 'Guardar cambios'}
            </button>
          </>
        }
      >
        <form id="form-rubro" className="form" onSubmit={guardarRubro}>
          <div className="field">
            <label htmlFor="rubro-nombre">Nombre de la dimensión</label>
            <input
              id="rubro-nombre"
              type="text"
              required
              minLength={5}
              maxLength={180}
              value={rubroEdit?.nombre || ''}
              onChange={(e) => setRubroEdit((actual) => ({ ...actual, nombre: e.target.value }))}
            />
          </div>
          <div className="field">
            <label htmlFor="rubro-descripcion">Descripción corta</label>
            <textarea
              id="rubro-descripcion"
              rows={3}
              minLength={10}
              maxLength={2000}
              value={rubroEdit?.descripcion || ''}
              onChange={(e) => setRubroEdit((actual) => ({ ...actual, descripcion: e.target.value }))}
            />
            <span className="field__hint">Se muestra como síntesis en listados y tableros.</span>
          </div>
          <div className="field">
            <label htmlFor="rubro-contexto">Explicación de la dimensión</label>
            <textarea
              id="rubro-contexto"
              rows={7}
              minLength={20}
              maxLength={4000}
              value={rubroEdit?.contexto || ''}
              onChange={(e) => setRubroEdit((actual) => ({ ...actual, contexto: e.target.value }))}
              placeholder="Explique qué acredita esta dimensión y qué evidencia institucional comprueba."
            />
            <span className="field__hint">
              Este texto aparece debajo del título de la dimensión en el cuestionario.
            </span>
          </div>
          <label className="checkbox-field">
            <input
              type="checkbox"
              checked={Boolean(rubroEdit?.activo)}
              onChange={(e) => setRubroEdit((actual) => ({ ...actual, activo: e.target.checked }))}
            />
            <span>Dimensión activa para nuevos cuestionarios</span>
          </label>
        </form>
      </Modal>

      {/* Editar reactivo */}
      <Modal
        open={Boolean(preguntaEdit)}
        onClose={() => {
          if (!procesando) setPreguntaEdit(null);
        }}
        title="Editar reactivo"
        subtitle={preguntaEdit ? `Reactivo ${preguntaEdit.numero}` : ''}
        size="lg"
        footer={
          <>
            <button
              type="button"
              className="btn btn--secondary"
              onClick={() => setPreguntaEdit(null)}
              disabled={procesando}
            >
              Cancelar
            </button>
            <button type="submit" form="form-pregunta" className="btn btn--primary" disabled={procesando}>
              {procesando ? 'Guardando…' : 'Guardar reactivo'}
            </button>
          </>
        }
      >
        <form id="form-pregunta" className="form" onSubmit={guardarPregunta}>
          <div className="field">
            <label htmlFor="pregunta-texto">Texto del reactivo</label>
            <textarea
              id="pregunta-texto"
              rows={5}
              required
              minLength={15}
              maxLength={1000}
              value={preguntaEdit?.texto || ''}
              onChange={(e) => setPreguntaEdit((actual) => ({ ...actual, texto: e.target.value }))}
            />
          </div>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="pregunta-tipo">Tipo de respuesta</label>
              <select
                id="pregunta-tipo"
                value={preguntaEdit?.tipo_respuesta || 'escala'}
                onChange={(e) =>
                  setPreguntaEdit((actual) => ({ ...actual, tipo_respuesta: e.target.value }))
                }
              >
                {TIPOS_RESPUESTA.map((tipo) => (
                  <option key={tipo.valor} value={tipo.valor}>
                    {tipo.etiqueta}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="pregunta-ayuda">Texto de ayuda (opcional)</label>
              <input
                id="pregunta-ayuda"
                type="text"
                maxLength={255}
                value={preguntaEdit?.ayuda || ''}
                onChange={(e) => setPreguntaEdit((actual) => ({ ...actual, ayuda: e.target.value }))}
                placeholder="Instrucción breve para responder."
              />
            </div>
          </div>
          {['opcion', 'anio'].includes(preguntaEdit?.tipo_respuesta) && (
            <div className="field">
              <label htmlFor="pregunta-opciones">Opciones de respuesta (una por línea)</label>
              <textarea
                id="pregunta-opciones"
                rows={5}
                value={preguntaEdit?.opcionesTexto || ''}
                onChange={(e) =>
                  setPreguntaEdit((actual) => ({ ...actual, opcionesTexto: e.target.value }))
                }
                placeholder={'Sí\nNo\nEn proceso'}
              />
              <span className="field__hint">
                Para el tipo “Año” puede capturar los años disponibles o dejarlo vacío para captura
                libre.
              </span>
            </div>
          )}
          <label className="checkbox-field">
            <input
              type="checkbox"
              checked={Boolean(preguntaEdit?.obligatoria)}
              onChange={(e) =>
                setPreguntaEdit((actual) => ({ ...actual, obligatoria: e.target.checked }))
              }
            />
            <span>Reactivo obligatorio para cerrar la evaluación</span>
          </label>
          <label className="checkbox-field">
            <input
              type="checkbox"
              checked={Boolean(preguntaEdit?.activo)}
              onChange={(e) => setPreguntaEdit((actual) => ({ ...actual, activo: e.target.checked }))}
            />
            <span>Reactivo activo para captura</span>
          </label>
        </form>
      </Modal>

      {/* Nuevo reactivo */}
      <Modal
        open={Boolean(nuevaPregunta)}
        onClose={() => {
          if (!procesando) setNuevaPregunta(null);
        }}
        title="Agregar reactivo"
        subtitle={
          rubros.find((rubro) => rubro.id === nuevaPregunta?.rubroId)?.nombre || 'Nuevo reactivo'
        }
        size="lg"
        footer={
          <>
            <button
              type="button"
              className="btn btn--secondary"
              onClick={() => setNuevaPregunta(null)}
              disabled={procesando}
            >
              Cancelar
            </button>
            <button type="submit" form="form-nueva-pregunta" className="btn btn--primary" disabled={procesando}>
              {procesando ? 'Agregando…' : 'Agregar reactivo'}
            </button>
          </>
        }
      >
        <form id="form-nueva-pregunta" className="form" onSubmit={crearPregunta}>
          <div className="field">
            <label htmlFor="nueva-pregunta-texto">Texto del reactivo</label>
            <textarea
              id="nueva-pregunta-texto"
              rows={5}
              required
              minLength={15}
              maxLength={1000}
              value={nuevaPregunta?.texto || ''}
              onChange={(e) => setNuevaPregunta((actual) => ({ ...actual, texto: e.target.value }))}
              placeholder="Escriba una pregunta que pueda responderse con la escala de madurez de 1 a 5."
            />
            <span className="field__hint">
              El reactivo se añadirá con el siguiente número consecutivo del rubro.
            </span>
          </div>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="nueva-pregunta-tipo">Tipo de respuesta</label>
              <select
                id="nueva-pregunta-tipo"
                value={nuevaPregunta?.tipo_respuesta || 'escala'}
                onChange={(e) =>
                  setNuevaPregunta((actual) => ({ ...actual, tipo_respuesta: e.target.value }))
                }
              >
                {TIPOS_RESPUESTA.map((tipo) => (
                  <option key={tipo.valor} value={tipo.valor}>
                    {tipo.etiqueta}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="nueva-pregunta-ayuda">Texto de ayuda (opcional)</label>
              <input
                id="nueva-pregunta-ayuda"
                type="text"
                maxLength={255}
                value={nuevaPregunta?.ayuda || ''}
                onChange={(e) => setNuevaPregunta((actual) => ({ ...actual, ayuda: e.target.value }))}
                placeholder="Instrucción breve para responder."
              />
            </div>
          </div>
          {['opcion', 'anio'].includes(nuevaPregunta?.tipo_respuesta) && (
            <div className="field">
              <label htmlFor="nueva-pregunta-opciones">Opciones de respuesta (una por línea)</label>
              <textarea
                id="nueva-pregunta-opciones"
                rows={5}
                value={nuevaPregunta?.opcionesTexto || ''}
                onChange={(e) =>
                  setNuevaPregunta((actual) => ({ ...actual, opcionesTexto: e.target.value }))
                }
                placeholder={'Sí\nNo\nEn proceso'}
              />
            </div>
          )}
          <label className="checkbox-field">
            <input
              type="checkbox"
              checked={Boolean(nuevaPregunta?.obligatoria)}
              onChange={(e) =>
                setNuevaPregunta((actual) => ({ ...actual, obligatoria: e.target.checked }))
              }
            />
            <span>Reactivo obligatorio para cerrar la evaluación</span>
          </label>
        </form>
      </Modal>

      {/* Publicar aviso */}
      <Modal
        open={Boolean(avisoEdit)}
        onClose={() => {
          if (!procesando) setAvisoEdit(null);
        }}
        title="Publicar aviso de privacidad"
        subtitle="La versión publicada sustituye a la vigente y será obligatoria en la captura."
        size="lg"
        footer={
          <>
            <button
              type="button"
              className="btn btn--secondary"
              onClick={() => setAvisoEdit(null)}
              disabled={procesando}
            >
              Cancelar
            </button>
            <button type="submit" form="form-aviso" className="btn btn--primary" disabled={procesando}>
              {procesando ? 'Publicando…' : 'Publicar aviso'}
            </button>
          </>
        }
      >
        <form id="form-aviso" className="form" onSubmit={publicarAviso}>
          <div className="form-grid form-grid--title">
            <div className="field">
              <label htmlFor="aviso-version">Versión</label>
              <input
                id="aviso-version"
                type="text"
                required
                maxLength={20}
                value={avisoEdit?.version || ''}
                onChange={(e) => setAvisoEdit((actual) => ({ ...actual, version: e.target.value }))}
              />
            </div>
            <div className="field">
              <label htmlFor="aviso-titulo">Título</label>
              <input
                id="aviso-titulo"
                type="text"
                required
                minLength={8}
                maxLength={180}
                value={avisoEdit?.titulo || ''}
                onChange={(e) => setAvisoEdit((actual) => ({ ...actual, titulo: e.target.value }))}
              />
            </div>
          </div>
          <div className="field">
            <label htmlFor="aviso-contenido">Contenido</label>
            <textarea
              id="aviso-contenido"
              rows={14}
              required
              minLength={50}
              maxLength={30000}
              value={avisoEdit?.contenido || ''}
              onChange={(e) => setAvisoEdit((actual) => ({ ...actual, contenido: e.target.value }))}
            />
            <span className="field__hint">Mínimo 50 caracteres. Se mostrará completo al responsable.</span>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default InstrumentoPage;
