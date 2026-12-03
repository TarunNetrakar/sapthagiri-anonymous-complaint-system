
package edu.sapthagiri.complaints.controller;

import edu.sapthagiri.complaints.entity.Complaint;
import edu.sapthagiri.complaints.entity.ComplaintOwnership;
import edu.sapthagiri.complaints.entity.User;
import edu.sapthagiri.complaints.repository.ComplaintOwnershipRepository;
import edu.sapthagiri.complaints.repository.UserRepository;
import edu.sapthagiri.complaints.service.ComplaintService;

import jakarta.servlet.http.HttpSession;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/complaints")
public class ComplaintController {

    private final ComplaintService complaintService;
    private final UserRepository userRepository;
    private final ComplaintOwnershipRepository ownershipRepository;

    public ComplaintController(
            ComplaintService complaintService,
            UserRepository userRepository,
            ComplaintOwnershipRepository ownershipRepository) {

        this.complaintService = complaintService;
        this.userRepository = userRepository;
        this.ownershipRepository = ownershipRepository;
    }

    // ===== STUDENT: SUBMIT COMPLAINT =====

    @PostMapping("/submit")
    public ResponseEntity<?> submitComplaint(
            @RequestBody Map<String, String> request,
            HttpSession session) {

        Long userId = (Long) session.getAttribute("userId");
        String role = (String) session.getAttribute("userRole");

        if (userId == null || role == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Please log in first"));
        }

        if (!role.equalsIgnoreCase("STUDENT")) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "Only students can submit complaints"));
        }

        String category = request.get("category");
        String department = request.get("department");
        String title = request.get("title");
        String description = request.get("description");

        if (category == null || department == null
                || title == null || description == null
                || category.isBlank() || department.isBlank()
                || title.isBlank() || description.isBlank()) {

            return ResponseEntity.badRequest()
                    .body(Map.of("message", "All complaint fields are required"));
        }

        if (title.trim().length() > 200
                || category.trim().length() > 100
                || department.trim().length() > 100) {

            return ResponseEntity.badRequest()
                    .body(Map.of("message", "One or more fields exceed the allowed length"));
        }

        if (description.trim().length() > 10000) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Description is too long"));
        }

        User student = userRepository.findById(userId).orElse(null);

        if (student == null || !student.isActive()
                || !student.getRole().equalsIgnoreCase("STUDENT")) {

            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Student account is invalid"));
        }

        try {
            ComplaintService.ComplaintCreationResult result =
                    complaintService.createComplaint(
                            category.trim(),
                            department.trim(),
                            title.trim(),
                            description.trim(),
                            student
                    );

            return ResponseEntity.status(HttpStatus.CREATED).body(
                    Map.of(
                            "message", "Complaint submitted successfully",
                            "complaintId", result.complaintId(),
                            "trackingPin", result.trackingPin(),
                            "status", result.status()
                    )
            );

        } catch (Exception ex) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("message", "Unable to submit complaint"));
        }
    }

    // ===== TRACK COMPLAINT =====

    @PostMapping("/track")
    public ResponseEntity<?> trackComplaint(
            @RequestBody Map<String, String> request) {

        String complaintId = request.get("complaintId");
        String trackingPin = request.get("trackingPin");

        if (complaintId == null || trackingPin == null
                || complaintId.isBlank() || trackingPin.isBlank()) {

            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Complaint ID and Tracking PIN are required"));
        }

        if (!trackingPin.matches("\\d{6}")) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Tracking PIN must contain exactly 6 digits"));
        }

        try {
            ComplaintService.ComplaintTrackingResult result =
                    complaintService.trackComplaint(
                            complaintId,
                            trackingPin
                    );

            return ResponseEntity.ok(result);

        } catch (RuntimeException ex) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Invalid complaint ID or tracking PIN"));
        }
    }

    // ===== STUDENT: GET MY COMPLAINTS =====

    @GetMapping("/my")
    public ResponseEntity<?> getMyComplaints(HttpSession session) {

        Long userId = (Long) session.getAttribute("userId");
        String role = (String) session.getAttribute("userRole");

        if (userId == null || role == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Please log in first"));
        }

        if (!role.equalsIgnoreCase("STUDENT")) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "Only students can view their complaints"));
        }

        User student = userRepository.findById(userId).orElse(null);

        if (student == null || !student.isActive()
                || !student.getRole().equalsIgnoreCase("STUDENT")) {

            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Student account is invalid"));
        }

        List<ComplaintOwnership> records =
                ownershipRepository.findByStudent_Id(userId);

        List<Map<String, Object>> complaints = records.stream()
                .map(record -> {
                    var complaint = record.getComplaint();

                    return Map.<String, Object>of(
                            "complaintId", complaint.getComplaintId(),
                            "title", complaint.getTitle(),
                            "category", complaint.getCategory(),
                            "department", complaint.getDepartment(),
                            "dateSubmitted", complaint.getDateSubmitted(),
                            "status", complaint.getStatus()
                    );
                })
                .toList();

        return ResponseEntity.ok(complaints);
    }

    // ===== TEACHER: GET ASSIGNED COMPLAINTS =====

    @GetMapping("/assigned")
    public ResponseEntity<?> getAssignedComplaints(HttpSession session) {

        Long teacherId = (Long) session.getAttribute("userId");
        String role = (String) session.getAttribute("userRole");

        if (teacherId == null || role == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Please log in first"));
        }

        if (!role.equalsIgnoreCase("TEACHER")) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "Only teachers can view assigned complaints"));
        }

        User teacher = userRepository.findById(teacherId).orElse(null);

        if (teacher == null || !teacher.isActive()
                || !teacher.getRole().equalsIgnoreCase("TEACHER")) {

            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Teacher account is invalid"));
        }

        List<Complaint> records =
                complaintService.getAssignedComplaints(teacherId);

        List<Map<String, Object>> complaints = records.stream()
                .map(complaint -> Map.<String, Object>of(
                        "complaintId", complaint.getComplaintId(),
                        "title", complaint.getTitle(),
                        "category", complaint.getCategory(),
                        "department", complaint.getDepartment(),
                        "dateSubmitted", complaint.getDateSubmitted(),
                        "status", complaint.getStatus()
                ))
                .toList();

        return ResponseEntity.ok(complaints);
    }

    // ===== ADMIN: VIEW ALL COMPLAINTS =====

    @GetMapping("/admin/all")
    public ResponseEntity<?> getAllComplaints(HttpSession session) {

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

        List<Complaint> records = complaintService.getAllComplaints();

        List<Map<String, Object>> complaints = records.stream()
                .map(complaint -> Map.<String, Object>of(
                        "complaintId", complaint.getComplaintId(),
                        "title", complaint.getTitle(),
                        "category", complaint.getCategory(),
                        "department", complaint.getDepartment(),
                        "dateSubmitted", complaint.getDateSubmitted(),
                        "status", complaint.getStatus()
                ))
                .toList();

        return ResponseEntity.ok(complaints);
    }

    // ===== ADMIN: VERIFY ADMIN SESSION =====

    private boolean isValidAdmin(HttpSession session) {

        Long adminId = (Long) session.getAttribute("userId");
        String role = (String) session.getAttribute("userRole");

        if (adminId == null || role == null
                || !role.equalsIgnoreCase("ADMIN")) {
            return false;
        }

        User admin = userRepository.findById(adminId).orElse(null);

        return admin != null && admin.isActive()
                && "ADMIN".equalsIgnoreCase(admin.getRole());
    }

    // ===== ADMIN: GET UNASSIGNED COMPLAINTS =====

    @GetMapping("/admin/unassigned")
    public ResponseEntity<?> getUnassignedComplaints(HttpSession session) {

        if (!isValidAdmin(session)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "Admin access required"));
        }

        List<Complaint> records =
                complaintService.getUnassignedComplaints();

        List<Map<String, Object>> result = records.stream()
                .map(c -> Map.<String, Object>of(
                        "complaintId", c.getComplaintId(),
                        "title", c.getTitle(),
                        "category", c.getCategory(),
                        "department", c.getDepartment(),
                        "status", c.getStatus()
                ))
                .toList();

        return ResponseEntity.ok(result);
    }

    // ===== ADMIN: GET ACTIVE TEACHERS =====

    @GetMapping("/admin/teachers")
    public ResponseEntity<?> getActiveTeachers(HttpSession session) {

        if (!isValidAdmin(session)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "Admin access required"));
        }

        List<Map<String, Object>> teachers = userRepository.findAll()
                .stream()
                .filter(u -> u.isActive()
                        && "TEACHER".equalsIgnoreCase(u.getRole()))
                .map(u -> Map.<String, Object>of(
                        "id", u.getId(),
                        "universityId", u.getUniversityId(),
                        "fullName", u.getFullName()
                ))
                .toList();

        return ResponseEntity.ok(teachers);
    }

    // ===== ADMIN: ASSIGN COMPLAINT TO TEACHER =====

    @PostMapping("/admin/assign")
    public ResponseEntity<?> assignComplaint(
            @RequestBody Map<String, String> request,
            HttpSession session) {

        if (!isValidAdmin(session)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "Admin access required"));
        }

        String complaintId = request.get("complaintId");
        String teacherIdValue = request.get("teacherId");

        if (complaintId == null || complaintId.isBlank()
                || teacherIdValue == null || teacherIdValue.isBlank()) {

            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Complaint and teacher are required"));
        }

        Long teacherId;

        try {
            teacherId = Long.parseLong(teacherIdValue);
        } catch (NumberFormatException ex) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Invalid teacher ID"));
        }

        User teacher = userRepository.findById(teacherId).orElse(null);

        if (teacher == null || !teacher.isActive()
                || !"TEACHER".equalsIgnoreCase(teacher.getRole())) {

            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Selected teacher is invalid"));
        }

        try {
            Complaint assigned = complaintService.assignComplaint(
                    complaintId.trim(),
                    teacherId
            );

            return ResponseEntity.ok(Map.of(
                    "message", "Complaint assigned successfully",
                    "complaintId", assigned.getComplaintId(),
                    "teacherName", teacher.getFullName()
            ));

        } catch (IllegalStateException ex) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("message", ex.getMessage()));

        } catch (RuntimeException ex) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("message", "Complaint not found"));
        }
    }

    // ===== TEACHER: UPDATE ASSIGNED COMPLAINT STATUS =====

    @PutMapping("/teacher/update-status")
    public ResponseEntity<?> updateComplaintStatus(
            @RequestBody Map<String, String> request,
            HttpSession session) {

        Long teacherId = (Long) session.getAttribute("userId");
        String role = (String) session.getAttribute("userRole");

        if (teacherId == null || role == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Please log in first"));
        }

        if (!"TEACHER".equalsIgnoreCase(role)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "Teacher access required"));
        }

        User teacher = userRepository.findById(teacherId).orElse(null);

        if (teacher == null || !teacher.isActive()
                || !"TEACHER".equalsIgnoreCase(teacher.getRole())) {

            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "Invalid teacher account"));
        }

        String complaintId = request.get("complaintId");
        String status = request.get("status");
        String remarks = request.get("resolutionRemarks");

        if (complaintId == null || complaintId.isBlank()
                || status == null || status.isBlank()) {

            return ResponseEntity.badRequest()
                    .body(Map.of("message",
                            "Complaint ID and status are required"));
        }

        try {
            Complaint updated = complaintService.updateComplaintStatus(
                    complaintId,
                    teacherId,
                    status,
                    remarks
            );

            return ResponseEntity.ok(Map.of(
                    "message", "Complaint status updated successfully",
                    "complaintId", updated.getComplaintId(),
                    "status", updated.getStatus()
            ));

        } catch (SecurityException ex) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", ex.getMessage()));

        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", ex.getMessage()));

        } catch (RuntimeException ex) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("message", "Complaint not found"));
        }
    }
}
