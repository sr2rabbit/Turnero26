package com.example.Turnero.services;

import com.example.Turnero.entities.*;
import com.example.Turnero.repositories.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.Duration;
import java.util.List;
import java.util.Optional;

@Service
public class TurnoService {

    @Autowired private TurnoRepository turnoRepository;
    @Autowired private ServicioRepository servicioRepository;
    @Autowired private PrioridadRepository prioridadRepository;
    @Autowired private VentanillaRepository ventanillaRepository;
    @Autowired private UsuarioRepository usuarioRepository;
    @Autowired private HistorialTurnoRepository historialTurnoRepository;
    @Autowired private ConfiguracionFairnessRepository fairnessRepository;

    private int prioritariosAtendidosSeguidos = 0;

    @Transactional
    public Turno crearTurno(Integer servicioId, Integer prioridadId) {
        procesarAgingDinamico();

        Servicio servicio = servicioRepository.findById(servicioId)
                .orElseThrow(() -> new IllegalArgumentException("El servicio especificado no existe o está inactivo."));
        Prioridad prioridad = prioridadRepository.findById(prioridadId)
                .orElseThrow(() -> new IllegalArgumentException("La categoría de prioridad no existe."));

        long conteoHoy = turnoRepository.countByServicioIdAndFechaCreacionActual(servicioId);
        long siguienteNumero = conteoHoy + 1;

        String fechaFormato = LocalDateTime.now().format(java.time.format.DateTimeFormatter.ofPattern("yyyyMMdd"));
        String codigoGenerado = String.format("%s-%s-%03d", servicio.getPrefijo(), fechaFormato, siguienteNumero);

        Turno nuevoTurno = new Turno();
        nuevoTurno.setCodigo(codigoGenerado);
        nuevoTurno.setServicio(servicio);
        nuevoTurno.setPrioridad(prioridad);
        nuevoTurno.setEstado(EstadoTurno.PENDIENTE);
        nuevoTurno.setFechaCreacion(LocalDateTime.now());

        Turno turnoGuardado = turnoRepository.save(nuevoTurno);
        registrarAuditoria(turnoGuardado, null, EstadoTurno.PENDIENTE.name(), null, "Turno emitido desde el Kiosco digital.");

        return turnoGuardado;
    }

    @Transactional
    public Optional<Turno> llamarSiguiente(Integer numeroVentanilla, Integer usuarioId) {
        Ventanilla ventanilla = ventanillaRepository.findByNumeroVentanilla(numeroVentanilla)
                .orElseThrow(() -> new IllegalArgumentException("La ventanilla especificada no existe."));
        Usuario operador = usuarioRepository.findById(usuarioId)
                .orElseThrow(() -> new IllegalArgumentException("Usuario operador no válido."));

        if (ventanilla.getEstado() == EstadoVentanilla.PAUSADA) {
            throw new IllegalStateException("La ventanilla se encuentra pausada. No puede llamar turnos.");
        }

        int maxPrioritarios = fairnessRepository.findByClave("RATIO_PRIORITARIOS").map(ConfiguracionFairness::getValor).orElse(3);
        List<Turno> filaCompatible = turnoRepository.findTurnosCompatiblesParaLlamar(EstadoTurno.PENDIENTE, ventanilla.getId());

        if (filaCompatible.isEmpty()) {
            return Optional.empty();
        }

        Turno turnoSeleccionado = null;

        if (prioritariosAtendidosSeguidos >= maxPrioritarios) {
            turnoSeleccionado = filaCompatible.stream()
                    .filter(t -> t.getPrioridad().getPeso() == 0)
                    .findFirst()
                    .orElse(null);

            if (turnoSeleccionado != null) {
                prioritariosAtendidosSeguidos = 0;
                System.out.println("⚖️ Ratio Fairness Activo: Se forzó el llamado de un turno Regular.");
            }
        }

        if (turnoSeleccionado == null) {
            turnoSeleccionado = filaCompatible.get(0);

            if (turnoSeleccionado.getPrioridad().getPeso() > 0) { // <--- CORREGIDO AQUÍ
                prioritariosAtendidosSeguidos++;
            } else {
                prioritariosAtendidosSeguidos = 0;
            }
        }

        EstadoTurno estadoAnterior = turnoSeleccionado.getEstado();
        turnoSeleccionado.setEstado(EstadoTurno.LLAMADO);
        turnoSeleccionado.setFechaLlamado(LocalDateTime.now());
        turnoSeleccionado.setVentanilla(ventanilla);
        turnoSeleccionado.setUsuarioResponsable(operador);

        ventanilla.setEstado(EstadoVentanilla.OCUPADA);
        ventanillaRepository.save(ventanilla);

        Turno turnoActualizado = turnoRepository.save(turnoSeleccionado);
        registrarAuditoria(turnoActualizado, estadoAnterior.name(), EstadoTurno.LLAMADO.name(), operador, "Paciente llamado a ventanilla " + numeroVentanilla);

        return Optional.of(turnoActualizado);
    }

