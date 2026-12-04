
package com.taskflow.dto.request;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

@Schema(
        description = "Request DTO used to update an existing comment."
)
public class CommentUpdateRequestDTO {

    @Schema(
            description = "Updated comment content. Maximum 2000 characters.",
            example = "The authentication API implementation has been completed.",
            requiredMode = Schema.RequiredMode.REQUIRED
    )
    @NotBlank(message = "Comment content is required")
    @Size(
            max = 2000,
            message = "Comment cannot exceed 2000 characters"
    )
    private String content;

    public CommentUpdateRequestDTO() {
    }

    public String getContent() {
        return content;
    }

    public void setContent(String content) {
        this.content = content;
    }
}
