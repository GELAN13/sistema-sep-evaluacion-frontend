/** Zona para seleccionar o arrastrar archivos. */
import { useId, useRef, useState } from 'react';
import { Icon } from './Icon';

const TIPOS = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
const MAX_MB = 8;

const formatearTamano = (bytes) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

export const FileDropzone = ({
  archivo,
  onArchivo,
  onError,
  disabled = false,
  progreso = null
}) => {
  const inputRef = useRef(null);
  const [arrastrando, setArrastrando] = useState(false);
  const id = useId();

  const validar = (file) => {
    if (!file) return;
    if (!TIPOS.includes(file.type)) {
      onError?.('El documento debe ser PDF, JPG, PNG o WEBP.');
      return;
    }
    if (file.size > MAX_MB * 1024 * 1024) {
      onError?.(`El documento supera el máximo de ${MAX_MB} MB.`);
      return;
    }
    onError?.('');
    onArchivo?.(file);
  };

  const manejarDrop = (evento) => {
    evento.preventDefault();
    setArrastrando(false);
    if (disabled) return;
    validar(evento.dataTransfer.files?.[0]);
  };

  return (
    <div
      className={`file-dropzone ${arrastrando ? 'file-dropzone--activo' : ''} ${
        archivo ? 'file-dropzone--con-archivo' : ''
      } ${disabled ? 'file-dropzone--disabled' : ''}`}
      onDragOver={(evento) => {
        evento.preventDefault();
        if (!disabled) setArrastrando(true);
      }}
      onDragLeave={() => setArrastrando(false)}
      onDrop={manejarDrop}
    >
      <input
        ref={inputRef}
        id={id}
        type="file"
        accept=".pdf,.jpg,.jpeg,.png,.webp"
        className="file-dropzone__input"
        disabled={disabled}
        onChange={(evento) => validar(evento.target.files?.[0])}
      />

      {!archivo ? (
        <label htmlFor={id} className="file-dropzone__empty">
          <span className="file-dropzone__icon">
            <Icon name="document" size={30} />
          </span>
          <strong>Arrastre aquí su documento de validación</strong>
          <span>o haga clic para seleccionarlo desde su equipo</span>
          <small>PDF, JPG, PNG o WEBP · máximo {MAX_MB} MB</small>
        </label>
      ) : (
        <div className="file-dropzone__file">
          <span className="file-dropzone__file-icon">
            <Icon name="document" size={24} />
          </span>
          <div className="file-dropzone__file-info">
            <strong>{archivo.name}</strong>
            <small>
              {formatearTamano(archivo.size)} · {archivo.type || 'archivo'}
            </small>
            {progreso !== null && (
              <div className="file-dropzone__progress">
                <span style={{ width: `${progreso}%` }} />
              </div>
            )}
          </div>
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            disabled={disabled}
            onClick={() => {
              onArchivo?.(null);
              if (inputRef.current) inputRef.current.value = '';
            }}
          >
            <Icon name="close" size={15} />
            Quitar
          </button>
        </div>
      )}

      <p className="file-dropzone__note">
        <Icon name="shield" size={15} />
        El documento debe acreditar que usted es responsable de la institución (nombramiento,
        constancia o carta institucional).
      </p>
    </div>
  );
};

export default FileDropzone;
