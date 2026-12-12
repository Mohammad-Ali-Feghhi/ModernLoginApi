package com.logintest.service;

import com.logintest.dto.LoginRequest;
import com.logintest.dto.UserResponse;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.logout.SecurityContextLogoutHandler;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.stereotype.Service;

/**
 * Handles login and logout by hand so the API stays JSON only, while still
 * using the Spring Security filter chain, session fixation protection and the
 * password encoder.
 */
@Service
public class AuthService {

    private final AuthenticationManager authenticationManager;
    private final UserService userService;
    private final int rememberMeDays;

    public AuthService(AuthenticationManager authenticationManager,
                       UserService userService,
                       @Value("${app.security.remember-me-days:7}") int rememberMeDays) {
        this.authenticationManager = authenticationManager;
        this.userService = userService;
        this.rememberMeDays = rememberMeDays;
    }

    public UserResponse login(LoginRequest request, HttpServletRequest httpRequest, HttpServletResponse httpResponse) {
        Authentication authentication;
        try {
            authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(request.userName().trim(), request.password()));
        } catch (DisabledException ex) {
            throw new com.logintest.exception.UnauthorizedException("این حساب غیرفعال است. با مدیر سیستم تماس بگیرید.");
        } catch (AuthenticationException ex) {
            throw new com.logintest.exception.UnauthorizedException("نام کاربری یا گذرواژه نادرست است.");
        }

        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(authentication);
        SecurityContextHolder.setContext(context);

        HttpSession session = httpRequest.getSession(true);
        httpRequest.changeSessionId();
        session.setAttribute(HttpSessionSecurityContextRepository.SPRING_SECURITY_CONTEXT_KEY, context);
        session.setMaxInactiveInterval(request.rememberMe()
                ? rememberMeDays * 24 * 60 * 60
                : 30 * 60);

        return userService.getByUserName(authentication.getName());
    }

    public void logout(HttpServletRequest httpRequest, HttpServletResponse httpResponse) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        new SecurityContextLogoutHandler().logout(httpRequest, httpResponse, authentication);
        SecurityContextHolder.clearContext();
    }
}
