package com.example.Turnero.repositories;

import com.example.Turnero.entities.HistorialTurno;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface HistorialTurnoRepository extends JpaRepository<HistorialTurno, Long> {
    // Trae el recorrido cronológico de un turno específico para verlo en la pantalla de auditoría
    List<HistorialTurno> findByTurnoIdOrderByFechaHoraAsc(Long turnoId);
}