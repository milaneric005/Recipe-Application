package com.team10.recipes.repository;

import com.team10.recipes.model.CategorySuggestion;
import com.team10.recipes.model.CategorySuggestionStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;

public interface CategorySuggestionRepository extends JpaRepository<CategorySuggestion, Long> {

    List<CategorySuggestion> findByUser_IdOrderByCreatedAtDesc(Long userId);

    List<CategorySuggestion> findByStatusOrderByCreatedAtAsc(CategorySuggestionStatus status);

    List<CategorySuggestion> findByStatusInOrderByHandledAtDesc(Collection<CategorySuggestionStatus> statuses);

    boolean existsByUser_IdAndSuggestedNameIgnoreCaseAndStatus(Long userId, String suggestedName,
                                                               CategorySuggestionStatus status);
}
