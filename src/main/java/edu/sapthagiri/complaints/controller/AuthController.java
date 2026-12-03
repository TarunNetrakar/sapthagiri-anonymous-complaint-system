
package edu.sapthagiri.complaints.controller;

import edu.sapthagiri.complaints.entity.User;
import edu.sapthagiri.complaints.service.AuthService;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(
            @RequestBody Map<String, String> request,
            HttpServletRequest httpRequest) {

        String universityId = request.get("universityId");
        String password = request.get("password");
        String role = request.get("role");

        if (universityId == null || password == null || role == null
                || universityId.isBlank()
                || password.isBlank()
                || role.isBlank()) {

            return ResponseEntity.badRequest().body(
                    Map.of("message", "All login fields are required"));
        }

        try {
            User user = authService.login(
                    universityId.trim(),
                    password,
                    role.trim()
            );

            // Prevent session fixation
            HttpSession oldSession = httpRequest.getSession(false);

            if (oldSession != null) {
                oldSession.invalidate();
            }

            HttpSession session = httpRequest.getSession(true);
            session.setMaxInactiveInterval(30 * 60);

            session.setAttribute("userId", user.getId());
            session.setAttribute("userRole", user.getRole());
            session.setAttribute("fullName", user.getFullName());

            return ResponseEntity.ok(Map.of(
                    "message", "Login successful",
                    "fullName", user.getFullName(),
                    "role", user.getRole()
            ));

        } catch (RuntimeException ex) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(
                    Map.of("message", ex.getMessage()));
        }
    }

    @PostMapping("/logout")
    public ResponseEntity<?> logout(HttpServletRequest request) {

        HttpSession session = request.getSession(false);

        if (session != null) {
            session.invalidate();
        }

        return ResponseEntity.ok(
                Map.of("message", "Logged out successfully"));
    }

    @GetMapping("/me")
    public ResponseEntity<?> currentUser(HttpSession session) {

        Long userId = (Long) session.getAttribute("userId");

        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(
                    Map.of("message", "Please log in first"));
        }

        return ResponseEntity.ok(Map.of(
                "userId", userId,
                "fullName", session.getAttribute("fullName"),
                "role", session.getAttribute("userRole")
        ));
    }
}
