
package edu.sapthagiri.complaints.repository;
import java.util.List;
import edu.sapthagiri.complaints.entity.Complaint;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface ComplaintRepository extends JpaRepository<Complaint, Long> {

    Optional<Complaint> findByComplaintId(String complaintId);

    boolean existsByComplaintId(String complaintId);
    List<Complaint> findByAssignedTeacherId(Long teacherId);

    // Get complaints that have not been assigned
    List<Complaint> findByAssignedTeacherIdIsNull();

    // Get complaints that have already been assigned
    List<Complaint> findByAssignedTeacherIdIsNotNull();

}
