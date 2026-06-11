package com.example.Turnero.entities;

public class DashboardResponse {
    private long pendientes;
    private long atendidos;
    private long cancelados;
    private long noPresentados;
    private double promedioEsperaMinutos;
    private double promedioAtencionMinutos;

    // Constructor completo
    public DashboardResponse(long pendientes, long atendidos, long cancelados, long noPresentados, 
                             double promedioEsperaMinutos, double promedioAtencionMinutos) {
        this.pendientes = pendientes;
        this.atendidos = atendidos;
        this.cancelados = cancelados;
        this.noPresentados = noPresentados;
        this.promedioEsperaMinutos = promedioEsperaMinutos;
        this.promedioAtencionMinutos = promedioAtencionMinutos;
    }

    // Getters y Setters
    public long getPendientes() { return pendientes; }
    public void setPendientes(long pendientes) { this.pendientes = pendientes; }
    public long getAtendidos() { return atendidos; }
    public void setAtendidos(long atendidos) { this.atendidos = atendidos; }
    public long getCancelados() { return cancelados; }
    public void setCancelados(long cancelados) { this.cancelados = cancelados; }
    public long getNoPresentados() { return noPresentados; }
    public void setNoPresentados(long noPresentados) { this.noPresentados = noPresentados; }
    public double getPromedioEsperaMinutos() { return promedioEsperaMinutos; }
    public void setPromedioEsperaMinutos(double promedioEsperaMinutos) { this.promedioEsperaMinutos = promedioEsperaMinutos; }
    public double getPromedioAtencionMinutos() { return promedioAtencionMinutos; }
    public void setPromedioAtencionMinutos(double promedioAtencionMinutos) { this.promedioAtencionMinutos = promedioAtencionMinutos; }
}