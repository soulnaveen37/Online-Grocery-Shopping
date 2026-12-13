package com.freshcart.catalog;

import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface ProductRepository extends JpaRepository<Product, Long>, JpaSpecificationExecutor<Product> {

    Optional<Product> findBySlugAndActiveTrue(String slug);

    boolean existsBySlug(String slug);

    long countByActiveTrue();

    long countByActiveTrueAndStockLessThanEqual(int threshold);

    List<Product> findByCategoryIdAndActiveTrueAndIdNot(Long categoryId, Long id, Pageable pageable);

    List<Product> findByActiveTrueAndIdNotIn(Collection<Long> ids, Pageable pageable);

    /** SELECT ... FOR UPDATE, ordered by id so concurrent checkouts lock rows in the same order. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Product p where p.id in :ids order by p.id")
    List<Product> findAllByIdForUpdate(@Param("ids") Collection<Long> ids);
}
