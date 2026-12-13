
package com.taskflow.service;

import com.taskflow.dto.request.UserRequestDTO;
import com.taskflow.dto.request.UserUpdateRequestDTO;
import com.taskflow.dto.request.UserProfileUpdateRequestDTO;
import com.taskflow.dto.response.UserResponseDTO;

import com.taskflow.entity.AuthProvider;
import com.taskflow.entity.User;
import com.taskflow.entity.UserRole;

import com.taskflow.exception.ResourceAlreadyExistsException;
import com.taskflow.exception.ResourceNotFoundException;

import com.taskflow.repository.UserRepository;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    private static final long MAX_PROFILE_PHOTO_SIZE =
            5 * 1024 * 1024;

    private static final Set<String> ALLOWED_PHOTO_TYPES =
            Set.of(
                    "image/jpeg",
                    "image/png",
                    "image/webp"
            );

    public UserService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder) {

        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    private void checkAdminAccess() {

        Authentication authentication =
                SecurityContextHolder.getContext().getAuthentication();

        if (authentication == null ||
                !authentication.isAuthenticated() ||
                !authentication.getAuthorities().stream()
                        .anyMatch(authority ->
                                authority.getAuthority().equals("ROLE_ADMIN"))) {

            throw new AccessDeniedException(
                    "Only ADMIN can perform this operation"
            );
        }
    }

    private UserResponseDTO mapToResponse(User user) {

        UserResponseDTO response = new UserResponseDTO(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getRole().name(),
                user.getCreatedAt()
        );

        // Add profile photo URL only when a photo exists
        if (user.getProfilePhoto() != null &&
                user.getProfilePhoto().length > 0) {

            response.setProfilePhotoUrl(
                    "/api/users/" + user.getId() + "/photo"
            );
        } else {
            response.setProfilePhotoUrl(null);
        }

        return response;
    }

    // Local user registration
    public UserResponseDTO registerUser(UserRequestDTO requestDTO) {

        if (userRepository.existsByEmail(requestDTO.getEmail())) {
            throw new ResourceAlreadyExistsException(
                    "Email is already registered"
            );
        }

        User user = new User();

        user.setName(requestDTO.getName());
        user.setEmail(requestDTO.getEmail());
        user.setPassword(passwordEncoder.encode(requestDTO.getPassword()));
        user.setRole(UserRole.MEMBER);

        // Explicitly mark this account as a local account
        user.setAuthProvider(AuthProvider.LOCAL);

        User savedUser = userRepository.save(user);

        return mapToResponse(savedUser);
    }

    // Only ADMIN can view all users
    public List<UserResponseDTO> getAllUsers() {

        checkAdminAccess();

        return userRepository.findAll()
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    // Only ADMIN can view a user by ID
    public UserResponseDTO getUserById(Long id) {

        checkAdminAccess();

        User user = userRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "User not found with ID: " + id
                        )
                );

        return mapToResponse(user);
    }

    // Existing ADMIN user update
    public UserResponseDTO updateUser(
            Long id,
            UserUpdateRequestDTO requestDTO) {

        checkAdminAccess();

        User user = userRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "User not found with ID: " + id
                        )
                );

        userRepository.findByEmail(requestDTO.getEmail())
                .ifPresent(existingUser -> {
                    if (!existingUser.getId().equals(id)) {
                        throw new ResourceAlreadyExistsException(
                                "Email is already registered"
                        );
                    }
                });

        user.setName(requestDTO.getName());
        user.setEmail(requestDTO.getEmail());

        User updatedUser = userRepository.save(user);

        return mapToResponse(updatedUser);
    }

    // Only ADMIN can delete a user
    public void deleteUser(Long id) {

        checkAdminAccess();

        User user = userRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "User not found with ID: " + id
                        )
                );

        userRepository.delete(user);
    }

    // Only ADMIN can search users by email
    public UserResponseDTO getUserByEmail(String email) {

        checkAdminAccess();

        User user = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "User not found with email: " + email
                        )
                );

        return mapToResponse(user);
    }

    // Get the currently authenticated user's profile
    @Transactional(readOnly = true)
    public UserResponseDTO getCurrentUserProfile(String email) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "User not found with email: " + email
                        )
                );

        return mapToResponse(user);
    }

    // Update the currently authenticated user's own profile
    @Transactional
    public UserResponseDTO updateCurrentUserProfile(
            String email,
            UserProfileUpdateRequestDTO requestDTO) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "User not found with email: " + email
                        )
                );

        user.setName(requestDTO.getName().trim());

        User updatedUser = userRepository.save(user);

        return mapToResponse(updatedUser);
    }

    // Upload or replace the current user's profile photo
    @Transactional
    public UserResponseDTO uploadProfilePhoto(
            String email,
            MultipartFile file) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "User not found with email: " + email
                        )
                );

        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException(
                    "Please select a profile photo"
            );
        }

        if (file.getSize() > MAX_PROFILE_PHOTO_SIZE) {
            throw new IllegalArgumentException(
                    "Profile photo must not exceed 2 MB"
            );
        }

        String contentType = file.getContentType();

        if (contentType == null ||
                !ALLOWED_PHOTO_TYPES.contains(contentType.toLowerCase())) {

            throw new IllegalArgumentException(
                    "Only JPG, PNG and WEBP images are allowed"
            );
        }

        try {
            user.setProfilePhoto(file.getBytes());
            user.setProfilePhotoContentType(contentType.toLowerCase());

            User updatedUser = userRepository.save(user);

            return mapToResponse(updatedUser);

        } catch (IOException exception) {

            throw new IllegalStateException(
                    "Unable to read the uploaded profile photo",
                    exception
            );
        }
    }

    // Remove the current user's profile photo
    @Transactional
    public UserResponseDTO removeProfilePhoto(String email) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "User not found with email: " + email
                        )
                );

        user.setProfilePhoto(null);
        user.setProfilePhotoContentType(null);

        User updatedUser = userRepository.save(user);

        return mapToResponse(updatedUser);
    }

    // Retrieve a user's profile photo
    @Transactional(readOnly = true)
    public ProfilePhotoData getProfilePhoto(Long userId) {

        User user = userRepository.findById(userId)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "User not found with ID: " + userId
                        )
                );

        if (user.getProfilePhoto() == null ||
                user.getProfilePhoto().length == 0) {

            throw new ResourceNotFoundException(
                    "Profile photo not found"
            );
        }

        return new ProfilePhotoData(
                user.getProfilePhoto(),
                user.getProfilePhotoContentType()
        );
    }

    // Response data for profile photo
    public record ProfilePhotoData(
            byte[] data,
            String contentType
    ) {
    }

    // Set password for the currently authenticated Google user
    public void setPasswordForCurrentUser(
            String email,
            String rawPassword) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new ResourceNotFoundException("User not found")
                );

        if (user.getPassword() != null) {
            throw new IllegalStateException(
                    "Password is already set for this account"
            );
        }

        user.setPassword(passwordEncoder.encode(rawPassword));

        userRepository.save(user);
    }

    @Transactional
    public UserResponseDTO updateUserRole(
            Long id,
            UserRole newRole) {

        // Only ADMIN can change user roles
        checkAdminAccess();

        User user = userRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "User not found with ID: " + id
                        )
                );

        user.setRole(newRole);

        User updatedUser = userRepository.save(user);

        return mapToResponse(updatedUser);
    }


    @Transactional
    public void resetUserPassword(Long id, String rawPassword) {

        checkAdminAccess();

        User user = userRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "User not found with ID: " + id
                        )
                );

        if (rawPassword == null || rawPassword.isBlank()) {
            throw new IllegalArgumentException(
                    "Password cannot be empty"
            );
        }

        user.setPassword(passwordEncoder.encode(rawPassword));

        userRepository.save(user);
    }

}
