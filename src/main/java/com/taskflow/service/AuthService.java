
package com.taskflow.service;

import com.taskflow.dto.request.LoginRequestDTO;
import com.taskflow.dto.response.AuthResponseDTO;
import com.taskflow.entity.User;
import com.taskflow.repository.UserRepository;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Service;

@Service
public class AuthService {

    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final UserRepository userRepository;

    @Value("${jwt.expiration}")
    private long expiration;

    public AuthService(
            AuthenticationManager authenticationManager,
            JwtService jwtService,
            UserRepository userRepository) {

        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
        this.userRepository = userRepository;
    }

    public AuthResponseDTO login(LoginRequestDTO request) {

        String email = request.getEmail().trim().toLowerCase();

        // Find the registered account
        User user = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new BadCredentialsException(
                                "Invalid email or password"
                        )
                );

        // Google-only accounts without passwords cannot use
        // email and password authentication.
        if (user.getPassword() == null ||
                user.getPassword().isBlank()) {

            throw new BadCredentialsException(
                    "Please set a password before using email login"
            );
        }

        // Authenticate using Spring Security
        Authentication authentication =
                authenticationManager.authenticate(
                        new UsernamePasswordAuthenticationToken(
                                email,
                                request.getPassword()
                        )
                );

        // Get authenticated user details
        UserDetails userDetails =
                (UserDetails) authentication.getPrincipal();

        // Generate JWT token
        String token = jwtService.generateToken(userDetails);

        // Return authentication response
        return new AuthResponseDTO(
                token,
                "Bearer",
                expiration
        );
    }
}
