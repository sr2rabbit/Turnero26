import { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';

export default function PersonalCRUD() {
    const [usuarios, setUsuarios] = useState([]);
    const [cargando, setCargando] = useState(false);
    
    // Estado para el formulario
    const [formData, setFormData] = useState({
        nombreCompleto: '',
        documento: '',
        password: '',
        rol: 'OPERADOR'
    });

    const cargarUsuarios = async () => {
        try {
            const res = await fetch('http://localhost:8080/api/usuarios');
            if (res.ok) setUsuarios(await res.json());
        } catch (error) {
            toast.error("Error al cargar la lista de personal");
        }
    };

    useEffect(() => {
        //cargarUsuarios();
    }, []); // <--- ¡Estos corchetes vacíos son la llave maestra!

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const crearUsuario = async (e) => {
        e.preventDefault();
        setCargando(true);
        try {
            const res = await fetch('http://localhost:8080/api/usuarios', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            });

            if (!res.ok) throw new Error('Error al guardar');
            
            toast.success("Funcionario registrado con éxito");
            setFormData({ nombreCompleto: '', documento: '', password: '', rol: 'OPERADOR' });
            cargarUsuarios();
        } catch (error) {
            toast.error(error.message);
        } finally {
            setCargando(false);
        }
    };

    const eliminarUsuario = async (id, nombre) => {
        if (!window.confirm(`¿Estás seguro de eliminar a ${nombre}?`)) return;
        
        try {
            const res = await fetch(`http://localhost:8080/api/usuarios/${id}`, { method: 'DELETE' });
            if (!res.ok) throw new Error('No se puede eliminar, es posible que tenga registros asociados.');
            
            toast.success("Funcionario eliminado");
            cargarUsuarios();
        } catch (error) {
            toast.error(error.message);
        }
    };

    return (
        <div style={{ maxWidth: '1000px', margin: '40px auto', fontFamily: 'sans-serif' }}>
            <h1 style={{ color: '#333', borderBottom: '3px solid #007bff', paddingBottom: '10px' }}>
                👥 Gestión de Personal
            </h1>

            <div style={{ display: 'flex', gap: '30px', marginTop: '30px' }}>
                {/* FORMULARIO */}
                <div style={{ flex: 1, background: '#f8f9fa', padding: '25px', borderRadius: '8px', border: '1px solid #dee2e6' }}>
                    <h3>Nuevo Funcionario</h3>
                    <form onSubmit={crearUsuario} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                        <div>
                            <label style={{ fontWeight: 'bold' }}>Nombre Completo:</label>
                            <input required type="text" name="nombreCompleto" value={formData.nombreCompleto} onChange={handleChange} style={{ width: '100%', padding: '10px', marginTop: '5px' }} />
                        </div>
                        <div>
                            <label style={{ fontWeight: 'bold' }}>Documento (Usuario):</label>
                            <input required type="text" name="documento" value={formData.documento} onChange={handleChange} style={{ width: '100%', padding: '10px', marginTop: '5px' }} />
                        </div>
                        <div>
                            <label style={{ fontWeight: 'bold' }}>Contraseña:</label>
                            <input required type="password" name="password" value={formData.password} onChange={handleChange} style={{ width: '100%', padding: '10px', marginTop: '5px' }} />
                        </div>
                        <div>
                            <label style={{ fontWeight: 'bold' }}>Rol en el Sistema:</label>
                            <select name="rol" value={formData.rol} onChange={handleChange} style={{ width: '100%', padding: '10px', marginTop: '5px' }}>
                                <option value="OPERADOR">Operador de Ventanilla</option>
                                <option value="RECEPCION">Recepción / Asesor</option>
                                <option value="ADMIN">Administrador</option>
                            </select>
                        </div>
                        <button disabled={cargando} type="submit" style={{ background: '#28a745', color: 'white', padding: '12px', border: 'none', borderRadius: '5px', fontWeight: 'bold', cursor: 'pointer', marginTop: '10px' }}>
                            {cargando ? 'Guardando...' : '💾 Registrar Funcionario'}
                        </button>
                    </form>
                </div>

                {/* TABLA DE FUNCIONARIOS */}
                <div style={{ flex: 2, background: '#fff', borderRadius: '8px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)', overflow: 'hidden' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                        <thead style={{ background: '#343a40', color: 'white' }}>
                            <tr>
                                <th style={{ padding: '15px' }}>Nombre</th>
                                <th style={{ padding: '15px' }}>Documento</th>
                                <th style={{ padding: '15px' }}>Rol</th>
                                <th style={{ padding: '15px', textAlign: 'center' }}>Acción</th>
                            </tr>
                        </thead>
                            <tbody>
                            {Array.isArray(usuarios) && usuarios.map(u => (
                                <tr key={u.id} style={{ borderBottom: '1px solid #eee' }}>
                                    <td style={{ padding: '15px', fontWeight: 'bold' }}>{u.nombreCompleto || 'Sin nombre'}</td>
                                    <td style={{ padding: '15px' }}>{u.documento || 'N/A'}</td>
                                    <td style={{ padding: '15px' }}>
                                        <span style={{ 
                                            background: u.rol === 'ADMIN' ? '#dc3545' : u.rol === 'OPERADOR' ? '#007bff' : '#17a2b8', 
                                            color: 'white', padding: '4px 8px', borderRadius: '12px', fontSize: '12px' 
                                        }}>
                                            {u.rol || 'N/A'}
                                        </span>
                                    </td>
                                    <td style={{ padding: '15px', textAlign: 'center' }}>
                                        <button onClick={() => eliminarUsuario(u.id, u.nombreCompleto)} style={{ background: 'transparent', border: 'none', color: '#dc3545', cursor: 'pointer', fontSize: '16px' }}>
                                            🗑️
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}