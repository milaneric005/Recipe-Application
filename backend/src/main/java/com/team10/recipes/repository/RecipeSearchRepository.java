package com.team10.recipes.repository;

import com.team10.recipes.model.Recipe;
import org.springframework.data.repository.Repository;

import java.util.Collection;
import java.util.List;

// the search query itself is built in RecipeSearchService; this only loads the found recipes
public interface RecipeSearchRepository extends Repository<Recipe, Long> {

    List<Recipe> findByIdIn(Collection<Long> ids);
}