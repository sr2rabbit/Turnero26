import { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';

export default function Dashboard() {
    const [usuario, setUsuario] = useState(null);
    const [stats, setStats] = useState({
        totalTurnos: 0, pendientes: 0, atendidos: 0, noPresentados: 0, cancelados: 0
    });
    const [listaTurnos, setListaTurnos] = useState([]); // <--- Nuevo estado para la tabla
    const [cargando, setCargando] = useState(true);
    const [cerrandoDia, setCerrandoDia] = useState(false);

    const cargarDatos = async () => {
        try {
            // 1. Cargamos las estadísticas
            const resStats = await fetch('http://localhost:8080/api/turnos/estadisticas');
            if (resStats.ok) setStats(await resStats.json());

            // 2. Cargamos la lista para la tabla
            const resLista = await fetch('http://localhost:8080/api/turnos/lista');
            if (resLista.ok) setListaTurnos(await resLista.json());
            
        } catch (error) {
            console.error("Error cargando el Dashboard", error);
        } finally {
            setCargando(false);
        }
    };

    useEffect(() => {
        const sesion = localStorage.getItem('user_session');
        if (sesion) setUsuario(JSON.parse(sesion));

        cargarDatos();
        const intervalo = setInterval(cargarDatos, 5000);
        return () => clearInterval(intervalo);
    }, []);

    const ejecutarCierreDia = async () => {
        if (!window.confirm("⚠️ ¿Estás seguro de cerrar el día operativo? Esto cancelará todos los turnos en espera.")) return;
        setCerrandoDia(true);
        const toastId = toast.loading('Cerrando jornada...');

        try {
            const response = await fetch('http://localhost:8080/api/turnos/cierre-dia', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ usuarioId: usuario.id })
            });

            if (!response.ok) throw new Error('Error al ejecutar el cierre');
            const mensaje = await response.text();
            toast.success(mensaje, { id: toastId, duration: 5000, icon: '🌙' });
            cargarDatos();
        } catch (err) {
            toast.error(err.message, { id: toastId });
        } finally {
            setCerrandoDia(false);
        }
    };

    // Función auxiliar para pintar etiquetas de colores según el estado
    const getBadgeStyle = (estado) => {
        switch(estado) {
            case 'PENDIENTE': return { background: '#ffc107', color: '#333' };
            case 'EN_ATENCION': return { background: '#007bff', color: 'white' };
            case 'FINALIZADO': return { background: '#28a745', color: 'white' };
            case 'CANCELADO': return { background: '#dc3545', color: 'white' };
            case 'NO_PRESENTADO': return { background: '#6c757d', color: 'white' };
            default: return { background: '#eee', color: '#333' };
        }
    };

    const cardStyle = { flex: 1, padding: '30px', borderRadius: '10px', color: 'white', textAlign: 'center', boxShadow: '0 4px 8px rgba(0,0,0,0.2)' };

    return (
        <div style={{ maxWidth: '1100px', margin: '40px auto', fontFamily: 'sans-serif' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '3px solid #007bff', paddingBottom: '10px' }}>
                <div>
                    <h1 style={{ color: '#333', margin: '0' }}>📊 Panel de Control y Analíticas</h1>
                    <p style={{ color: '#666', fontSize: '18px', margin: '5px 0 0 0' }}>Visión general del rendimiento de la Entidad.</p>
                </div>
                
                <button 
                    onClick={ejecutarCierreDia}
                    disabled={cerrandoDia || stats.pendientes === 0}
                    style={{ 
                        backgroundColor: stats.pendientes === 0 ? '#ccc' : '#dc3545', 
                        color: 'white', border: 'none', padding: '15px 25px', borderRadius: '8px', 
                        fontWeight: 'bold', fontSize: '16px', cursor: stats.pendientes === 0 ? 'not-allowed' : 'pointer',
                        boxShadow: '0 4px 6px rgba(0,0,0,0.2)'
                    }}
                >
                    {cerrandoDia ? 'Procesando...' : '🌙 Cerrar Día Operativo'}
                </button>
            </div>

            {cargando ? (
                <p style={{ textAlign: 'center', fontSize: '20px', marginTop: '50px' }}>Calculando métricas y cargando registros...</p>
            ) : (
                <>
                    {/* TARJETAS DE RESUMEN */}
                    <div style={{ display: 'flex', gap: '20px', marginTop: '30px', flexWrap: 'wrap' }}>
                        <div style={{ ...cardStyle, backgroundColor: '#007bff' }}>
                            <h3 style={{ margin: '0 0 10px 0', fontSize: '20px' }}>Total Emitidos</h3>
                            <div style={{ fontSize: '60px', fontWeight: 'bold' }}>{stats.totalTurnos}</div>
                        </div>
                        <div style={{ ...cardStyle, backgroundColor: '#28a745' }}>
                            <h3 style={{ margin: '0 0 10px 0', fontSize: '20px' }}>Atendidos (Éxito)</h3>
                            <div style={{ fontSize: '60px', fontWeight: 'bold' }}>{stats.atendidos}</div>
                        </div>
                        <div style={{ ...cardStyle, backgroundColor: '#ffc107', color: '#333' }}>
                            <h3 style={{ margin: '0 0 10px 0', fontSize: '20px' }}>En Fila (Espera)</h3>
                            <div style={{ fontSize: '60px', fontWeight: 'bold' }}>{stats.pendientes}</div>
                        </div>
                        <div style={{ ...cardStyle, backgroundColor: '#6c757d' }}>
                            <h3 style={{ margin: '0 0 10px 0', fontSize: '20px' }}>Cancelados/No Vinieron</h3>
                            <div style={{ fontSize: '60px', fontWeight: 'bold' }}>{stats.noPresentados}</div>
                        </div>
                    </div>

                    {/* NUEVA TABLA DE REGISTROS */}
                    <div style={{ marginTop: '40px', backgroundColor: '#fff', borderRadius: '10px', boxShadow: '0 4px 15px rgba(0,0,0,0.1)', overflow: 'hidden' }}>
                        <div style={{ backgroundColor: '#343a40', color: 'white', padding: '15px 20px' }}>
                            <h3 style={{ margin: '0' }}>📋 Registro Detallado de Turnos (Hoy)</h3>
                        </div>
                        
                        <div style={{ maxHeight: '500px', overflowY: 'auto' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                                <thead style={{ backgroundColor: '#f8f9fa', position: 'sticky', top: '0' }}>
                                    <tr>
                                        <th style={{ padding: '15px', borderBottom: '2px solid #dee2e6' }}>Turno</th>
                                        <th style={{ padding: '15px', borderBottom: '2px solid #dee2e6' }}>Servicio</th>
                                        <th style={{ padding: '15px', borderBottom: '2px solid #dee2e6' }}>Prioridad</th>
                                        <th style={{ padding: '15px', borderBottom: '2px solid #dee2e6' }}>Ventanilla</th>
                                        <th style={{ padding: '15px', borderBottom: '2px solid #dee2e6' }}>Estado</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {listaTurnos.map((turno) => (
                                        <tr key={turno.id} style={{ borderBottom: '1px solid #eee' }}>
                                            <td style={{ padding: '15px', fontWeight: 'bold' }}>{turno.codigo}</td>
                                            <td style={{ padding: '15px' }}>{turno.servicio?.nombre}</td>
                                            <td style={{ padding: '15px' }}>{turno.prioridad?.nombre}</td>
                                            <td style={{ padding: '15px', fontWeight: 'bold', color: '#555' }}>
                                                {turno.ventanilla ? `Mod ${turno.ventanilla.numeroVentanilla}` : 'N/A'}
                                            </td>
                                            <td style={{ padding: '15px' }}>
                                                <span style={{ 
                                                    ...getBadgeStyle(turno.estado), 
                                                    padding: '5px 10px', borderRadius: '20px', fontSize: '12px', fontWeight: 'bold' 
                                                }}>
                                                    {turno.estado.replace('_', ' ')}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                    {listaTurnos.length === 0 && (
                                        <tr>
                                            <td colSpan="5" style={{ padding: '30px', textAlign: 'center', color: '#666' }}>
                                                No hay turnos registrados en el sistema.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}