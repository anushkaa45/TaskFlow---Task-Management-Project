package com.taskflow.controller;

import com.taskflow.dto.request.*;

import com.taskflow.dto.response.UserResponseDTO;
import com.taskflow.dto.response.ErrorResponseDTO;

import com.taskflow.service.UserService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.media.ExampleObject;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirements;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;

import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;

    // Reusable error examples
    private static final String EXAMPLE_400 = """
            {
              "timestamp": "2026-11-12T10:30:00",
              "status": 400,
              "error": "Validation Failed",
              "fieldErrors": {
                "name": "Name is required",
                "email": "Enter a valid email"
              }
            }
            """;

    private static final String EXAMPLE_401 = """
            {
              "timestamp": "2026-11-12T10:30:00",
              "status": 401,
              "error": "Unauthorized",
              "message": "Authentication is required. Please provide a valid JWT token."
            }
            """;

    private static final String EXAMPLE_403 = """
            {
              "timestamp": "2026-11-12T10:30:00",
              "status": 403,
              "error": "Forbidden",
              "message": "You do not have permission to access this resource."
            }
            """;

    private static final String EXAMPLE_404 = """
            {
              "timestamp": "2026-11-12T10:30:00",
              "status": 404,
              "error": "Not Found",
              "message": "User not found with id: 10"
            }
            """;

    private static final String EXAMPLE_409 = """
            {
              "timestamp": "2026-11-12T10:30:00",
              "status": 409,
              "error": "Conflict",
              "message": "Email already exists"
            }
            """;

    private static final String EXAMPLE_500 = """
            {
              "timestamp": "2026-11-12T10:30:00",
              "status": 500,
              "error": "Internal Server Error",
              "message": "Something went wrong. Please try again later."
            }
            """;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    // =========================================================
    // PUBLIC REGISTRATION
    // =========================================================

    @Operation(
            summary = "Register a new user",
            description = "Creates a new user account. Registration is public and does not require JWT authentication."
    )
    @ApiResponses(value = {
            @ApiResponse(
                    responseCode = "201",
                    description = "User registered successfully"
            ),

            @ApiResponse(
                    responseCode = "400",
                    description = "Invalid registration data",
                    content = @Content(
                            schema = @Schema(
                                    implementation = ErrorResponseDTO.class
                            ),
                            examples = {
                                    @ExampleObject(
                                            name = "Validation Error",
                                            value = EXAMPLE_400
                                    ),
                                    @ExampleObject(
                                            name = "Invalid Request Body",
                                            value = """
                                                    {
                                                      "timestamp": "2026-11-12T10:30:00",
                                                      "status": 400,
                                                      "error": "Bad Request",
                                                      "message": "Invalid request body. Check your JSON values, dates, and enum fields."
                                                    }
                                                    """
                                    )
                            }
                    )
            ),

            @ApiResponse(
                    responseCode = "409",
                    description = "Email already exists",
                    content = @Content(
                            schema = @Schema(
                                    implementation = ErrorResponseDTO.class
                            ),
                            examples = @ExampleObject(
                                    name = "Duplicate Email",
                                    value = EXAMPLE_409
                            )
                    )
            ),

            @ApiResponse(
                    responseCode = "500",
                    description = "Internal server error",
                    content = @Content(
                            schema = @Schema(
                                    implementation = ErrorResponseDTO.class
                            ),
                            examples = @ExampleObject(
                                    name = "Internal Server Error",
                                    value = EXAMPLE_500
                            )
                    )
            )
    })
    @SecurityRequirements
    @PostMapping("/register")
    public ResponseEntity<UserResponseDTO> registerUser(
            @Valid @RequestBody UserRequestDTO requestDTO) {

        UserResponseDTO response =
                userService.registerUser(requestDTO);

        return new ResponseEntity<>(response, HttpStatus.CREATED);
    }


    // =========================================================
    // ADMIN: GET ALL USERS
    // =========================================================

    @Operation(
            summary = "Get all users",
            description = "Retrieves all registered users. Only administrators can access this endpoint."
    )
    @ApiResponses(value = {
            @ApiResponse(
                    responseCode = "200",
                    description = "Users retrieved successfully"
            ),

            @ApiResponse(
                    responseCode = "401",
                    description = "Authentication required",
                    content = @Content(
                            schema = @Schema(
                                    implementation = ErrorResponseDTO.class
                            ),
                            examples = @ExampleObject(value = EXAMPLE_401)
                    )
            ),

            @ApiResponse(
                    responseCode = "403",
                    description = "Admin access required",
                    content = @Content(
                            schema = @Schema(
                                    implementation = ErrorResponseDTO.class
                            ),
                            examples = @ExampleObject(value = EXAMPLE_403)
                    )
            ),

            @ApiResponse(
                    responseCode = "500",
                    description = "Internal server error",
                    content = @Content(
                            schema = @Schema(
                                    implementation = ErrorResponseDTO.class
                            ),
                            examples = @ExampleObject(value = EXAMPLE_500)
                    )
            )
    })
    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping
    public ResponseEntity<List<UserResponseDTO>> getAllUsers() {

        List<UserResponseDTO> users =
                userService.getAllUsers();

        return ResponseEntity.ok(users);
    }


    // =========================================================
    // ADMIN: GET USER BY ID
    // =========================================================

    @Operation(
            summary = "Get user by ID",
            description = "Retrieves details of a specific user using their ID. Admin access required."
    )
    @ApiResponses(value = {
            @ApiResponse(
                    responseCode = "200",
                    description = "User retrieved successfully"
            ),

            @ApiResponse(
                    responseCode = "401",
                    description = "Authentication required",
                    content = @Content(
                            schema = @Schema(
                                    implementation = ErrorResponseDTO.class
                            ),
                            examples = @ExampleObject(value = EXAMPLE_401)
                    )
            ),

            @ApiResponse(
                    responseCode = "403",
                    description = "Admin access required",
                    content = @Content(
                            schema = @Schema(
                                    implementation = ErrorResponseDTO.class
                            ),
                            examples = @ExampleObject(value = EXAMPLE_403)
                    )
            ),

            @ApiResponse(
                    responseCode = "404",
                    description = "User not found",
                    content = @Content(
                            schema = @Schema(
                                    implementation = ErrorResponseDTO.class
                            ),
                            examples = @ExampleObject(value = EXAMPLE_404)
                    )
            ),

            @ApiResponse(
                    responseCode = "500",
                    description = "Internal server error",
                    content = @Content(
                            schema = @Schema(
                                    implementation = ErrorResponseDTO.class
                            ),
                            examples = @ExampleObject(value = EXAMPLE_500)
                    )
            )
    })
    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/{id}")
    public ResponseEntity<UserResponseDTO> getUserById(
            @PathVariable Long id) {

        UserResponseDTO user =
                userService.getUserById(id);

        return ResponseEntity.ok(user);
    }


    // =========================================================
    // ADMIN: UPDATE USER
    // =========================================================

    @Operation(
            summary = "Update user",
            description = "Updates an existing user's details. Only administrators can perform this operation."
    )
    @ApiResponses(value = {
            @ApiResponse(
                    responseCode = "200",
                    description = "User updated successfully"
            ),

            @ApiResponse(
                    responseCode = "400",
                    description = "Invalid user data",
                    content = @Content(
                            schema = @Schema(
                                    implementation = ErrorResponseDTO.class
                            ),
                            examples = {
                                    @ExampleObject(
                                            name = "Validation Error",
                                            value = EXAMPLE_400
                                    ),
                                    @ExampleObject(
                                            name = "Invalid Request Body",
                                            value = """
                                                    {
                                                      "timestamp": "2026-11-12T10:30:00",
                                                      "status": 400,
                                                      "error": "Bad Request",
                                                      "message": "Invalid request body. Check your JSON values, dates, and enum fields."
                                                    }
                                                    """
                                    )
                            }
                    )
            ),

            @ApiResponse(
                    responseCode = "401",
                    description = "Authentication required",
                    content = @Content(
                            schema = @Schema(
                                    implementation = ErrorResponseDTO.class
                            ),
                            examples = @ExampleObject(value = EXAMPLE_401)
                    )
            ),

            @ApiResponse(
                    responseCode = "403",
                    description = "Admin access required",
                    content = @Content(
                            schema = @Schema(
                                    implementation = ErrorResponseDTO.class
                            ),
                            examples = @ExampleObject(value = EXAMPLE_403)
                    )
            ),

            @ApiResponse(
                    responseCode = "404",
                    description = "User not found",
                    content = @Content(
                            schema = @Schema(
                                    implementation = ErrorResponseDTO.class
                            ),
                            examples = @ExampleObject(value = EXAMPLE_404)
                    )
            ),

            @ApiResponse(
                    responseCode = "500",
                    description = "Internal server error",
                    content = @Content(
                            schema = @Schema(
                                    implementation = ErrorResponseDTO.class
                            ),
                            examples = @ExampleObject(value = EXAMPLE_500)
                    )
            )
    })
    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/{id}")
    public ResponseEntity<UserResponseDTO> updateUser(
            @PathVariable Long id,
            @Valid @RequestBody UserUpdateRequestDTO requestDTO) {

        UserResponseDTO updatedUser =
                userService.updateUser(id, requestDTO);

        return ResponseEntity.ok(updatedUser);
    }


    // =========================================================
    // ADMIN: DELETE USER
    // =========================================================

    @Operation(
            summary = "Delete user",
            description = "Deletes an existing user account. Only administrators can perform this operation."
    )
    @ApiResponses(value = {
            @ApiResponse(
                    responseCode = "204",
                    description = "User deleted successfully"
            ),

            @ApiResponse(
                    responseCode = "401",
                    description = "Authentication required",
                    content = @Content(
                            schema = @Schema(
                                    implementation = ErrorResponseDTO.class
                            ),
                            examples = @ExampleObject(value = EXAMPLE_401)
                    )
            ),

            @ApiResponse(
                    responseCode = "403",
                    description = "Admin access required",
                    content = @Content(
                            schema = @Schema(
                                    implementation = ErrorResponseDTO.class
                            ),
                            examples = @ExampleObject(value = EXAMPLE_403)
                    )
            ),

            @ApiResponse(
                    responseCode = "404",
                    description = "User not found",
                    content = @Content(
                            schema = @Schema(
                                    implementation = ErrorResponseDTO.class
                            ),
                            examples = @ExampleObject(value = EXAMPLE_404)
                    )
            ),

            @ApiResponse(
                    responseCode = "500",
                    description = "Internal server error",
                    content = @Content(
                            schema = @Schema(
                                    implementation = ErrorResponseDTO.class
                            ),
                            examples = @ExampleObject(value = EXAMPLE_500)
                    )
            )
    })
    @PreAuthorize("hasRole('ADMIN')")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteUser(
            @PathVariable Long id) {

        userService.deleteUser(id);

        return ResponseEntity.noContent().build();
    }


    // =========================================================
    // ADMIN: GET USER BY EMAIL
    // =========================================================

    @Operation(
            summary = "Get user by email",
            description = "Searches for a registered user using their email address. Admin access required."
    )
    @ApiResponses(value = {
            @ApiResponse(
                    responseCode = "200",
                    description = "User retrieved successfully"
            ),

            @ApiResponse(
                    responseCode = "401",
                    description = "Authentication required",
                    content = @Content(
                            schema = @Schema(
                                    implementation = ErrorResponseDTO.class
                            ),
                            examples = @ExampleObject(value = EXAMPLE_401)
                    )
            ),

            @ApiResponse(
                    responseCode = "403",
                    description = "Admin access required",
                    content = @Content(
                            schema = @Schema(
                                    implementation = ErrorResponseDTO.class
                            ),
                            examples = @ExampleObject(value = EXAMPLE_403)
                    )
            ),

            @ApiResponse(
                    responseCode = "404",
                    description = "User not found",
                    content = @Content(
                            schema = @Schema(
                                    implementation = ErrorResponseDTO.class
                            ),
                            examples = @ExampleObject(
                                    value = """
                                            {
                                              "timestamp": "2026-11-12T10:30:00",
                                              "status": 404,
                                              "error": "Not Found",
                                              "message": "User not found with email: user@example.com"
                                            }
                                            """
                            )
                    )
            ),

            @ApiResponse(
                    responseCode = "500",
                    description = "Internal server error",
                    content = @Content(
                            schema = @Schema(
                                    implementation = ErrorResponseDTO.class
                            ),
                            examples = @ExampleObject(value = EXAMPLE_500)
                    )
            )
    })
    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/email/{email}")
    public ResponseEntity<UserResponseDTO> getUserByEmail(
            @PathVariable String email) {

        UserResponseDTO user =
                userService.getUserByEmail(email);

        return ResponseEntity.ok(user);
    }


    // =========================================================
    // CURRENT USER: GET OWN PROFILE
    // =========================================================

    @Operation(
            summary = "Get current user",
            description = "Returns the profile of the currently authenticated user."
    )
    @GetMapping("/me")
    @PreAuthorize("hasAnyRole('ADMIN', 'PROJECT_MANAGER', 'MEMBER')")
    public ResponseEntity<UserResponseDTO> getCurrentUser(
            Authentication authentication) {

        UserResponseDTO user =
                userService.getCurrentUserProfile(
                        authentication.getName()
                );

        return ResponseEntity.ok(user);
    }


    // =========================================================
    // CURRENT USER: UPDATE OWN PROFILE
    // =========================================================

    @Operation(
            summary = "Update current user profile",
            description = "Allows an authenticated user to update their own profile name."
    )
    @PutMapping("/me/profile")
    @PreAuthorize("hasAnyRole('ADMIN', 'PROJECT_MANAGER', 'MEMBER')")
    public ResponseEntity<UserResponseDTO> updateCurrentUserProfile(
            @Valid @RequestBody UserProfileUpdateRequestDTO requestDTO,
            Authentication authentication) {

        UserResponseDTO updatedUser =
                userService.updateCurrentUserProfile(
                        authentication.getName(),
                        requestDTO
                );

        return ResponseEntity.ok(updatedUser);
    }


    // =========================================================
    // CURRENT USER: UPLOAD OR CHANGE PROFILE PHOTO
    // =========================================================

    @Operation(
            summary = "Upload profile photo",
            description = "Uploads or replaces the authenticated user's profile photo. JPEG, PNG, and WEBP images are supported."
    )
    @PutMapping(
            value = "/me/photo",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    @PreAuthorize("hasAnyRole('ADMIN', 'PROJECT_MANAGER', 'MEMBER')")
    public ResponseEntity<UserResponseDTO> uploadProfilePhoto(
            @RequestParam("file") MultipartFile file,
            Authentication authentication) {

        UserResponseDTO updatedUser =
                userService.uploadProfilePhoto(
                        authentication.getName(),
                        file
                );

        return ResponseEntity.ok(updatedUser);
    }


    // =========================================================
    // CURRENT USER: REMOVE PROFILE PHOTO
    // =========================================================

    @Operation(
            summary = "Remove profile photo",
            description = "Removes the authenticated user's existing profile photo."
    )
    @DeleteMapping("/me/photo")
    @PreAuthorize("hasAnyRole('ADMIN', 'PROJECT_MANAGER', 'MEMBER')")
    public ResponseEntity<UserResponseDTO> removeProfilePhoto(
            Authentication authentication) {

        UserResponseDTO updatedUser =
                userService.removeProfilePhoto(
                        authentication.getName()
                );

        return ResponseEntity.ok(updatedUser);
    }


    // =========================================================
    // GET PROFILE PHOTO BY USER ID
    // =========================================================

    @Operation(
            summary = "Get user profile photo",
            description = "Retrieves a user's profile photo."
    )
    @GetMapping("/{id}/photo")
    @PreAuthorize("hasAnyRole('ADMIN', 'PROJECT_MANAGER', 'MEMBER')")
    public ResponseEntity<byte[]> getProfilePhoto(
            @PathVariable Long id) {

        UserService.ProfilePhotoData photo =
                userService.getProfilePhoto(id);

        MediaType contentType =
                photo.contentType() != null
                        ? MediaType.parseMediaType(photo.contentType())
                        : MediaType.APPLICATION_OCTET_STREAM;

        return ResponseEntity.ok()
                .contentType(contentType)
                .body(photo.data());
    }


    // =========================================================
    // GOOGLE USER: SET PASSWORD
    // =========================================================

    @PutMapping("/me/password")
    @PreAuthorize("hasAnyRole('ADMIN', 'PROJECT_MANAGER', 'MEMBER')")
    public ResponseEntity<Void> setPassword(
            @Valid @RequestBody SetPasswordRequestDTO requestDTO,
            Authentication authentication) {

        String email = authentication.getName();

        userService.setPasswordForCurrentUser(
                email,
                requestDTO.getPassword()
        );

        return ResponseEntity.noContent().build();
    }


    // =========================================================
    // ADMIN: UPDATE USER ROLE
    // =========================================================

    @Operation(
            summary = "Update user role",
            description = "Changes the role of an existing user. Only administrators can perform this operation."
    )
    @PutMapping("/{id}/role")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<UserResponseDTO> updateUserRole(
            @PathVariable Long id,
            @Valid @RequestBody UserRoleUpdateRequestDTO requestDTO) {

        UserResponseDTO updatedUser =
                userService.updateUserRole(
                        id,
                        requestDTO.getRole()
                );

        return ResponseEntity.ok(updatedUser);
    }

    @Operation(
            summary = "Reset user password",
            description = "Allows an administrator to reset an existing user's password."
    )
    @PutMapping("/admin/{id}/password")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> resetUserPassword(
            @PathVariable Long id,
            @Valid @RequestBody SetPasswordRequestDTO requestDTO) {

        userService.resetUserPassword(
                id,
                requestDTO.getPassword()
        );

        return ResponseEntity.noContent().build();
    }

}