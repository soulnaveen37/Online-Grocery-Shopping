package com.freshcart.catalog;

import com.freshcart.common.ApiException;
import com.freshcart.common.FieldValidationException;
import com.freshcart.common.PageResponse;
import com.freshcart.common.Slugs;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
public class CatalogService {

    public static final int DEFAULT_PAGE_SIZE = 12;
    public static final int MAX_PAGE_SIZE = 48;

    private final CategoryRepository categories;
    private final ProductRepository products;

    public CatalogService(CategoryRepository categories, ProductRepository products) {
        this.categories = categories;
        this.products = products;
    }

    @Transactional(readOnly = true)
    public List<CategoryDto> categories() {
        Map<Long, Long> counts = new HashMap<>();
        for (Object[] row : categories.countActiveByCategory()) {
            counts.put((Long) row[0], ((Number) row[1]).longValue());
        }
        return categories.findAllByOrderBySortOrderAscNameAsc().stream()
                .map(c -> new CategoryDto(c.getId(), c.getName(), c.getSlug(), c.getIcon(), counts.getOrDefault(c.getId(), 0L)))
                .toList();
    }

    @Transactional(readOnly = true)
    public PageResponse<ProductDto> search(String q, String category, String sort, Integer page, Integer size,
                                           Boolean featured, boolean includeInactive) {
        Specification<Product> spec = (root, query, cb) -> {
            List<Predicate> ps = new ArrayList<>();
            if (!includeInactive) ps.add(cb.isTrue(root.get("active")));
            if (q != null && !q.isBlank()) {
                String like = "%" + q.trim().toLowerCase(Locale.ROOT).replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%";
                ps.add(cb.or(cb.like(cb.lower(root.get("name")), like, '\\'),
                        cb.like(cb.lower(root.get("description")), like, '\\')));
            }
            if (category != null && !category.isBlank()) {
                Long categoryId = category.length() <= 18 && category.chars().allMatch(Character::isDigit)
                        ? Long.valueOf(category) : null;
                if (categoryId != null) {
                    ps.add(cb.equal(root.get("category").get("id"), categoryId));
                } else {
                    ps.add(cb.equal(root.get("category").get("slug"), category));
                }
            }
            if (Boolean.TRUE.equals(featured)) ps.add(cb.isTrue(root.get("featured")));
            return cb.and(ps.toArray(Predicate[]::new));
        };
        PageRequest pr = PageRequest.of(PageResponse.clampPage(page),
                PageResponse.clampSize(size, DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE), sortOf(sort));
        return PageResponse.of(products.findAll(spec, pr), ProductDto::of);
    }

    private static Sort sortOf(String sort) {
        if (sort == null) sort = "relevance";
        return switch (sort) {
            case "price_asc" -> Sort.by(Sort.Order.asc("price"), Sort.Order.asc("id"));
            case "price_desc" -> Sort.by(Sort.Order.desc("price"), Sort.Order.asc("id"));
            case "newest" -> Sort.by(Sort.Order.desc("createdAt"), Sort.Order.desc("id"));
            default -> Sort.by(Sort.Order.desc("featured"), Sort.Order.asc("category.sortOrder"), Sort.Order.asc("id"));
        };
    }

    @Transactional(readOnly = true)
    public ProductDetailDto bySlug(String slug) {
        Product p = products.findBySlugAndActiveTrue(slug)
                .orElseThrow(() -> ApiException.notFound("Product not found."));
        List<Product> related = new ArrayList<>(products.findByCategoryIdAndActiveTrueAndIdNot(
                p.getCategory().getId(), p.getId(), PageRequest.of(0, 4, Sort.by("featured").descending().and(Sort.by("id")))));
        if (related.size() < 4) {
            List<Long> exclude = new ArrayList<>(related.stream().map(Product::getId).toList());
            exclude.add(p.getId());
            related.addAll(products.findByActiveTrueAndIdNotIn(exclude,
                    PageRequest.of(0, 4 - related.size(), Sort.by("featured").descending().and(Sort.by("id")))));
        }
        return ProductDetailDto.of(ProductDto.of(p), related.stream().map(ProductDto::of).toList());
    }

    // ---- admin ----

    @Transactional
    public ProductDto create(ProductRequest req) {
        Product p = new Product();
        apply(p, req);
        p.setSlug(uniqueSlug(req.name()));
        return ProductDto.of(products.save(p));
    }

    @Transactional
    public ProductDto update(Long id, ProductRequest req) {
        Product p = products.findById(id).orElseThrow(() -> ApiException.notFound("Product not found."));
        if (req.version() != null && req.version() != p.getVersion()) {
            throw ApiException.conflict("This product was changed (for example, stock sold) since you opened it. Reload and try again.");
        }
        boolean renamed = !p.getName().equals(req.name().trim());
        apply(p, req);
        if (renamed) p.setSlug(uniqueSlug(req.name()));
        return ProductDto.of(products.saveAndFlush(p));
    }

    @Transactional
    public void deactivate(Long id) {
        Product p = products.findById(id).orElseThrow(() -> ApiException.notFound("Product not found."));
        p.setActive(false);
    }

    private void apply(Product p, ProductRequest req) {
        if (req.mrp().compareTo(req.price()) < 0) {
            throw new FieldValidationException(Map.of("mrp", "MRP must be greater than or equal to the price"));
        }
        Category c = categories.findById(req.categoryId())
                .orElseThrow(() -> new FieldValidationException(Map.of("categoryId", "Category does not exist")));
        p.setCategory(c);
        p.setName(req.name().trim());
        p.setDescription(req.description().trim());
        p.setPrice(req.price());
        p.setMrp(req.mrp());
        p.setUnit(req.unit().trim());
        p.setStock(req.stock());
        p.setImageUrl(req.imageUrl().trim());
        p.setActive(req.active() == null || req.active());
        p.setFeatured(Boolean.TRUE.equals(req.featured()));
    }

    private String uniqueSlug(String name) {
        String base = Slugs.slugify(name);
        String slug = base;
        for (int i = 2; products.existsBySlug(slug); i++) {
            slug = base + "-" + i;
        }
        return slug;
    }
}
