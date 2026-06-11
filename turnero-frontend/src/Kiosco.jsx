import { useState } from 'react';
import { toast } from 'react-hot-toast'; // <--- Importamos la magia

export default function Kiosco() {
    const [servicioId, setServicioId] = useState(1);
    const [prioridadId, setPrioridadId] = useState(1);
    const [ticketGenerado, setTicketGenerado] = useState(null);
    const [cargando, setCargando] = useState(false);

    const solicitarTurno = async () => {
        setCargando(true);

        try {
            const response = await fetch('http://localhost:8080/api/turnos', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    servicioId: parseInt(servicioId), 
                    prioridadId: parseInt(prioridadId) 
                })
            });

            if (!response.ok) {
                const message = await response.text();
                throw new Error(message || 'Error en el servidor.');
            }

            const data = await response.json();
            setTicketGenerado(data);
            
            // 🔔 TOAST DE ÉXITO ANIMADO
            toast.success(`¡Turno ${data.codigo} emitido con éxito!`, {
                duration: 4000,
                icon: '🎫',
            });

        } catch (err) {
            // 🚨 TOAST DE ERROR AUTOMÁTICO
            toast.error(`No se pudo generar: ${err.message}`);
        } finally {
            setCargando(false);
        }
    };

    const limpiarPantalla = () => setTicketGenerado(null);

    return (
        <div style={{ maxWidth: '600px', margin: '40px auto', fontFamily: 'sans-serif' }}>
            <h1 style={{ textAlign: 'center', color: '#333' }}>🏢 Kiosco de Atención</h1>
            <p style={{ textAlign: 'center', color: '#666' }}>Seleccione el servicio y su prioridad para generar un turno.</p>

            {ticketGenerado ? (
                <div style={{ border: '2px dashed #4CAF50', padding: '30px', textAlign: 'center', borderRadius: '10px', backgroundColor: '#f9fff9' }}>
                    <h2 style={{ color: '#4CAF50', margin: '0' }}>¡Turno Generado Exitosamente!</h2>
                    <p>Su número de llamado es:</p>
                    <h1 style={{ fontSize: '48px', margin: '10px 0', letterSpacing: '2px' }}>{ticketGenerado.codigo}</h1>
                    <p style={{ fontSize: '18px', color: '#555' }}>Por favor tome asiento y espere a ser llamado por los asesores.</p>
                    <button 
                        onClick={limpiarPantalla}
                        style={{ marginTop: '20px', padding: '10px 20px', fontSize: '16px', background: '#007bff', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer' }}
                    >
                        Generar Nuevo Turno
                    </button>
                </div>
            ) : (
                <div style={{ background: '#f8f9fa', padding: '30px', borderRadius: '8px', border: '1px solid #dee2e6' }}>
                    
                    <div style={{ marginBottom: '20px' }}>
                        <label style={{ display: 'block', fontSize: '18px', fontWeight: 'bold', marginBottom: '10px' }}>1. Seleccione el Servicio:</label>
                        <select 
                            value={servicioId} 
                            onChange={(e) => setServicioId(e.target.value)}
                            style={{ width: '100%', padding: '12px', fontSize: '16px', borderRadius: '5px', border: '1px solid #ccc' }}
                        >
                            <option value={1}>Información general</option>
                            <option value={2}>Radicación de solicitudes</option>
                            <option value={3}>Pagos y Trámites especiales</option>
                        </select>
                    </div>

                    <div style={{ marginBottom: '30px' }}>
                        <label style={{ display: 'block', fontSize: '18px', fontWeight: 'bold', marginBottom: '10px' }}>2. Categoría de Prioridad:</label>
                        <select 
                            value={prioridadId} 
                            onChange={(e) => setPrioridadId(e.target.value)}
                            style={{ width: '100%', padding: '12px', fontSize: '16px', borderRadius: '5px', border: '1px solid #ccc' }}
                        >
                            <option value={1}>Regular (Sin prioridad)</option>
                            <option value={2}>Adulto Mayor</option>
                            <option value={3}>Mujer Embarazada</option>
                            <option value={4}>Persona con Discapacidad</option>
                            <option value={5}>Cliente VIP (Cuenta Premium)</option>
                            <option value={6}>VIP (Cuenta Premium)</option>
                        </select>
                    </div>

                    <button 
                        onClick={solicitarTurno} 
                        disabled={cargando}
                        style={{ width: '100%', padding: '15px', fontSize: '18px', fontWeight: 'bold', background: cargando ? '#ccc' : '#28a745', color: 'white', border: 'none', borderRadius: '5px', cursor: cargando ? 'not-allowed' : 'pointer' }}
                    >
                        {cargando ? 'Imprimiendo ticket...' : '🎟️ Solicitar Turno'}
                    </button>
                </div>
            )}
        </div>
    );
}