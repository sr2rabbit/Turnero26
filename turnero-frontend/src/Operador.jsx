import { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';

export default function Operador() {
    const [usuario, setUsuario] = useState(null);
    const [turnoActual, setTurnoActual] = useState(null);
    const [colaPendientes, setColaPendientes] = useState([]);
    const [cargando, setCargando] = useState(false);
    
    // 👇 NUEVO ESTADO: Controla en qué módulo se sienta el trabajador 👇
    const [ventanillaSeleccionada, setVentanillaSeleccionada] = useState(null); 

    const cargarCola = async () => {
        try {
            const res = await fetch('http://localhost:8080/api/turnos/pendientes');
            if (res.ok) setColaPendientes(await res.json());
        } catch (error) {
            console.error("Error buscando la fila", error);
        }
    };

    useEffect(() => {
        const sesion = localStorage.getItem('user_session');
        if (sesion) setUsuario(JSON.parse(sesion));

        cargarCola();
        const intervalo = setInterval(cargarCola, 3000);
        return () => clearInterval(intervalo);
    }, []);

    const llamarSiguienteTurno = async () => {
        setCargando(true);
        try {
            const response = await fetch('http://localhost:8080/api/turnos/llamar', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    numeroVentanilla: parseInt(ventanillaSeleccionada), // Usa la seleccionada dinámicamente
                    usuarioId: usuario?.id 
                })
            });

            if (response.status === 204) {
                toast('No hay pacientes para esta ventanilla.', { icon: '☕' });
                setTurnoActual(null);
                return;
            }

            if (!response.ok) throw new Error('Error al llamar el turno.');

            const turnoAsignado = await response.json();
            setTurnoActual(turnoAsignado);
            toast.success(`Llamando al turno ${turnoAsignado.codigo}`, { icon: '📢' });
            cargarCola();
        } catch (err) {
            toast.error(err.message);
        } finally {
            setCargando(false);
        }
    };

    const cambiarEstadoTurno = async (estadoAccion) => {
        if (!turnoActual) return;
        setCargando(true);
        try {
            const response = await fetch(`http://localhost:8080/api/turnos/${turnoActual.id}/${estadoAccion}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ usuarioId: usuario?.id })
            });

            if (!response.ok) throw new Error('Error al actualizar el estado.');
            setTurnoActual(null);
            if (estadoAccion === 'finalizar') toast.success('Atención finalizada', { icon: '✅' });
            else toast.success('Marcado como no presentado', { icon: '❌', style: { background: '#fff3cd', color: '#856404' } });
        } catch (err) {
            toast.error(err.message);
        } finally {
            setCargando(false);
        }
    };

    if (!usuario) return <p style={{textAlign: 'center', marginTop: '50px'}}>Cargando sesión del operador...</p>;

    // 🚪 PANTALLA INICIAL: SELECCIÓN DE VENTANILLA DE TRABAJO
    // 🚪 PANTALLA INICIAL: SELECCIÓN DE VENTANILLA DE TRABAJO
    if (!ventanillaSeleccionada) {
        return (
            <div style={{ maxWidth: '500px', margin: '80px auto', padding: '30px', background: '#f8f9fa', borderRadius: '10px', border: '1px solid #dee2e6', textAlign: 'center', fontFamily: 'sans-serif' }}>
                <h2>💻 Configuración de Estación</h2>
                <p style={{ color: '#666' }}>Hola, <strong>{usuario.nombreCompleto}</strong>. Selecciona el módulo físico donde vas a operar el sistema de turnos hoy:</p>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '30px' }}>
                    <button onClick={() => setVentanillaSeleccionada(1)} style={{ padding: '15px', fontSize: '16px', fontWeight: 'bold', background: '#007bff', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer' }}>
                        Módulo 1 (Información General)
                    </button>
                    <button onClick={() => setVentanillaSeleccionada(2)} style={{ padding: '15px', fontSize: '16px', fontWeight: 'bold', background: '#28a745', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer' }}>
                        Módulo 2 (Radicación de Solicitudes)
                    </button>
                    <button onClick={() => setVentanillaSeleccionada(3)} style={{ padding: '15px', fontSize: '16px', fontWeight: 'bold', background: '#ffc107', color: 'black', border: 'none', borderRadius: '6px', cursor: 'pointer' }}>
                        Módulo 3 (Pagos y Trámites Especiales)
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div style={{ maxWidth: '900px', margin: '40px auto', fontFamily: 'sans-serif' }}>
            <h1 style={{ textAlign: 'center', color: '#333' }}>👨‍💻 Panel de Operador</h1>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#e9ecef', padding: '10px 20px', borderRadius: '5px', marginBottom: '30px' }}>
                <div><strong>Módulo de Trabajo:</strong> Módulo {ventanillaSeleccionada} | <strong>Operador:</strong> {usuario.nombreCompleto}</div>
                {/* Botón para cambiar de módulo en caliente si es necesario */}
                <button onClick={() => { setVentanillaSeleccionada(null); setTurnoActual(null); }} style={{ background: '#6c757d', color: 'white', border: 'none', padding: '5px 10px', borderRadius: '4px', cursor: 'pointer', fontSize: '12px' }}>Cambiar Módulo</button>
            </div>

            <div style={{ display: 'flex', gap: '30px', alignItems: 'flex-start' }}>
                {/* CONTROLES DE ATENCIÓN */}
                <div style={{ flex: 1 }}>
                    {!turnoActual ? (
                        <div style={{ background: '#f8f9fa', padding: '40px', borderRadius: '8px', border: '1px solid #dee2e6', textAlign: 'center' }}>
                            <h2 style={{ color: '#6c757d' }}>Operador Libre</h2>
                            <p>Listo para recibir al próximo usuario.</p>
                            <button 
                                onClick={llamarSiguienteTurno} disabled={cargando}
                                style={{ marginTop: '20px', width: '100%', padding: '15px', fontSize: '18px', fontWeight: 'bold', background: cargando ? '#ccc' : '#28a745', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer' }}
                            >
                                {cargando ? 'Llamando...' : '📢 Llamar Siguiente'}
                            </button>
                        </div>
                    ) : (
                        <div style={{ background: '#fff', padding: '30px', borderRadius: '8px', border: '2px solid #007bff', boxShadow: '0 4px 15px rgba(0,0,0,0.1)' }}>
                            <span style={{ fontSize: '14px', color: '#6c757d', textTransform: 'uppercase', letterSpacing: '1px' }}>En Atención</span>
                            <h1 style={{ margin: '5px 0 20px 0', fontSize: '42px', color: '#007bff', textAlign: 'center' }}>{turnoActual.codigo}</h1>
                            <div style={{ background: '#f8f9fa', padding: '15px', borderRadius: '5px', marginBottom: '20px' }}>
                                <p style={{ margin: '0 0 10px 0', fontSize: '16px', fontWeight: 'bold' }}>{turnoActual.servicio?.nombre}</p>
                                <p style={{ margin: '0', color: '#dc3545', fontWeight: 'bold' }}>Prioridad: {turnoActual.prioridad?.nombre}</p>
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                <button onClick={() => cambiarEstadoTurno('finalizar')} disabled={cargando} style={{ padding: '15px', fontSize: '16px', background: '#007bff', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer' }}>✅ Finalizar Atención</button>
                                <button onClick={() => cambiarEstadoTurno('no-presentado')} disabled={cargando} style={{ padding: '15px', fontSize: '16px', background: '#6c757d', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer' }}>❌ No Presentado</button>
                            </div>
                        </div>
                    )}
                </div>

                {/* FILA DE ESPERA GENERAL */}
                <div style={{ flex: 1, backgroundColor: '#fff', borderRadius: '8px', border: '1px solid #dee2e6', overflow: 'hidden', boxShadow: '0 4px 6px rgba(0,0,0,0.05)' }}>
                    <div style={{ backgroundColor: '#343a40', color: 'white', padding: '15px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <h3 style={{ margin: '0' }}>👥 Fila General</h3>
                        <span style={{ background: '#ffc107', color: 'black', padding: '3px 10px', borderRadius: '20px', fontWeight: 'bold', fontSize: '14px' }}>{colaPendientes.length}</span>
                    </div>
                    <div style={{ maxHeight: '400px', overflowY: 'auto', padding: '10px' }}>
                        {colaPendientes.length > 0 ? (
                            <ul style={{ listStyle: 'none', padding: '0', margin: '0' }}>
                                {colaPendientes.map((turno) => (
                                    <li key={turno.id} style={{ padding: '12px 10px', borderBottom: '1px solid #eee', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <div>
                                            <div style={{ fontWeight: 'bold', fontSize: '16px' }}>{turno.codigo}</div>
                                            <div style={{ fontSize: '12px', color: '#666' }}>{turno.servicio?.nombre}</div>
                                        </div>
                                        <div style={{ fontSize: '11px', fontWeight: 'bold', padding: '4px 8px', borderRadius: '4px', backgroundColor: turno.prioridad?.id > 1 ? '#f8d7da' : '#e2e3e5', color: turno.prioridad?.id > 1 ? '#721c24' : '#383d41' }}>{turno.prioridad?.nombre}</div>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <div style={{ padding: '40px 20px', textAlign: 'center', color: '#adb5bd' }}><i>Sala de espera vacía.</i></div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}