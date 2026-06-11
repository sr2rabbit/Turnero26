import { useState, useEffect, useRef } from 'react';

export default function SalaEspera() {
    const [turnosLlamados, setTurnosLlamados] = useState([]);
    // Esta referencia recordará cuál fue el último turno que cantamos para no repetirlo
    const ultimoIdRef = useRef(null); 

    // ============================================================================
    // 🔔 EFECTO DE SONIDO: DING-DONG SINTETIZADO (Sin archivos externos)
    // ============================================================================
    const reproducirCampanita = (audioCtx) => {
        const ahora = audioCtx.currentTime;
        
        // Nota 1 (Ding - Alta frecuencia)
        const osc1 = audioCtx.createOscillator();
        const gain1 = audioCtx.createGain();
        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(587.33, ahora); // Nota Re5
        gain1.gain.setValueAtTime(0.5, ahora);
        gain1.gain.exponentialRampToValueAtTime(0.001, ahora + 0.6);
        osc1.connect(gain1);
        gain1.connect(audioCtx.destination);
        osc1.start(ahora);
        osc1.stop(ahora + 0.6);

        // Nota 2 (Dong - Frecuencia más baja, entra un poquito después)
        const osc2 = audioCtx.createOscillator();
        const gain2 = audioCtx.createGain();
        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(440.00, ahora + 0.2); // Nota La4
        gain2.gain.setValueAtTime(0.5, ahora + 0.2);
        gain2.gain.exponentialRampToValueAtTime(0.001, ahora + 0.8);
        osc2.connect(gain2);
        gain2.connect(audioCtx.destination);
        osc2.start(ahora + 0.2);
        osc2.stop(ahora + 0.8);
    };

    // ============================================================================
    // 🔊 LOCUTOR IA: TEXT-TO-SPEECH NATIVO
    // ============================================================================
    const hablarTurno = (codigo, modulo) => {
        // Separamos el código letra por letra para que suene claro (ej: R - A - D - 2...)
        const codigoSeparado = codigo.split('').join(' ');
        const mensaje = `Turno. ${codigoSeparado}. Pasar a. Módulo ${modulo}`;

        const enunciado = new SpeechSynthesisUtterance(mensaje);
        enunciado.lang = 'es-ES'; // Configuración en español
        enunciado.rate = 0.9;     // Velocidad un poquito pausada para que sea claro
        enunciado.pitch = 1.0;    // Tono normal de voz

        window.speechSynthesis.speak(enunciado);
    };

    // ============================================================================
    // 🔄 POLLING Y MONITOREO DE CAMBIOS
    // ============================================================================
    const obtenerTurnosTV = async () => {
        try {
            const response = await fetch('http://localhost:8080/api/turnos/llamados');
            if (response.ok) {
                const data = await response.json();
                setTurnosLlamados(data);

                if (data.length > 0) {
                    const primerTurno = data[0];
                    
                    // 🚨 REGLA DE ORO: Si el ID cambió, significa que el operador llamó a alguien nuevo
                    if (ultimoIdRef.current !== null && ultimoIdRef.current !== primerTurno.id) {
                        
                        // Inicializamos el contexto de audio del navegador
                        const AudioContext = window.AudioContext || window.webkitAudioContext;
                        if (AudioContext) {
                            const audioCtx = new AudioContext();
                            
                            // 1. Suena el Ding-Dong
                            reproducirCampanita(audioCtx);
                            
                            // 2. Esperamos 800 milisegundos a que baje el eco y habla la IA
                            setTimeout(() => {
                                hablarTurno(primerTurno.codigo, primerTurno.ventanilla?.numeroVentanilla || '1');
                            }, 800);
                        }
                    }
                    // Actualizamos la referencia con el ID del turno actual
                    ultimoIdRef.current = primerTurno.id;
                }
            }
        } catch (error) {
            console.error("Esperando conexión con el servidor para la TV...");
        }
    };

    useEffect(() => {
        obtenerTurnosTV();
        const intervalo = setInterval(obtenerTurnosTV, 3000);
        return () => clearInterval(intervalo);
    }, []);

    const turnoActual = turnosLlamados.length > 0 ? turnosLlamados[0] : null;
    const historial = turnosLlamados.slice(1, 5);

    return (
        <div style={{ backgroundColor: '#000', color: 'white', minHeight: '100vh', display: 'flex', flexDirection: 'column', fontFamily: 'sans-serif' }}>
            <div style={{ backgroundColor: '#007bff', padding: '20px', textAlign: 'center', fontSize: '24px', fontWeight: 'bold', letterSpacing: '2px', boxShadow: '0 4px 10px rgba(0,0,0,0.5)' }}>
                SALA DE ESPERA - ATENCIÓN AL CIUDADANO
            </div>

            <div style={{ display: 'flex', flex: 1, padding: '20px', gap: '20px' }}>
                {/* TURNO ACTUAL GIGANTE */}
                <div style={{ flex: 2, backgroundColor: '#111', borderRadius: '15px', border: '2px solid #333', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', padding: '40px' }}>
                    <h2 style={{ color: '#aaa', fontSize: '30px', marginBottom: '10px' }}>TURNO ACTUAL</h2>
                    
                    {turnoActual ? (
                        <>
                            <div style={{ fontSize: '100px', fontWeight: 'bold', color: '#fff', textShadow: '0 0 20px #007bff', textAlign: 'center' }}>
                                {turnoActual.codigo}
                            </div>
                            <div style={{ fontSize: '50px', color: '#ffc107', marginTop: '20px', fontWeight: 'bold' }}>
                                Módulo {turnoActual.ventanilla?.numeroVentanilla || '1'}
                            </div>
                            <div style={{ fontSize: '25px', color: '#28a745', marginTop: '20px', textTransform: 'uppercase' }}>
                                {turnoActual.servicio?.nombre}
                            </div>
                        </>
                    ) : (
                        <div style={{ fontSize: '40px', color: '#555' }}>Esperando llamados...</div>
                    )}
                </div>

                {/* HISTORIAL */}
                <div style={{ flex: 1, backgroundColor: '#111', borderRadius: '15px', border: '2px solid #333', padding: '20px' }}>
                    <h3 style={{ color: '#aaa', borderBottom: '1px solid #333', paddingBottom: '10px', textAlign: 'center' }}>ÚLTIMOS LLAMADOS</h3>
                    
                    {historial.length > 0 ? historial.map((turno, index) => (
                        <div key={index} style={{ display: 'flex', justifyContent: 'space-between', padding: '15px 10px', borderBottom: '1px solid #222', fontSize: '24px' }}>
                            <span style={{ fontWeight: 'bold' }}>{turno.codigo}</span>
                            <span style={{ color: '#ffc107' }}>Mod {turno.ventanilla?.numeroVentanilla || '-'}</span>
                        </div>
                    )) : (
                        <p style={{ textAlign: 'center', color: '#555', marginTop: '30px' }}>No hay historial reciente</p>
                    )}
                </div>
            </div>
        </div>
    );
}