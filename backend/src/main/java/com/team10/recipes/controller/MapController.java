package com.team10.recipes.controller;

import com.team10.recipes.dto.GeoLocation;
import com.team10.recipes.dto.MapRecipeResponse;
import com.team10.recipes.service.MapService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/map")
public class MapController {

    private final MapService service;

    public MapController(MapService service) {
        this.service = service;
    }

    @GetMapping("/recipes")
    public List<MapRecipeResponse> getRecipes(@RequestParam(defaultValue = "ORIGIN") String mode) {
        return service.getRecipes(mode);
    }

    @GetMapping("/places")
    public List<String> getPlaces(@RequestParam(defaultValue = "") String q) {
        return service.getPlaces(q);
    }

    @GetMapping("/location")
    public GeoLocation getLocation(@RequestParam(defaultValue = "") String q) {
        return service.getLocation(q);
    }
}
