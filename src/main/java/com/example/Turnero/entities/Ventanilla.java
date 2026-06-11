package com.example.Turnero.entities;

import jakarta.persistence.*;
import java.util.List;

@Entity
@Table(name = "ventanillas")
public class Ventanilla {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @Column(name = "numero_ventanilla", nullable = false, unique = true)
    private Integer numeroVentanilla;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private EstadoVentanilla estado = EstadoVentanilla.DISPONIBLE;

    @ManyToMany(fetch = FetchType.LAZY)
    @JoinTable(
        name = "ventanilla_servicio",
        joinColumns = @JoinColumn(name = "ventanilla_id"),
        inverseJoinColumns = @JoinColumn(name = "servicio_id")
    )
    private List<Servicio> serviciosAsignados;

    // Getters y Setters
    public Integer getId() { return id; }
    public void setId(Integer id) { this.id = id; }
    public Integer getNumeroVentanilla() { return numeroVentanilla; }
    public void setNumeroVentanilla(Integer numeroVentanilla) { this.numeroVentanilla = numeroVentanilla; }
    public EstadoVentanilla getEstado() { return estado; }
    public void setEstado(EstadoVentanilla estado) { this.estado = estado; }
    public List<Servicio> getServiciosAsignados() { return serviciosAsignados; }
    public void setServiciosAsignados(List<Servicio> serviciosAsignados) { this.serviciosAsignados = serviciosAsignados; }
}