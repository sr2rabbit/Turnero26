package com.example.Turnero.controllers;

import com.example.Turnero.entities.Turno;
import com.example.Turnero.entities.EstadoTurno;
import com.example.Turnero.services.TurnoService;
import com.example.Turnero.repositories.HistorialTurnoRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/turnos")
@CrossOrigin(origins = "*")
public class TurnoController {

    @Autowired private TurnoService turnoService;
    @Autowired private HistorialTurnoRepository historialTurnoRepository;
    @Autowired private com.example.Turnero.repositories.TurnoRepository turnoRepository;

    // 🟢 POST: Crear Turno (Kiosco / Recepción)
    @PostMapping
    public ResponseEntity<?> crearTurno(@RequestBody Map<String, Integer> request) {
        try {
            Integer servicioId = request.get("servicioId");
            Integer prioridadId = request.get("prioridadId");
            Turno nuevoTurno = turnoService.crearTurno(servicioId, prioridadId);
            return ResponseEntity.ok(nuevoTurno);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body("Error al emitir el turno: " + e.getMessage());
        }
    }

    // 🟢 POST: Llamar Siguiente Turno (Operador / Ventanilla)
    @PostMapping("/llamar")
    public ResponseEntity<?> llamarSiguiente(@RequestBody Map<String, Integer> request) {
        try {
            Integer numeroVentanilla = request.get("numeroVentanilla");
            Integer usuarioId = request.get("usuarioId");
            
            return turnoService.llamarSiguiente(numeroVentanilla, usuarioId)
                    .map(ResponseEntity::ok)
                    .orElse(ResponseEntity.noContent().build()); // 204 No Content si la fila está vacía
        } catch (Exception e) {
            return ResponseEntity.badRequest().body("Error en la llamada de turno: " + e.getMessage());
        }
    }

