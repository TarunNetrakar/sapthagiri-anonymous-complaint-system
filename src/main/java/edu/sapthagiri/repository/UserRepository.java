package edu.sapthagiri.complaints.repository;

import edu.sapthagiri.complaints.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByUniversityId(String universityId);

    boolean existsByUniversityId(String universityId);
}