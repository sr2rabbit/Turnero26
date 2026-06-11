package com.example.Turnero.entities;

import jakarta.persistence.*;

@Entity
@Table(name = "prioridades")
public class Prioridad {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @Column(nullable = false, unique = true)
    private String nombre;

    @Column(nullable = false)
    private Integer peso;

    @Column(name = "tiempo_maximo_espera_minutos", nullable = false)
    private Integer tiempoMaximoEsperaMinutos;

    // Getters y Setters
    public Integer getId() { return id; }
    public void setId(Integer id) { this.id = id; }
    public String getNombre() { return nombre; }
    public void setNombre(String nombre) { this.nombre = nombre; }
    public Integer getPeso() { return peso; }
    public void setPeso(Integer peso) { this.peso = peso; }
    public Integer getTiempoMaximoEsperaMinutos() { return tiempoMaximoEsperaMinutos; }
    public void setTiempoMaximoEsperaMinutos(Integer tiempoMaximoEsperaMinutos) { this.tiempoMaximoEsperaMinutos = tiempoMaximoEsperaMinutos; }
}