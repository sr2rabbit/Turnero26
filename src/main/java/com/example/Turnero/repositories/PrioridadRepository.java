package com.example.Turnero.repositories;

import com.example.Turnero.entities.Prioridad;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface PrioridadRepository extends JpaRepository<Prioridad, Integer> {
    Optional<Prioridad> findByNombre(String nombre);
}