    @Transactional
    public Turno cambiarEstadoTurno(Long turnoId, EstadoTurno nuevoEstado, Integer usuarioId, String observacion) {
        Turno turno = turnoRepository.findById(turnoId)
                .orElseThrow(() -> new IllegalArgumentException("Turno no encontrado."));
        Usuario usuario = usuarioRepository.findById(usuarioId).orElse(null);
        
        EstadoTurno estadoAnterior = turno.getEstado();

        if (estadoAnterior == EstadoTurno.CANCELADO || estadoAnterior == EstadoTurno.FINALIZADO || estadoAnterior == EstadoTurno.NO_PRESENTADO) {
            throw new IllegalStateException("No se pueden realizar transiciones desde un estado de cierre.");
        }

        turno.setEstado(nuevoEstado);

        if (nuevoEstado == EstadoTurno.EN_ATENCION) {
            turno.setFechaInicioAtencion(LocalDateTime.now());
        } else if (nuevoEstado == EstadoTurno.FINALIZADO) {
            turno.setFechaFinalizacion(LocalDateTime.now());
            liberarVentanilla(turno.getVentanilla());
        } else if (nuevoEstado == EstadoTurno.CANCELADO || nuevoEstado == EstadoTurno.NO_PRESENTADO) {
            liberarVentanilla(turno.getVentanilla());
        }

        Turno turnoGuardado = turnoRepository.save(turno);
        registrarAuditoria(turnoGuardado, estadoAnterior.name(), nuevoEstado.name(), usuario, observacion);

        return turnoGuardado;
    }

    private void procesarAgingDinamico() {
        List<Turno> pendientes = turnoRepository.findByEstadoOrderByFechaCreacionAsc(EstadoTurno.PENDIENTE);
        
        Prioridad maximaPrioridad = prioridadRepository.findAll().stream()
                .max((p1, p2) -> Integer.compare(p1.getPeso(), p2.getPeso()))
                .orElse(null);

        for (Turno t : pendientes) {
            long minutosEsperando = Duration.between(t.getFechaCreacion(), LocalDateTime.now()).toMinutes();
            int tiempoLimite = t.getPrioridad().getTiempoMaximoEsperaMinutos();

            if (minutosEsperando > tiempoLimite && t.getPrioridad().getPeso() < maximaPrioridad.getPeso()) {
                Optional<Prioridad> siguientePrioridad = prioridadRepository.findAll().stream()
                        .filter(p -> p.getPeso() == t.getPrioridad().getPeso() + 1) // <--- CORREGIDO AQUÍ
                        .findFirst();

                if (siguientePrioridad.isPresent()) {
                    String obs = "AGING APLICADO: Superó el límite de " + tiempoLimite + " min de espera.";
                    t.setPrioridad(siguientePrioridad.get());
                    turnoRepository.save(t);
                    registrarAuditoria(t, "PENDIENTE", "PENDIENTE", null, obs);
                }
            }
        }
    }

    private void registrarAuditoria(Turno turno, String anterior, String nuevo, Usuario usuario, String obs) {
        HistorialTurno historial = new HistorialTurno();
        historial.setTurno(turno);
        historial.setEstadoAnterior(anterior);
        historial.setEstadoNuevo(nuevo);
        historial.setUsuario(usuario);
        historial.setObservacion(obs);
        historial.setFechaHora(LocalDateTime.now());
        historialTurnoRepository.save(historial);
    }

    private void liberarVentanilla(Ventanilla ventanilla) {
        if (ventanilla != null) {
            ventanilla.setEstado(EstadoVentanilla.DISPONIBLE);
            ventanillaRepository.save(ventanilla);
        }
    }
}