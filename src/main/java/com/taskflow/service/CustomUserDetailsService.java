
package com.taskflow.service;

import com.taskflow.entity.User;
import com.taskflow.repository.UserRepository;

import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class CustomUserDetailsService implements UserDetailsService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    private final String GOOGLE_ONLY_PLACEHOLDER =
            "GOOGLE_OAUTH_ACCOUNT_NO_PASSWORD";

    public CustomUserDetailsService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder) {

        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public UserDetails loadUserByUsername(String email)
            throws UsernameNotFoundException {

        User user = userRepository.findByEmail(email.trim().toLowerCase())
                .orElseThrow(() ->
                        new UsernameNotFoundException(
                                "Invalid email or password"
                        )
                );

        String storedPassword = user.getPassword();

        if (storedPassword == null || storedPassword.isBlank()) {
            storedPassword = passwordEncoder.encode(
                    GOOGLE_ONLY_PLACEHOLDER
            );
        }

        return org.springframework.security.core.userdetails.User
                .withUsername(user.getEmail())
                .password(storedPassword)
                .authorities("ROLE_" + user.getRole().name())
                .build();
    }
}
