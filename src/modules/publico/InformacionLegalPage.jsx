/** Páginas públicas de información legal y privacidad. */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { Alert } from '../../components/ui/Ui';
import { catalogosService } from '../../services/catalogosService';

const TEXTOS = {
  legal: {
    titulo: 'Aviso legal',
    descripcion: 'Información sobre el uso del Sistema de Evaluación Institucional.',
    contenido: [
      ['Titularidad y finalidad', 'Este portal es operado para apoyar los procesos de evaluación institucional de la Secretaría de Educación de Veracruz. Su uso está destinado a personas usuarias autorizadas y a los trámites públicos que se muestran en el sistema.'],
      ['Uso permitido', 'La persona usuaria se compromete a proporcionar información veraz, proteger sus credenciales y no intentar acceder a cuentas, datos o servicios para los que no tenga autorización.'],
      ['Disponibilidad', 'La Secretaría puede realizar mantenimiento, cambios de seguridad o actualizaciones cuando sean necesarios. Los resultados y registros del sistema se sujetan a los procedimientos institucionales aplicables.']
    ]
  },
  cookies: {
    titulo: 'Aviso de cookies',
    descripcion: 'Información sobre tecnologías de almacenamiento en el navegador.',
    contenido: [
      ['Uso actual', 'Este sistema no utiliza cookies para la sesión. La autenticación se realiza mediante un token temporal guardado en el almacenamiento local del navegador y enviado únicamente a la API mediante una cabecera segura.'],
      ['Servicios externos', 'Los enlaces externos pueden aplicar sus propias políticas de cookies y privacidad. Revise sus avisos antes de proporcionar información fuera de este portal.'],
      ['Control del navegador', 'Puede eliminar los datos locales del sitio desde la configuración de su navegador. Al hacerlo deberá iniciar sesión nuevamente.']
    ]
  }
};

export const InformacionLegalPage = ({ tipo }) => {
  const [aviso, setAviso] = useState(null);
  const texto = TEXTOS[tipo] || TEXTOS.legal;

  useEffect(() => {
    if (tipo !== 'privacidad') return;
    catalogosService.aviso().then((vigente) => setAviso(vigente)).catch(() => setAviso(null));
  }, [tipo]);

  const titulo = tipo === 'privacidad' ? (aviso?.titulo || 'Aviso de privacidad') : texto.titulo;
  const descripcion = tipo === 'privacidad'
    ? 'Tratamiento de datos personales del Sistema de Evaluación Institucional.'
    : texto.descripcion;

  useEffect(() => {
    document.title = `${titulo} | SEV Veracruz`;
    const meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute('content', descripcion);
  }, [titulo, descripcion]);

  return (
    <AuthLayout>
      <div className="folio-shell">
        <article className="folio-panel legal-panel">
          <header className="folio-panel__head"><span className="eyebrow">SEV Veracruz</span><h1>{titulo}</h1><p>{descripcion}</p></header>
          {tipo === 'privacidad' ? (
            aviso ? <div className="legal-content">{aviso.contenido}</div> : <Alert type="info" title="Información no disponible">El aviso de privacidad vigente no pudo cargarse en este momento.</Alert>
          ) : texto.contenido.map(([encabezado, contenido]) => (
            <section key={encabezado} className="legal-content"><h2>{encabezado}</h2><p>{contenido}</p></section>
          ))}
          <p className="legal-panel__note">Este contenido debe ser validado y, en su caso, actualizado por el área jurídica y la unidad de transparencia de la SEV antes de su publicación oficial.</p>
          <Link to="/login" className="btn btn--secondary">Volver al inicio de sesión</Link>
        </article>
      </div>
    </AuthLayout>
  );
};

export default InformacionLegalPage;
