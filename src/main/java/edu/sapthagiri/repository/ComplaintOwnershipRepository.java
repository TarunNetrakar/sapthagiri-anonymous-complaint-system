package edu.sapthagiri.complaints.repository;

import edu.sapthagiri.complaints.entity.ComplaintOwnership;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.List;

@Repository
public interface ComplaintOwnershipRepository
        extends JpaRepository<ComplaintOwnership, Long> {

    Optional<ComplaintOwnership> findByComplaint_ComplaintId(
            String complaintId);

    List<ComplaintOwnership> findByStudent_Id(Long studentId);

    boolean existsByComplaint_ComplaintId(String complaintId);
}