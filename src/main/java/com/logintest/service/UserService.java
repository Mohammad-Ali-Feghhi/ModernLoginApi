package com.logintest.service;

import com.logintest.dto.PageResponse;
import com.logintest.dto.RegisterRequest;
import com.logintest.dto.UpdateUserRequest;
import com.logintest.dto.UserResponse;
import com.logintest.dto.UserStatsResponse;
import com.logintest.entity.Role;
import com.logintest.entity.User;
import com.logintest.exception.ConflictException;
import com.logintest.exception.NotFoundException;
import com.logintest.exception.UnauthorizedException;
import com.logintest.repository.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Locale;

/**
 * All user business rules live here; controllers only translate HTTP.
 */
@Service
@Transactional(readOnly = true)
public class UserService {

    private static final int MAX_PAGE_SIZE = 50;

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public UserService(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public UserResponse register(RegisterRequest request) {
        String userName = normalize(request.userName());
        String email = normalize(request.email());

        if (userRepository.existsByUserNameIgnoreCase(userName)) {
            throw new ConflictException("این نام کاربری قبلاً ثبت شده است.", "userName");
        }
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new ConflictException("این ایمیل قبلاً ثبت شده است.", "email");
        }

        User user = new User(
                request.firstName().trim(),
                request.lastName().trim(),
                userName,
                email,
                passwordEncoder.encode(request.password()),
                Role.USER
        );
        user.setEnabled(true);
        return UserResponse.from(userRepository.save(user));
    }

    public PageResponse<UserResponse> search(String query, int page, int size) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), MAX_PAGE_SIZE);
        String normalized = query == null ? "" : query.trim();

        Page<User> result = userRepository.search(
                normalized,
                PageRequest.of(safePage, safeSize, Sort.by(Sort.Direction.DESC, "createdAt"))
        );
        return PageResponse.from(result, UserResponse::from);
    }

    public UserResponse getById(Long id) {
        return UserResponse.from(findUser(id));
    }

    public UserResponse getByUserName(String userName) {
        return userRepository.findByUserNameIgnoreCase(userName)
                .map(UserResponse::from)
                .orElseThrow(() -> new UnauthorizedException("نشست شما معتبر نیست. دوباره وارد شوید."));
    }

    /**
     * Updates a user. Only an administrator may change roles, account state or
     * another user's record; a regular user may edit only their own profile.
     */
    @Transactional
    public UserResponse update(Long id, UpdateUserRequest request, String actorUserName, boolean actorIsAdmin) {
        User user = findUser(id);

        boolean isSelf = user.getUserName().equalsIgnoreCase(actorUserName);
        if (!actorIsAdmin && !isSelf) {
            throw new AccessDeniedException("You can only edit your own profile.");
        }

        String userName = normalize(request.userName());
        String email = normalize(request.email());

        if (userRepository.existsByUserNameIgnoreCaseAndIdNot(userName, id)) {
            throw new ConflictException("این نام کاربری قبلاً ثبت شده است.", "userName");
        }
        if (userRepository.existsByEmailIgnoreCaseAndIdNot(email, id)) {
            throw new ConflictException("این ایمیل قبلاً ثبت شده است.", "email");
        }

        user.setFirstName(request.firstName().trim());
        user.setLastName(request.lastName().trim());
        user.setUserName(userName);
        user.setEmail(email);

        if (request.password() != null && !request.password().isBlank()) {
            user.setPassword(passwordEncoder.encode(request.password()));
        }

        if (actorIsAdmin) {
            user.setEnabled(Boolean.TRUE.equals(request.enabled()));
            if (request.role() != null) {
                guardLastAdminDemotion(user, request.role());
                user.setRole(request.role());
            }
        }

        return UserResponse.from(userRepository.save(user));
    }

    @Transactional
    public void delete(Long id) {
        User user = findUser(id);
        guardLastAdminRemoval(user);
        userRepository.delete(user);
    }

    public UserStatsResponse stats() {
        long total = userRepository.count();
        long active = userRepository.countByEnabled(true);
        long admins = userRepository.countByRole(Role.ADMIN);
        LocalDateTime weekAgo = LocalDate.now().minusDays(7).atStartOfDay();
        long createdRecently = userRepository.countByCreatedAtGreaterThanEqual(weekAgo);

        return new UserStatsResponse(total, active, total - active, admins, total - admins, createdRecently);
    }

    private User findUser(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("کاربر با شناسه " + id + " پیدا نشد."));
    }

    private void guardLastAdminDemotion(User user, Role newRole) {
        if (user.getRole() == Role.ADMIN && newRole != Role.ADMIN
                && userRepository.countByRole(Role.ADMIN) <= 1) {
            throw new ConflictException("حداقل یک مدیر باید در سیستم باقی بماند.", "role");
        }
    }

    private void guardLastAdminRemoval(User user) {
        if (user.getRole() == Role.ADMIN && userRepository.countByRole(Role.ADMIN) <= 1) {
            throw new ConflictException("آخرین مدیر سیستم را نمی‌توان حذف کرد.", null);
        }
    }

    private static String normalize(String value) {
        return value == null ? "" : value.trim().toLowerCase(Locale.ROOT);
    }
}
