package com.freshcart.message;

import com.freshcart.common.ApiException;
import com.freshcart.common.PageResponse;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class MessageService {

    private final MessageRepository messages;

    public MessageService(MessageRepository messages) {
        this.messages = messages;
    }

    @Transactional
    public MessageDto create(String name, String email, String subject, String body) {
        return MessageDto.of(messages.save(new Message(name.trim(), email.trim(), subject.trim(), body.trim())));
    }

    @Transactional(readOnly = true)
    public PageResponse<MessageDto> list(Integer page, Integer size) {
        var pr = PageRequest.of(PageResponse.clampPage(page), PageResponse.clampSize(size, 20, 100),
                Sort.by(Sort.Order.desc("createdAt"), Sort.Order.desc("id")));
        return PageResponse.of(messages.findAll(pr), MessageDto::of);
    }

    @Transactional
    public MessageDto markRead(Long id) {
        Message m = messages.findById(id).orElseThrow(() -> ApiException.notFound("Message not found."));
        m.markRead();
        return MessageDto.of(m);
    }
}
