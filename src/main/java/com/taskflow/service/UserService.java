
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

    // ADMIN ONLY ACCESS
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

    // ADMIN OR PROJECT MANAGER ACCESS
    private void checkAdminOrManagerAccess() {

        Authentication authentication =
                SecurityContextHolder.getContext().getAuthentication();

        if (authentication == null ||
                !authentication.isAuthenticated() ||
                !authentication.getAuthorities().stream()
                        .anyMatch(authority ->
                                authority.getAuthority().equals("ROLE_ADMIN") ||
                                        authority.getAuthority().equals("ROLE_PROJECT_MANAGER"))) {

            throw new AccessDeniedException(
                    "Only ADMIN or PROJECT_MANAGER can perform this operation"
            );
        }
    }

    // Convert User entity to response DTO
    private UserResponseDTO mapToResponse(User user) {

        UserResponseDTO response = new UserResponseDTO(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getRole().name(),
                user.getCreatedAt()
        );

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
        user.setAuthProvider(AuthProvider.LOCAL);

        User savedUser = userRepository.save(user);

        return mapToResponse(savedUser);
    }

    // ADMIN AND PROJECT MANAGER: GET ALL USERS
    public List<UserResponseDTO> getAllUsers() {

        checkAdminOrManagerAccess();

        return userRepository.findAll()
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    // ADMIN ONLY: GET USER BY ID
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

    // ADMIN ONLY: UPDATE USER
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

    // ADMIN ONLY: DELETE USER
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

    // ADMIN ONLY: GET USER BY EMAIL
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

    // GET CURRENT USER PROFILE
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

    // UPDATE CURRENT USER PROFILE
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

    // UPLOAD OR REPLACE PROFILE PHOTO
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

    // REMOVE CURRENT USER PROFILE PHOTO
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

    // GET USER PROFILE PHOTO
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

    // Profile photo response data
    public record ProfilePhotoData(
            byte[] data,
            String contentType
    ) {
    }

    // SET PASSWORD FOR CURRENT GOOGLE USER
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

    // ADMIN ONLY: UPDATE USER ROLE
    @Transactional
    public UserResponseDTO updateUserRole(
            Long id,
            UserRole newRole) {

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

    // ADMIN ONLY: RESET USER PASSWORD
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
