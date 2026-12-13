package com.freshcart.message;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/messages")
public class MessageController {

    private final MessageService messages;
    /** Public form: 5 messages per minute per client, 100 per minute overall. */
    private final com.freshcart.auth.SlidingWindowRateLimiter perClient =
            new com.freshcart.auth.SlidingWindowRateLimiter(5, 60_000, java.time.Clock.systemUTC());
    private final com.freshcart.auth.SlidingWindowRateLimiter overall =
            new com.freshcart.auth.SlidingWindowRateLimiter(100, 60_000, java.time.Clock.systemUTC());

    public MessageController(MessageService messages) {
        this.messages = messages;
    }

    public record MessageRequest(
            @NotBlank(message = "Name is required") @Size(max = 100) String name,
            @NotBlank(message = "Email is required") @Email(message = "Enter a valid email") @Size(max = 255) String email,
            @NotBlank(message = "Subject is required") @Size(max = 200) String subject,
            @NotBlank(message = "Message is required") @Size(max = 5000) String body) {
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public MessageDto create(@Valid @RequestBody MessageRequest req, jakarta.servlet.http.HttpServletRequest request) {
        if (!perClient.tryAcquire(request.getRemoteAddr()) || !overall.tryAcquire("all")) {
            throw com.freshcart.common.ApiException.tooManyRequests("Too many messages. Please wait a minute and try again.");
        }
        return messages.create(req.name(), req.email(), req.subject(), req.body());
    }
}
