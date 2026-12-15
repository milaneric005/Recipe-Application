package com.team10.recipes.service;

import com.team10.recipes.dto.CategorySuggestionDecisionRequest;
import com.team10.recipes.dto.CategorySuggestionResponse;
import com.team10.recipes.dto.CreateCategorySuggestionRequest;
import com.team10.recipes.dto.NameRequest;
import com.team10.recipes.model.CategorySuggestion;
import com.team10.recipes.model.CategorySuggestionStatus;
import com.team10.recipes.model.IngredientCategory;
import com.team10.recipes.model.NotificationTargetType;
import com.team10.recipes.model.NotificationType;
import com.team10.recipes.model.Role;
import com.team10.recipes.model.User;
import com.team10.recipes.repository.CategorySuggestionRepository;
import com.team10.recipes.repository.IngredientCategoryRepository;
import com.team10.recipes.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.OffsetDateTime;
import java.util.List;

@Service
public class CategorySuggestionService {

    private static final List<CategorySuggestionStatus> HANDLED = List.of(
            CategorySuggestionStatus.ACCEPTED,
            CategorySuggestionStatus.REJECTED,
            CategorySuggestionStatus.ALTERNATIVE);

    private final CategorySuggestionRepository suggestionRepository;
    private final IngredientCategoryRepository categoryRepository;
    private final IngredientCategoryService categoryService;
    private final UserRepository userRepository;
    private final NotificationService notificationService;

    public CategorySuggestionService(CategorySuggestionRepository suggestionRepository,
                                     IngredientCategoryRepository categoryRepository,
                                     IngredientCategoryService categoryService,
                                     UserRepository userRepository,
                                     NotificationService notificationService) {
        this.suggestionRepository = suggestionRepository;
        this.categoryRepository = categoryRepository;
        this.categoryService = categoryService;
        this.userRepository = userRepository;
        this.notificationService = notificationService;
    }

    @Transactional
    public CategorySuggestionResponse create(String username, CreateCategorySuggestionRequest request) {
        User author = findUser(username);
        String itemName = request.itemName().trim();
        String suggestedName = request.suggestedName().trim();

        if (categoryRepository.existsByNameIgnoreCase(suggestedName)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Ingredient category with this name already exists");
        }
        if (suggestionRepository.existsByUser_IdAndSuggestedNameIgnoreCaseAndStatus(
                author.getId(), suggestedName, CategorySuggestionStatus.PENDING)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "You already have a pending suggestion for this category");
        }

        CategorySuggestion suggestion = new CategorySuggestion();
        suggestion.setUser(author);
        suggestion.setItemName(itemName);
        suggestion.setSuggestedName(suggestedName);
        suggestion.setExplanation(blankToNull(request.explanation()));

        CategorySuggestion saved = suggestionRepository.saveAndFlush(suggestion);

