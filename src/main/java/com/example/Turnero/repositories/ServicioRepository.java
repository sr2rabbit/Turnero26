package com.example.Turnero.repositories;

import com.example.Turnero.entities.Servicio;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ServicioRepository extends JpaRepository<Servicio, Integer> {
    List<Servicio> findByActivoTrue(); // Para el Kiosco (solo servicios activos)
}