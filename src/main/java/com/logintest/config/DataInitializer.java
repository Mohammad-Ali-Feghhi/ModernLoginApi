package com.logintest.config;

import com.logintest.entity.Role;
import com.logintest.entity.User;
import com.logintest.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Creates one administrator when the users table is empty, so the application
 * is usable on a fresh database. Credentials come from the environment.
 */
@Component
public class DataInitializer implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final String adminUsername;
    private final String adminPassword;
    private final String adminEmail;
    private final String adminFirstName;
    private final String adminLastName;

    public DataInitializer(UserRepository userRepository,
                           PasswordEncoder passwordEncoder,
                           @Value("${app.seed.admin-username}") String adminUsername,
                           @Value("${app.seed.admin-password}") String adminPassword,
                           @Value("${app.seed.admin-email}") String adminEmail,
                           @Value("${app.seed.admin-first-name}") String adminFirstName,
                           @Value("${app.seed.admin-last-name}") String adminLastName) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.adminUsername = adminUsername;
        this.adminPassword = adminPassword;
        this.adminEmail = adminEmail;
        this.adminFirstName = adminFirstName;
        this.adminLastName = adminLastName;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (userRepository.count() > 0) {
            return;
        }

        if (adminPassword == null || adminPassword.isBlank()) {
            log.warn("No administrator was created: set ADMIN_PASSWORD and start again.");
            return;
        }

        User admin = new User(adminFirstName, adminLastName, adminUsername, adminEmail,
                passwordEncoder.encode(adminPassword), Role.ADMIN);
        admin.setEnabled(true);
        userRepository.save(admin);

        log.info("Seeded first administrator account '{}'. Change its password after the first login.",
                adminUsername);
    }
}
