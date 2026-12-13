package com.freshcart.user;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCase(String email);

    long countByRole(Role role);

    /** Row lock used to serialize a user's checkouts (prevents double-submitted orders). */
    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @Query("select u from User u where u.id = :id")
    Optional<User> findByIdForUpdate(@Param("id") Long id);

    /** Admin user list: optional role filter and case-insensitive name/email search (q is a lower-cased LIKE pattern). */
    @Query("select u from User u where (:role is null or u.role = :role) "
            + "and (:q is null or lower(u.name) like :q or lower(u.email) like :q) order by u.createdAt desc, u.id desc")
    Page<User> search(@Param("role") Role role, @Param("q") String q, Pageable pageable);
}
