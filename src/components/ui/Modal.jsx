/** Ventana modal reutilizable. */
import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from './Icon';

export const Modal = ({ open, onClose, title, subtitle, children, footer, size = 'md' }) => {
  const tituloId = useId();
  const contenedorRef = useRef(null);
  const cerrarRef = useRef(null);
  // `onClose` suele ser una función inline que cambia en cada render. Guardarla
  // en una referencia evita que el efecto se vuelva a ejecutar mientras el
  // usuario escribe y le robe el foco al campo activo.
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return undefined;

    const manejarTecla = (evento) => {
      if (evento.key === 'Escape') onCloseRef.current?.();
    };

    const overflowAnterior = document.body.style.overflow;
    const focoAnterior = document.activeElement;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', manejarTecla);

    // Enfocar una sola vez el primer campo del formulario (o el botón de
    // cierre si no hay campos). Antes se enfocaba el botón de cierre en cada
    // render, lo que movía el cursor fuera del input después de cada letra.
    const temporizador = setTimeout(() => {
      const primerCampo = contenedorRef.current?.querySelector(
        'input:not([type="hidden"]):not([disabled]), textarea:not([disabled]), select:not([disabled])'
      );
      (primerCampo || cerrarRef.current)?.focus();
    }, 0);

    return () => {
      clearTimeout(temporizador);
      document.body.style.overflow = overflowAnterior;
      document.removeEventListener('keydown', manejarTecla);
      if (focoAnterior instanceof HTMLElement) focoAnterior.focus?.();
    };
  }, [open]);

  if (!open) return null;

  return createPortal(
    <div
      className="modal-backdrop"
      onMouseDown={(evento) => {
        if (evento.target === evento.currentTarget) onCloseRef.current?.();
      }}
    >
      <div
        className={`modal modal--${size}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={tituloId}
        ref={contenedorRef}
      >
        <header className="modal__header">
          <div>
            <h2 id={tituloId}>{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <button
            type="button"
            className="modal__close"
            onClick={() => onCloseRef.current?.()}
            aria-label="Cerrar ventana"
            ref={cerrarRef}
          >
            <Icon name="close" size={19} />
          </button>
        </header>
        <div className="modal__body">{children}</div>
        {footer && <footer className="modal__footer">{footer}</footer>}
      </div>
    </div>,
    document.body
  );
};
