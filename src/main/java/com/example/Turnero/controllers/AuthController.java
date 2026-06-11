package com.example.Turnero.controllers;

import com.example.Turnero.entities.Usuario;
import com.example.Turnero.repositories.UsuarioRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = "*") 
public class AuthController {

    @Autowired 
    private UsuarioRepository usuarioRepository;

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody Map<String, String> credentials) {
        String username = credentials.get("username");
        String password = credentials.get("password");

        return usuarioRepository.findByUsername(username)
                .map(usuario -> {
                    // Validación básica contra la base de datos parametrizada
                    if (usuario.getPassword().equals(password)) {
                        Map<String, Object> response = new HashMap<>();
                        // 🟢 CORREGIDO: Se usa .put() para mapas clave-valor
                        response.put("id", usuario.getId());
                        response.put("username", usuario.getUsername());
                        response.put("nombreCompleto", usuario.getNombreCompleto());
                        response.put("rol", usuario.getRol().getNombre()); 
                        return ResponseEntity.ok(response);
                    }
                    return ResponseEntity.status(401).body("Contraseña incorrecta.");
                })
                .orElse(ResponseEntity.status(404).body("El usuario no existe en el sistema."));
    }
}