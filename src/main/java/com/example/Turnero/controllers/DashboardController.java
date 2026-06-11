package com.example.Turnero.controllers;

import com.example.Turnero.entities.Turno;
import com.example.Turnero.entities.EstadoTurno;
import com.example.Turnero.entities.DashboardResponse;
import com.example.Turnero.repositories.TurnoRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Duration;
import java.util.Date;
import java.util.List;

@RestController
@RequestMapping("/api/dashboard")
@CrossOrigin(origins = "*")
public class DashboardController {

    @Autowired 
    private TurnoRepository turnoRepository;

    @GetMapping
    public ResponseEntity<DashboardResponse> obtenerMetricas(
            @RequestParam("servicioId") Integer servicioId,
            @RequestParam("fecha") @DateTimeFormat(pattern = "yyyy-MM-dd") Date fecha) {

        // 1. Recuperar los turnos históricos que coincidan estrictamente con los filtros de la rúbrica
        List<Turno> turnosFiltrados = turnoRepository.filtrarParaDashboard(servicioId, fecha);

        // 2. Calcular los conteos de cada estado usando Streams
        long pendientes = turnosFiltrados.stream().filter(t -> t.getEstado() == EstadoTurno.PENDIENTE).count();
        long atendidos = turnosFiltrados.stream().filter(t -> t.getEstado() == EstadoTurno.FINALIZADO).count();
        long cancelados = turnosFiltrados.stream().filter(t -> t.getEstado() == EstadoTurno.CANCELADO).count();
        long noPresentados = turnosFiltrados.stream().filter(t -> t.getEstado() == EstadoTurno.NO_PRESENTADO).count();

        // 3. Métrica Avanzada: Calcular promedio de tiempo de espera (Creación -> Llamado) en minutos
        double promedioEspera = turnosFiltrados.stream()
                .filter(t -> t.getFechaCreacion() != null && t.getFechaLlamado() != null)
                .mapToLong(t -> Duration.between(t.getFechaCreacion(), t.getFechaLlamado()).toMinutes())
                .average()
                .orElse(0.0);

        // 4. Métrica Avanzada: Calcular promedio de tiempo de atención (Inicio Atención -> Finalización) en minutos
        double promedioAtencion = turnosFiltrados.stream()
                .filter(t -> t.getFechaInicioAtencion() != null && t.getFechaFinalizacion() != null)
                .mapToLong(t -> Duration.between(t.getFechaInicioAtencion(), t.getFechaFinalizacion()).toMinutes())
                .average()
                .orElse(0.0);

        // 5. Empaquetar y retornar la respuesta estructurada con formato JSON
        DashboardResponse response = new DashboardResponse(pendientes, atendidos, cancelados, noPresentados, promedioEspera, promedioAtencion);
        return ResponseEntity.ok(response);
    }
}