    // 🟢 PATCH: Iniciar Atención
    @PatchMapping("/{id}/iniciar")
    public ResponseEntity<?> iniciarAtencion(@PathVariable Long id, @RequestBody Map<String, Integer> request) {
        try {
            Integer usuarioId = request.get("usuarioId");
            Turno turno = turnoService.cambiarEstadoTurno(id, EstadoTurno.EN_ATENCION, usuarioId, "Se inicia la atención formal del paciente.");
            return ResponseEntity.ok(turno);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // 🟢 PATCH: Finalizar Atención
    @PatchMapping("/{id}/finalizar")
    public ResponseEntity<?> finalizarAtencion(@PathVariable Long id, @RequestBody Map<String, Integer> request) {
        try {
            Integer usuarioId = request.get("usuarioId");
            Turno turno = turnoService.cambiarEstadoTurno(id, EstadoTurno.FINALIZADO, usuarioId, "Atención concluida exitosamente.");
            return ResponseEntity.ok(turno);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // 🟢 PATCH: Cancelar Turno con motivo
    @PatchMapping("/{id}/cancelar")
    public ResponseEntity<?> cancelarTurno(@PathVariable Long id, @RequestBody Map<String, Object> request) {
        try {
            Integer usuarioId = (Integer) request.get("usuarioId");
            String motivo = (String) request.get("observacion");
            Turno turno = turnoService.cambiarEstadoTurno(id, EstadoTurno.CANCELADO, usuarioId, "Turno Cancelado. Motivo: " + motivo);
            return ResponseEntity.ok(turno);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // 🟢 PATCH: Marcar como No Presentado
    @PatchMapping("/{id}/no-presentado")
    public ResponseEntity<?> marcarNoPresentado(@PathVariable Long id, @RequestBody Map<String, Integer> request) {
        try {
            Integer usuarioId = request.get("usuarioId");
            Turno turno = turnoService.cambiarEstadoTurno(id, EstadoTurno.NO_PRESENTADO, usuarioId, "El paciente no se presentó tras los llamados reglamentarios.");
            return ResponseEntity.ok(turno);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // 🟢 GET: Consultar Auditoría / Línea de Tiempo de un Turno específico (Punto 5)
    @GetMapping("/{id}/historial")
    public ResponseEntity<?> consultarHistorial(@PathVariable Long id) {
        return ResponseEntity.ok(historialTurnoRepository.findByTurnoIdOrderByFechaHoraAsc(id));
    }
    
    // 🟢 GET: Obtener los últimos 5 turnos para la Pantalla de TV (Sala de Espera)
    @GetMapping("/llamados")
    public ResponseEntity<?> obtenerTurnosLlamados() {
        try {
            // Traemos todos los turnos y filtramos en memoria los que nos interesan usando API de Streams
            java.util.List<Turno> ultimosLlamados = turnoRepository.findAll().stream()
                    .filter(t -> t.getEstado() == EstadoTurno.EN_ATENCION || t.getEstado() == EstadoTurno.FINALIZADO || t.getEstado() == EstadoTurno.NO_PRESENTADO)
                    .filter(t -> t.getFechaLlamado() != null) // Evitamos errores con turnos que nunca fueron llamados
                    .sorted((t1, t2) -> t2.getFechaLlamado().compareTo(t1.getFechaLlamado())) // Orden descendente (los más recientes primero)
                    .limit(5) // Solo necesitamos los últimos 5 para la pantalla
                    .collect(java.util.stream.Collectors.toList());
                    
            return ResponseEntity.ok(ultimosLlamados);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body("Error al cargar la pantalla: " + e.getMessage());
        }
    }
    // 🟢 GET: Estadísticas para el Dashboard (Jefe Final)
    @GetMapping("/estadisticas")
    public ResponseEntity<?> obtenerEstadisticas() {
        try {
            // Traemos todos los turnos de la base de datos
            java.util.List<Turno> todos = turnoRepository.findAll();
            
            // Contamos según el estado usando Streams de Java
            long total = todos.size();
            long pendientes = todos.stream().filter(t -> t.getEstado() == EstadoTurno.PENDIENTE).count();
            long atendidos = todos.stream().filter(t -> t.getEstado() == EstadoTurno.FINALIZADO).count();
            long noPresentados = todos.stream().filter(t -> t.getEstado() == EstadoTurno.NO_PRESENTADO).count();
            
            // Empacamos todo en un mapa para enviarlo a React
            Map<String, Object> stats = new java.util.HashMap<>();
            stats.put("totalTurnos", total);
            stats.put("pendientes", pendientes);
            stats.put("atendidos", atendidos);
            stats.put("noPresentados", noPresentados);
            
            return ResponseEntity.ok(stats);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body("Error al cargar estadísticas: " + e.getMessage());
        }
    }
    // 🟢 POST: Cierre de Día Operativo (Nivel Dios)
    @PostMapping("/cierre-dia")
    public ResponseEntity<?> cierreDeDia(@RequestBody Map<String, Integer> request) {
        try {
            Integer usuarioId = request.get("usuarioId");
            
            // Buscamos todos los turnos que se quedaron atascados en la fila
            java.util.List<Turno> pendientes = turnoRepository.findAll().stream()
                    .filter(t -> t.getEstado() == EstadoTurno.PENDIENTE)
                    .collect(java.util.stream.Collectors.toList());

            // Los cancelamos uno por uno usando tu servicio para que quede la auditoría
            for (Turno t : pendientes) {
                turnoService.cambiarEstadoTurno(t.getId(), EstadoTurno.FINALIZADO, usuarioId, "Cierre de día operativo. Paciente no atendido en la jornada.");
            }

            return ResponseEntity.ok("Se limpiaron " + pendientes.size() + " turnos de la sala de espera.");
        } catch (Exception e) {
            return ResponseEntity.badRequest().body("Error al cerrar el día: " + e.getMessage());
        }
    }
    // 🟢 GET: Lista completa de turnos para la tabla del Dashboard
    @GetMapping("/lista")
    public ResponseEntity<?> obtenerListaTurnos() {
        try {
            // Traemos todos y los ordenamos por ID descendente (los más nuevos arriba)
            java.util.List<Turno> turnos = turnoRepository.findAll().stream()
                    .sorted((t1, t2) -> t2.getId().compareTo(t1.getId()))
                    .collect(java.util.stream.Collectors.toList());
            
            return ResponseEntity.ok(turnos);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body("Error al cargar la lista: " + e.getMessage());
        }
    }
    // 🟢 GET: Cola de pacientes en espera (Para el panel del Operador)
    @GetMapping("/pendientes")
    public ResponseEntity<?> obtenerColaPendientes() {
        try {
            // Filtramos solo los pendientes y los ordenamos
            java.util.List<Turno> pendientes = turnoRepository.findAll().stream()
                    .filter(t -> t.getEstado() == EstadoTurno.PENDIENTE)
                    .sorted((t1, t2) -> {
                        // 1. Ordenamos por prioridad (Asumiendo que las prioridades especiales tienen ID mayor que 1)
                        // Si tu prioridad regular es 1, los 2, 3 y 4 saldrán primero.
                        int prioCompare = t2.getPrioridad().getId().compareTo(t1.getPrioridad().getId());
                        if (prioCompare != 0) return prioCompare;
                        
                        // 2. Si tienen la misma prioridad, ordenamos por tiempo de llegada (ID más viejo primero)
                        return t1.getId().compareTo(t2.getId());
                    })
                    .collect(java.util.stream.Collectors.toList());
            
            return ResponseEntity.ok(pendientes);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body("Error al cargar la cola: " + e.getMessage());
        }
    }
}