/** Cabecera de bienvenida común para el inicio de todos los roles. */
import { useAuth } from '../../context/AuthContext';
import { ROLES_INFO } from '../../models/rolesModel';
import { Icon } from '../ui/Icon';

export const WelcomeHero = ({ eyebrow, title, description, sealValue, sealLabel, children }) => {
  const { usuario } = useAuth();
  const infoRol = ROLES_INFO[usuario?.rol];
  const nombre = [usuario?.titulo, usuario?.nombre || usuario?.nombre_completo]
    .filter(Boolean)
    .join(' ');
  const funcion = usuario?.cargo || infoRol?.titulo || 'Usuario del sistema';
  const ambito =
    usuario?.institucion_nombre ||
    usuario?.subsistema_nombre ||
    'Secretaría de Educación de Veracruz';

  return (
    <div className="authority-hero">
      <div className="authority-hero__content">
        <span className="eyebrow eyebrow--light">{eyebrow}</span>
        <h1>{title}</h1>
        <p>{description}</p>

        <div className="authority-hero__welcome">
          <Icon name={infoRol?.icono || 'user'} size={20} />
          <div>
            <strong>Bienvenido(a), {nombre || 'usuario'}</strong>
            <span>
              {funcion} · {ambito}
            </span>
          </div>
        </div>

        {children}
      </div>

      <div className="authority-hero__seal">
        <Icon name={infoRol?.icono || 'shield'} size={54} />
        <span>{sealValue || infoRol?.tituloCorto || 'SEV'}</span>
        <small>{sealLabel || infoRol?.etiqueta || 'Sistema de Evaluación'}</small>
      </div>
    </div>
  );
};

export default WelcomeHero;
