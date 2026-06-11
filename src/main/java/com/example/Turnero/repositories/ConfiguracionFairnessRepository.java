package com.example.Turnero.repositories;

import com.example.Turnero.entities.ConfiguracionFairness;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface ConfiguracionFairnessRepository extends JpaRepository<ConfiguracionFairness, Integer> {
    Optional<ConfiguracionFairness> findByClave(String clave);
}