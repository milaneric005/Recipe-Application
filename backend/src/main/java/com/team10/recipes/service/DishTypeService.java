package com.team10.recipes.service;

import com.team10.recipes.dto.NameRequest;
import com.team10.recipes.model.DishType;
import com.team10.recipes.repository.DishTypeRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class DishTypeService {

    private final DishTypeRepository repository;

    public DishTypeService(DishTypeRepository repository) {
        this.repository = repository;
    }

    public List<DishType> getAll() {
        return repository.findAll();
    }

    public DishType getById(Integer id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Dish type not found"));
    }

    public DishType create(NameRequest request) {
        String name = request.name().trim();
        if (repository.existsByNameIgnoreCase(name)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Dish type with this name already exists");
        }
        DishType entity = new DishType();
        entity.setName(name);
        return repository.save(entity);
    }

    public DishType update(Integer id, NameRequest request) {
        DishType entity = getById(id);
        String name = request.name().trim();
        if (!entity.getName().equalsIgnoreCase(name) && repository.existsByNameIgnoreCase(name)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Dish type with this name already exists");
        }
        entity.setName(name);
        return repository.save(entity);
    }

    public void delete(Integer id) {
        DishType entity = getById(id);
        repository.delete(entity);
    }
}