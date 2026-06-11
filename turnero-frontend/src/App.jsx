import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import Login from './Login';
import Kiosco from './Kiosco';
import Operador from './Operador';
import SalaEspera from './SalaEspera';
import Dashboard from './Dashboard';
import { Toaster } from 'react-hot-toast';
import PersonalCRUD from './PersonalCRUD';
// ==========================================================================
// hamburguesas de doble carne y extra queso
// ============================================================================
function MainApp() {
  const [usuario, setUsuario] = useState(() => {
    const sesionGuardada = localStorage.getItem('user_session');
    return sesionGuardada ? JSON.parse(sesionGuardada) : null;
  });
  
  const navigate = useNavigate();

  const manejarLogin = (datos) => {
    setUsuario(datos);
    // Redirección estricta al iniciar sesión
    if (datos.rol === 'ADMIN') navigate('/dashboard');
    else if (datos.rol === 'OPERADOR') navigate('/operador');
    else navigate('/kiosco');
  };

  const cerrarSesion = () => {
    localStorage.removeItem('user_session');
    setUsuario(null);
    navigate('/');
  };

  return (
    <div>
      {/* BARRA DE NAVEGACIÓN RESTRINGIDA POR ROL */}
      {usuario && (
        <nav style={{ background: '#212529', color: 'white', padding: '12px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
          <div>
            <strong>Entidad Turnero</strong> | <span style={{ color: '#ffc107' }}>{usuario.nombreCompleto}</span> ({usuario.rol})
          </div>
          <div style={{ display: 'flex', gap: '12px' }}>
            
            {/* 👑 ADMIN: Ve absolutamente todo */}
            {usuario.rol === 'ADMIN' && (
              <>
                <button onClick={() => navigate('/dashboard')} style={{ background: '#ffc107', color: 'black', fontWeight: 'bold', border: 'none', padding: '6px 15px', borderRadius: '4px', cursor: 'pointer' }}>📊 Dashboard</button>
                <button onClick={() => navigate('/personal')} style={{ background: '#007bff', color: 'white', border: 'none', padding: '6px 15px', borderRadius: '4px', cursor: 'pointer' }}>👥 Personal</button>
                <button onClick={() => navigate('/kiosco')} style={{ background: '#17a2b8', color: 'white', border: 'none', padding: '6px 15px', borderRadius: '4px', cursor: 'pointer' }}>🎫 Kiosco</button>
                <button onClick={() => navigate('/operador')} style={{ background: '#28a745', color: 'white', border: 'none', padding: '6px 15px', borderRadius: '4px', cursor: 'pointer' }}>👨‍💻 Operador</button>
                <button onClick={() => navigate('/tv')} style={{ background: '#6f42c1', color: 'white', border: 'none', padding: '6px 15px', borderRadius: '4px', cursor: 'pointer' }}>📺 Sala TV</button>
              </>
            )}

            {/* 👨‍💻 OPERADOR: Solo ve su estación de trabajo */}
            {usuario.rol === 'OPERADOR' && (
              <button onClick={() => navigate('/operador')} style={{ background: '#28a745', color: 'white', fontWeight: 'bold', border: 'none', padding: '6px 15px', borderRadius: '4px', cursor: 'pointer' }}>📢 Mi Ventanilla</button>
            )}

            {/* 💁‍♀️ RECEPCIÓN: Ve el Kiosco (para sacar turnos a los pacientes) y la TV */}
            {(usuario.rol === 'RECEPCION' || usuario.rol === 'RECEPCIONISTA') && (
              <>
                <button onClick={() => navigate('/kiosco')} style={{ background: '#17a2b8', color: 'white', fontWeight: 'bold', border: 'none', padding: '6px 15px', borderRadius: '4px', cursor: 'pointer' }}>🎫 Generar Turnos</button>
                <button onClick={() => navigate('/tv')} style={{ background: '#6f42c1', color: 'white', border: 'none', padding: '6px 15px', borderRadius: '4px', cursor: 'pointer' }}>📺 Ver Sala de Espera</button>
              </>
            )}

            <button onClick={cerrarSesion} style={{ background: '#dc3545', color: 'white', border: 'none', padding: '6px 15px', borderRadius: '4px', cursor: 'pointer' }}>Cerrar Sesión</button>
          </div>
        </nav>
      )}

      {/* RUTA PROTEGIDA - Evita que entren escribiendo en la URL */}
      <Routes>
        <Route path="/tv" element={<SalaEspera />} />
        <Route path="/" element={!usuario ? <Login onLoginSuccess={manejarLogin} /> : <Navigate to={usuario.rol === 'ADMIN' ? "/dashboard" : usuario.rol === 'OPERADOR' ? "/operador" : "/kiosco"} />} />
        <Route path="/kiosco" element={usuario ? <Kiosco /> : <Navigate to="/" />} />
        <Route path="/operador" element={usuario?.rol === 'OPERADOR' || usuario?.rol === 'ADMIN' ? <Operador /> : <Navigate to="/" />} />
        <Route path="/dashboard" element={usuario?.rol === 'ADMIN' ? <Dashboard /> : <Navigate to="/" />} />
        <Route path="/personal" element={usuario?.rol === 'ADMIN' ? <PersonalCRUD /> : <Navigate to="/" />} />
      </Routes>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      {/* 👇 CON CONFIGURACIÓN PROFESIONAL DE ESQUINA 👇 */}
      <Toaster position="top-right" reverseOrder={false} />
      <MainApp />
    </BrowserRouter>
  );
}