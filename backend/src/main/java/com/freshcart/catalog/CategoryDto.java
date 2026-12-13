package com.freshcart.catalog;

public record CategoryDto(Long id, String name, String slug, String icon, long productCount) {
}
