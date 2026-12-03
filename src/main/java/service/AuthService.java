package edu.sapthagiri.complaints.service;

import edu.sapthagiri.complaints.entity.User;
import edu.sapthagiri.complaints.repository.UserRepository;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public AuthService(UserRepository userRepository,
                       PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public User login(String universityId, String rawPassword,
                      String selectedRole) {

        User user = userRepository.findByUniversityId(universityId)
                .orElseThrow(() ->
                        new RuntimeException("Invalid university ID or password"));

        if (!user.isActive()) {
            throw new RuntimeException("Your account is inactive");
        }

        if (!passwordEncoder.matches(rawPassword, user.getPassword())) {
            throw new RuntimeException("Invalid university ID or password");
        }

        if (!user.getRole().equalsIgnoreCase(selectedRole)) {
            throw new RuntimeException("Selected role does not match your account");
        }

        return user;
    }
}