
package com.taskflow.dto.request;

import com.taskflow.entity.UserRole;
import jakarta.validation.constraints.NotNull;

public class UserRoleUpdateRequestDTO {

    @NotNull(message = "Role is required")
    private UserRole role;

    public UserRoleUpdateRequestDTO() {
    }

    public UserRole getRole() {
        return role;
}

    public void setRole(UserRole role) {
        this.role = role;
    }
}
