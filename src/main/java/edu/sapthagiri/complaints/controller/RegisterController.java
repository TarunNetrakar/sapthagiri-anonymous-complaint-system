package edu.sapthagiri.complaints.controller;

import edu.sapthagiri.complaints.entity.User;
import edu.sapthagiri.complaints.repository.UserRepository;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class RegisterController {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public RegisterController(UserRepository userRepository,
                              PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody Map<String, String> request) {

        String universityId = request.get("universityId");
        String password = request.get("password");
        String fullName = request.get("fullName");
        String role = request.get("role");

        if (universityId == null || password == null ||
            fullName == null || role == null ||
            universityId.isBlank() || password.isBlank() ||
            fullName.isBlank() || role.isBlank()) {

            return ResponseEntity.badRequest()
                    .body(Map.of("message", "All fields are required"));
        }

        // Public registration is restricted to students.
        if (!role.equalsIgnoreCase("STUDENT")) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message",
                            "Only student self-registration is allowed"));
        }

        if (password.length() < 8) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message",
                            "Password must contain at least 8 characters"));
        }

        if (userRepository.existsByUniversityId(universityId)) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("message",
                            "University ID is already registered"));
        }

        User user = new User();
        user.setUniversityId(universityId.trim());
        user.setFullName(fullName.trim());
        user.setPassword(passwordEncoder.encode(password));
        user.setRole("STUDENT");
        user.setActive(true);

        userRepository.save(user);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(Map.of("message", "Student registered successfully"));
    }
    
    // ===== ADMIN CREATE TEACHER ACCOUNT =====

    @PostMapping("/admin/create-teacher")
    public ResponseEntity<?> createTeacher(
            @RequestBody Map<String, String> request,
            jakarta.servlet.http.HttpSession session) {

        Long adminId = (Long) session.getAttribute("userId");
        String role = (String) session.getAttribute("userRole");

        if (adminId == null || role == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Please log in first"));
        }

        if (!role.equalsIgnoreCase("ADMIN")) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "Only administrators can create teacher accounts"));
        }

        User admin = userRepository.findById(adminId).orElse(null);

        if (admin == null || !admin.isActive()
                || !admin.getRole().equalsIgnoreCase("ADMIN")) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "Admin account is invalid"));
        }

        String universityId = request.get("universityId");
        String fullName = request.get("fullName");
        String password = request.get("password");

        if (universityId == null || fullName == null || password == null
                || universityId.isBlank() || fullName.isBlank()
                || password.isBlank()) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "All fields are required"));
        }

        universityId = universityId.trim();
        fullName = fullName.trim();

        if (universityId.length() > 50 || fullName.length() > 100) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "University ID or name is too long"));
        }

        if (password.length() < 8) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Password must contain at least 8 characters"));
        }

        if (userRepository.existsByUniversityId(universityId)) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("message", "University ID is already registered"));
        }

        User teacher = new User();
        teacher.setUniversityId(universityId);
        teacher.setFullName(fullName);
        teacher.setPassword(passwordEncoder.encode(password));
        teacher.setRole("TEACHER");
        teacher.setActive(true);

        userRepository.save(teacher);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(Map.of("message", "Teacher account created successfully"));
    }

    // ===== ADMIN VIEW REGISTERED TEACHERS =====

    @GetMapping("/admin/teachers")
    public ResponseEntity<?> getTeachers(
            jakarta.servlet.http.HttpSession session) {

        Long adminId = (Long) session.getAttribute("userId");
        String role = (String) session.getAttribute("userRole");

        if (adminId == null || role == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Please log in first"));
        }

        User admin = userRepository.findById(adminId).orElse(null);

        if (!role.equalsIgnoreCase("ADMIN") || admin == null
                || !admin.isActive()
                || !admin.getRole().equalsIgnoreCase("ADMIN")) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "Admin access required"));
        }

        var teachers = userRepository.findAll()
                .stream()
                .filter(user -> "TEACHER".equalsIgnoreCase(user.getRole()))
                .map(user -> Map.of(
                        "universityId", user.getUniversityId(),
                        "fullName", user.getFullName(),
                        "active", user.isActive()
                ))
                .toList();

        return ResponseEntity.ok(teachers);
    }

    // ===== ADMIN VIEW REGISTERED STUDENTS =====

    @GetMapping("/admin/students")
    public ResponseEntity<?> getStudents(
            jakarta.servlet.http.HttpSession session) {

        Long adminId = (Long) session.getAttribute("userId");
        String role = (String) session.getAttribute("userRole");

        if (adminId == null || role == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Please log in first"));
        }

        User admin = userRepository.findById(adminId).orElse(null);

        if (!role.equalsIgnoreCase("ADMIN") || admin == null
                || !admin.isActive()
                || !admin.getRole().equalsIgnoreCase("ADMIN")) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "Admin access required"));
        }

        var students = userRepository.findAll()
                .stream()
                .filter(user -> "STUDENT".equalsIgnoreCase(user.getRole()))
                .map(user -> Map.of(
                        "universityId", user.getUniversityId(),
                        "fullName", user.getFullName(),
                        "active", user.isActive()
                ))
                .toList();

        return ResponseEntity.ok(students);
    }

}