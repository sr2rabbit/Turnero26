package com.example.Turnero.repositories;

import com.example.Turnero.entities.Ventanilla;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface VentanillaRepository extends JpaRepository<Ventanilla, Integer> {
    Optional<Ventanilla> findByNumeroVentanilla(Integer numeroVentanilla);
}