        String message = "New category suggestion \"" + suggestedName + "\" for \"" + itemName
                + "\" from " + author.getUsername() + ".";
        for (User admin : userRepository.findByRole(Role.ADMIN)) {
            notificationService.notify(admin, NotificationType.CATEGORY_SUGGESTION_NEW, message,
                    NotificationTargetType.CATEGORY_SUGGESTION, saved.getId());
        }
        return CategorySuggestionResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public List<CategorySuggestionResponse> getMine(String username) {
        User author = findUser(username);
        return suggestionRepository.findByUser_IdOrderByCreatedAtDesc(author.getId())
                .stream()
                .map(CategorySuggestionResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<CategorySuggestionResponse> getAllForAdmin(String username, String status) {
        requireAdmin(username);
        List<CategorySuggestion> suggestions = "handled".equalsIgnoreCase(status)
                ? suggestionRepository.findByStatusInOrderByHandledAtDesc(HANDLED)
                : suggestionRepository.findByStatusOrderByCreatedAtAsc(CategorySuggestionStatus.PENDING);
        return suggestions.stream().map(CategorySuggestionResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public CategorySuggestionResponse getOneForAdmin(String username, Long suggestionId) {
        requireAdmin(username);
        return CategorySuggestionResponse.from(findSuggestion(suggestionId));
    }

    @Transactional
    public CategorySuggestionResponse accept(String username, Long suggestionId,
                                             CategorySuggestionDecisionRequest request) {
        User admin = requireAdmin(username);
        CategorySuggestion suggestion = findPendingSuggestion(suggestionId);

        IngredientCategory category = categoryService.create(new NameRequest(suggestion.getSuggestedName()));

        suggestion.setAssignedCategory(category);
        handle(suggestion, admin, CategorySuggestionStatus.ACCEPTED, noteOf(request));
        notifyAuthor(suggestion, "Your category suggestion \"" + suggestion.getSuggestedName() + "\" was accepted.");
        return CategorySuggestionResponse.from(suggestion);
    }

    @Transactional
    public CategorySuggestionResponse reject(String username, Long suggestionId,
                                             CategorySuggestionDecisionRequest request) {
        User admin = requireAdmin(username);
        CategorySuggestion suggestion = findPendingSuggestion(suggestionId);

        String note = noteOf(request);
        if (note == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Admin note is required when rejecting a suggestion");
        }

        handle(suggestion, admin, CategorySuggestionStatus.REJECTED, note);
        notifyAuthor(suggestion, "Your category suggestion \"" + suggestion.getSuggestedName()
                + "\" was rejected. Reason: " + note);
        return CategorySuggestionResponse.from(suggestion);
    }

    @Transactional
    public CategorySuggestionResponse suggestAlternative(String username, Long suggestionId,
                                                         CategorySuggestionDecisionRequest request) {
        User admin = requireAdmin(username);
        CategorySuggestion suggestion = findPendingSuggestion(suggestionId);

        if (request == null || request.categoryId() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Category is required");
        }
        String note = noteOf(request);
        if (note == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Admin note is required when suggesting an alternative category");
        }
        IngredientCategory category = categoryService.getById(request.categoryId());

        suggestion.setAssignedCategory(category);
        handle(suggestion, admin, CategorySuggestionStatus.ALTERNATIVE, note);

        String message = "Your category suggestion \"" + suggestion.getSuggestedName() + "\" was not accepted. For \""
                + suggestion.getItemName() + "\" the administrator suggests the existing category \""
                + category.getName() + "\". Note: " + note;
        notifyAuthor(suggestion, message);
        return CategorySuggestionResponse.from(suggestion);
    }

    private void handle(CategorySuggestion suggestion, User admin, CategorySuggestionStatus status, String note) {
        suggestion.setStatus(status);
        suggestion.setAdminNote(note);
        suggestion.setHandledBy(admin);
        suggestion.setHandledAt(OffsetDateTime.now());
    }

    private void notifyAuthor(CategorySuggestion suggestion, String message) {
        notificationService.notify(suggestion.getUser(), NotificationType.CATEGORY_SUGGESTION_STATUS, message,
                NotificationTargetType.CATEGORY_SUGGESTION, suggestion.getId());
    }

    private CategorySuggestion findSuggestion(Long suggestionId) {
        return suggestionRepository.findById(suggestionId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Category suggestion not found"));
    }

    private CategorySuggestion findPendingSuggestion(Long suggestionId) {
        CategorySuggestion suggestion = findSuggestion(suggestionId);
        if (suggestion.getStatus() != CategorySuggestionStatus.PENDING) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This suggestion has already been handled");
        }
        return suggestion;
    }

    private String noteOf(CategorySuggestionDecisionRequest request) {
        return request == null ? null : blankToNull(request.adminNote());
    }

    private String blankToNull(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }

    private User requireAdmin(String username) {
        User user = findUser(username);
        if (user.getRole() != Role.ADMIN) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Only administrators can manage category suggestions");
        }
        return user;
    }

    private User findUser(String username) {
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));
    }
}
