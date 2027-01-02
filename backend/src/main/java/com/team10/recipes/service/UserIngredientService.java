package com.team10.recipes.service;

import com.team10.recipes.dto.UserIngredientRequest;
import com.team10.recipes.dto.UserIngredientResponse;
import com.team10.recipes.model.Ingredient;
import com.team10.recipes.model.Unit;
import com.team10.recipes.model.User;
import com.team10.recipes.model.UserIngredient;
import com.team10.recipes.repository.IngredientRepository;
import com.team10.recipes.repository.UnitRepository;
import com.team10.recipes.repository.UserIngredientRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

@Service
public class UserIngredientService {

    private final UserIngredientRepository userIngredientRepository;
    private final IngredientRepository ingredientRepository;
    private final UnitRepository unitRepository;

    public UserIngredientService(UserIngredientRepository userIngredientRepository,
                                 IngredientRepository ingredientRepository,
                                 UnitRepository unitRepository) {
        this.userIngredientRepository = userIngredientRepository;
        this.ingredientRepository = ingredientRepository;
        this.unitRepository = unitRepository;
    }

    @Transactional(readOnly = true)
    public List<UserIngredientResponse> getAll(User user) {
        List<UserIngredientResponse> result = new ArrayList<>();
        for (UserIngredient item : userIngredientRepository.findAllForUser(user.getId())) {
            result.add(UserIngredientResponse.from(item));
        }
        return result;
    }

    @Transactional
    public UserIngredientResponse create(User user, UserIngredientRequest request) {
        UserIngredient item = new UserIngredient(user);
        apply(item, request);
        return UserIngredientResponse.from(userIngredientRepository.save(item));
    }

    @Transactional
    public UserIngredientResponse update(User user, Long id, UserIngredientRequest request) {
        UserIngredient item = findOwn(user, id);
        boolean expiryChanged = !Objects.equals(item.getExpiryDate(), request.expiryDate());
        apply(item, request);
        // A new expiry date gets a new reminder
        if (expiryChanged) {
            item.setExpiryNotifiedAt(null);
        }
        return UserIngredientResponse.from(item);
    }

    @Transactional
    public void delete(User user, Long id) {
        userIngredientRepository.delete(findOwn(user, id));
    }

    private UserIngredient findOwn(User user, Long id) {
        return userIngredientRepository.findForUser(id, user.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Ingredient not found"));
    }

    private void apply(UserIngredient item, UserIngredientRequest request) {
        Ingredient ingredient = ingredientRepository.findById(request.ingredientId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unknown ingredient"));

        // Quantity and unit go together
        if (request.quantity() != null && request.unitId() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose a unit for the quantity");
        }
        Unit unit = null;
        if (request.quantity() != null) {
            unit = unitRepository.findById(request.unitId())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unknown unit"));
        }

        item.setIngredient(ingredient);
        item.setBrand(blankToNull(request.brand()));
        item.setQuantity(request.quantity());
        item.setUnit(unit);
        item.setExpiryDate(request.expiryDate());
    }

    private static String blankToNull(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim(); 
    }
}