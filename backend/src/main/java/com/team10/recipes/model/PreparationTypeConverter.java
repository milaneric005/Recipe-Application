package com.team10.recipes.model;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

// the database keeps preparation_type_id (a number), the code works with the PreparationType enum
@Converter
public class PreparationTypeConverter implements AttributeConverter<PreparationType, Integer> {

    @Override
    public Integer convertToDatabaseColumn(PreparationType type) {
        return type == null ? null : type.getId();
    }

    @Override
    public PreparationType convertToEntityAttribute(Integer id) {
        return id == null ? null : PreparationType.fromId(id);
    }
}