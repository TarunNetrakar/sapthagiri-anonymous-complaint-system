
package edu.sapthagiri.complaints.service;
import java.util.List;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.UUID;

import edu.sapthagiri.complaints.entity.Complaint;
import edu.sapthagiri.complaints.entity.ComplaintOwnership;
import edu.sapthagiri.complaints.entity.User;
import edu.sapthagiri.complaints.repository.ComplaintRepository;
import edu.sapthagiri.complaints.repository.ComplaintOwnershipRepository;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ComplaintService {

    private final ComplaintRepository complaintRepository;
    private final ComplaintOwnershipRepository ownershipRepository;
    private final PasswordEncoder passwordEncoder;

    private final SecureRandom secureRandom = new SecureRandom();

    public ComplaintService(
            ComplaintRepository complaintRepository,
            ComplaintOwnershipRepository ownershipRepository,
            PasswordEncoder passwordEncoder) {

        this.complaintRepository = complaintRepository;
        this.ownershipRepository = ownershipRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public record ComplaintCreationResult(
            String complaintId,
            String trackingPin,
            String status) {
    }

    public record ComplaintTrackingResult(
            String complaintId,
            String category,
            String department,
            String title,
            String status,
            LocalDateTime dateSubmitted,
            String resolutionRemarks) {
    }

    @Transactional
    public ComplaintCreationResult createComplaint(
            String category,
            String department,
            String title,
            String description,
            User student) {

        Complaint complaint = new Complaint();

        String complaintId;

        do {
            complaintId = "SNP-" +
                    UUID.randomUUID().toString()
                            .substring(0, 8).toUpperCase();
        } while (complaintRepository.existsByComplaintId(complaintId));

        String trackingPin = String.format(
                "%06d", secureRandom.nextInt(1_000_000));

        complaint.setComplaintId(complaintId);
        complaint.setCategory(category);
        complaint.setDepartment(department);
        complaint.setTitle(title);
        complaint.setDescription(description);
        complaint.setTrackingPinHash(
                passwordEncoder.encode(trackingPin));
        complaint.setStatus("PENDING");

        Complaint savedComplaint = complaintRepository.save(complaint);

        ComplaintOwnership ownership = new ComplaintOwnership();
        ownership.setStudent(student);
        ownership.setComplaint(savedComplaint);

        ownershipRepository.save(ownership);

        return new ComplaintCreationResult(
                complaintId,
                trackingPin,
                savedComplaint.getStatus()
        );
    }

    @Transactional(readOnly = true)
    public ComplaintTrackingResult trackComplaint(
            String complaintId,
            String trackingPin) {

        Complaint complaint = complaintRepository
                .findByComplaintId(complaintId.trim())
                .orElseThrow(() ->
                        new RuntimeException(
                                "Invalid complaint ID or tracking PIN"));

        if (!passwordEncoder.matches(
                trackingPin,
                complaint.getTrackingPinHash())) {

            throw new RuntimeException(
                    "Invalid complaint ID or tracking PIN");
        }

        return new ComplaintTrackingResult(
                complaint.getComplaintId(),
                complaint.getCategory(),
                complaint.getDepartment(),
                complaint.getTitle(),
                complaint.getStatus(),
                complaint.getDateSubmitted(),
                complaint.getResolutionRemarks()
                );
    }

    // ===== GET TEACHER ASSIGNED COMPLAINTS =====

    @Transactional(readOnly = true)
    public List<Complaint> getAssignedComplaints(Long teacherId) {
        return complaintRepository.findByAssignedTeacherId(teacherId);
    }

    // ===== GET ALL COMPLAINTS FOR ADMIN =====

    @Transactional(readOnly = true)
    public List<Complaint> getAllComplaints() {
        return complaintRepository.findAll();
    }

    // ===== GET UNASSIGNED COMPLAINTS =====

    @Transactional(readOnly = true)
    public List<Complaint> getUnassignedComplaints() {
        return complaintRepository.findByAssignedTeacherIdIsNull();
    }

    // ===== ASSIGN COMPLAINT TO TEACHER =====

    @Transactional
    public Complaint assignComplaint(String complaintId, Long teacherId) {

        Complaint complaint = complaintRepository
                .findByComplaintId(complaintId)
                .orElseThrow(() ->
                        new RuntimeException("Complaint not found"));

        if (complaint.getAssignedTeacherId() != null) {
            throw new IllegalStateException(
                    "Complaint is already assigned");
        }

        complaint.setAssignedTeacherId(teacherId);

        return complaintRepository.save(complaint);
    }

    // ===== GET ALL ASSIGNMENT RECORDS =====

    @Transactional(readOnly = true)
    public List<Complaint> getAllAssignments() {
        return complaintRepository.findByAssignedTeacherIdIsNotNull();
    }

    // ===== TEACHER: UPDATE COMPLAINT STATUS =====

    @Transactional
    public Complaint updateComplaintStatus(
            String complaintId,
            Long teacherId,
            String newStatus,
            String resolutionRemarks) {

        Complaint complaint = complaintRepository
                .findByComplaintId(complaintId.trim())
                .orElseThrow(() ->
                        new RuntimeException("Complaint not found"));

        // Ensure this complaint belongs to the logged-in teacher
        if (complaint.getAssignedTeacherId() == null ||
                !complaint.getAssignedTeacherId().equals(teacherId)) {

            throw new SecurityException(
                    "You are not authorized to update this complaint");
        }

        String status = newStatus.trim().toUpperCase();

        if (!status.equals("IN_PROGRESS") &&
                !status.equals("RESOLVED")) {

            throw new IllegalArgumentException(
                    "Invalid complaint status");
        }

        if (resolutionRemarks != null &&
                resolutionRemarks.length() > 2000) {

            throw new IllegalArgumentException(
                    "Resolution remarks cannot exceed 2000 characters");
        }

        if ("RESOLVED".equals(status) &&
                (resolutionRemarks == null ||
                 resolutionRemarks.isBlank())) {

            throw new IllegalArgumentException(
                    "Resolution remarks are required to resolve a complaint");
        }

        complaint.setStatus(status);
        complaint.setResolutionRemarks(
                resolutionRemarks == null
                        ? null
                        : resolutionRemarks.trim());

        return complaintRepository.save(complaint);
    }

}
