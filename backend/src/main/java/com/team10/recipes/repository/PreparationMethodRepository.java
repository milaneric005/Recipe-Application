package com.team10.recipes.repository;

import com.team10.recipes.model.PreparationMethod;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PreparationMethodRepository extends JpaRepository<PreparationMethod, Integer> {
}
