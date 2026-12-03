
package edu.sapthagiri.complaints.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "complaints")
public class Complaint {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 40)
    private String complaintId;

    @Column(nullable = false, length = 100)
    private String category;

    @Column(nullable = false, length = 100)
    private String department;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String description;

    @Column(nullable = false, length = 255)
    private String trackingPinHash;

    @Column(nullable = false, length = 30)
    private String status = "PENDING";

    @Column
    private Long assignedTeacherId;

    @Column(columnDefinition = "TEXT")
    private String resolutionRemarks;

    @Column(nullable = false)
    private LocalDateTime dateSubmitted;

    public Complaint() {
    }

    @PrePersist
    public void beforeSave() {
        if (dateSubmitted == null) {
            dateSubmitted = LocalDateTime.now();
        }
    }

    public Long getId() {
        return id;
    }

    public String getComplaintId() {
        return complaintId;
    }

    public void setComplaintId(String complaintId) {
        this.complaintId = complaintId;
    }

    public String getCategory() {
        return category;
    }

    public void setCategory(String category) {
        this.category = category;
    }

    public String getDepartment() {
        return department;
    }

    public void setDepartment(String department) {
        this.department = department;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getTrackingPinHash() {
        return trackingPinHash;
    }

    public void setTrackingPinHash(String trackingPinHash) {
        this.trackingPinHash = trackingPinHash;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public Long getAssignedTeacherId() {
        return assignedTeacherId;
    }

    public void setAssignedTeacherId(Long assignedTeacherId) {
        this.assignedTeacherId = assignedTeacherId;
    }

    public String getResolutionRemarks() {
        return resolutionRemarks;
    }

    public void setResolutionRemarks(String resolutionRemarks) {
        this.resolutionRemarks = resolutionRemarks;
    }

    public LocalDateTime getDateSubmitted() {
        return dateSubmitted;
    }

    public void setDateSubmitted(LocalDateTime dateSubmitted) {
        this.dateSubmitted = dateSubmitted;
    }
}
