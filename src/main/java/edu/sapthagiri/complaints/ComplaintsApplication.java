
package edu.sapthagiri.complaints;

import edu.sapthagiri.complaints.entity.User;
import edu.sapthagiri.complaints.repository.UserRepository;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.security.crypto.password.PasswordEncoder;

@SpringBootApplication
public class ComplaintsApplication {

    public static void main(String[] args) {
        SpringApplication.run(ComplaintsApplication.class, args);
    }

    @Bean
    CommandLineRunner createInitialAdmin(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder) {

        return args -> {

            boolean adminExists = userRepository.findAll()
                    .stream()
                    .anyMatch(user ->
                            "ADMIN".equalsIgnoreCase(user.getRole()));

            if (adminExists) {
                System.out.println("Admin account already exists.");
                return;
            }

            String adminId = "SNP-ADM-001";
            String initialPassword =
                    System.getenv("ADMIN_INITIAL_PASSWORD");

            if (initialPassword == null || initialPassword.isBlank()) {
                throw new IllegalStateException(
                        "ADMIN_INITIAL_PASSWORD environment variable is missing.");
            }

            if (userRepository.findByUniversityId(adminId).isPresent()) {
                throw new IllegalStateException(
                        "SNP-ADM-001 already exists but is not an Admin.");
            }

            User admin = new User();
            admin.setUniversityId(adminId);
            admin.setFullName("System Administrator");
            admin.setPassword(passwordEncoder.encode(initialPassword));
            admin.setRole("ADMIN");
            admin.setActive(true);

            userRepository.save(admin);

            System.out.println("Initial Admin account created.");
            System.out.println("Admin ID: SNP-ADM-001");
        };
    }
}
