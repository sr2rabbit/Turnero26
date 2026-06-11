package com.example.Turnero.repositories;

import com.example.Turnero.entities.Turno;
import com.example.Turnero.entities.EstadoTurno;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface TurnoRepository extends JpaRepository<Turno, Long> {

    // 1. REGLA: Contar turnos del día para reiniciar el correlativo (Punto 6)
    @Query("SELECT COUNT(t) FROM Turno t WHERE t.servicio.id = :servicioId AND DATE(t.fechaCreacion) = CURRENT_DATE")
    long countByServicioIdAndFechaCreacionActual(@Param("servicioId") Integer servicioId);

    // 2. REGLA FIFO Puro (Para el proceso de Aging/Envejecimiento)
    List<Turno> findByEstadoOrderByFechaCreacionAsc(EstadoTurno estado);

    // 3. REGLA DE COMPATIBILIDAD + PRIORIDAD + FIFO (Puntos 5 y 6)
    // Busca turnos PENDIENTES que pertenezcan a los servicios que una ventanilla específica puede atender,
    // ordenándolos dinámicamente según el PESO de la prioridad (Base de datos) de mayor a menor,
    // y en caso de empate por prioridad, por orden de llegada (FIFO).
    @Query("SELECT t FROM Turno t WHERE t.estado = :estado " +
           "AND t.servicio.id IN (SELECT s.id FROM Ventanilla v JOIN v.serviciosAsignados s WHERE v.id = :ventanillaId) " +
           "ORDER BY t.prioridad.peso DESC, t.fechaCreacion ASC")
    List<Turno> findTurnosCompatiblesParaLlamar(@Param("estado") EstadoTurno estado, @Param("ventanillaId") Integer ventanillaId);

    // 4. DASHBOARD (Punto 5): Filtrar turnos históricos por rango de fecha y servicio
    @Query("SELECT t FROM Turno t WHERE t.servicio.id = :servicioId AND DATE(t.fechaCreacion) = DATE(:fecha)")
    List<Turno> filtrarParaDashboard(@Param("servicioId") Integer servicioId, @Param("fecha") java.util.Date fecha);
}