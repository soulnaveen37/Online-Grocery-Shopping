package com.freshcart.common;

import org.springframework.data.domain.Page;

import java.util.List;
import java.util.function.Function;

/** JSON shape of a page: { content, page, size, totalElements, totalPages }. */
public record PageResponse<T>(List<T> content, int page, int size, long totalElements, int totalPages) {

    public static <E, T> PageResponse<T> of(Page<E> page, Function<E, T> mapper) {
        return new PageResponse<>(page.getContent().stream().map(mapper).toList(),
                page.getNumber(), page.getSize(), page.getTotalElements(), page.getTotalPages());
    }

    public static int clampSize(Integer size, int def, int max) {
        if (size == null || size < 1) return def;
        return Math.min(size, max);
    }

    public static int clampPage(Integer page) {
        return page == null || page < 0 ? 0 : page;
    }
}
