package com.team10.recipes.service;

import com.team10.recipes.dto.GeoLocation;
import com.team10.recipes.dto.MapArea;
import com.team10.recipes.dto.MapFilter;
import com.team10.recipes.dto.MapRecipeResponse;
import com.team10.recipes.exception.GeocodingUnavailableException;
import com.team10.recipes.model.MapMode;
import com.team10.recipes.model.Recipe;
import com.team10.recipes.model.RecipeOrigin;
import com.team10.recipes.repository.RecipeRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.text.Normalizer;
import java.util.Arrays;
import java.util.Collection;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.TreeSet;
import java.util.function.Function;
import java.util.function.Predicate;
import java.util.stream.Collectors;
import java.util.stream.Stream;

@Service
public class MapService {

    private static final int MIN_PLACE_QUERY_LENGTH = 2;
    private static final int MAX_LOCATION_LENGTH = 200;
    private static final int MAX_PLACES = 8;

    private static final List<String> COUNTRIES = Arrays.stream(Locale.getISOCountries())
            .map(code -> new Locale.Builder().setRegion(code).build().getDisplayCountry(Locale.ENGLISH))
            .toList();

    private final RecipeRepository repository;
    private final GeocodingService geocodingService;
    private final RecipeSearchService searchService;

    public MapService(RecipeRepository repository, GeocodingService geocodingService,
                      RecipeSearchService searchService) {
        this.repository = repository;
        this.geocodingService = geocodingService;
        this.searchService = searchService;
    }

    @Transactional(readOnly = true)
    public List<MapRecipeResponse> getRecipes(String modeName, MapFilter filter) {
        MapMode mode = parseMode(modeName);
        if (mode == MapMode.AUTHOR && filter.country() != null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Country filter is available only for recipe origin");
        }
        Predicate<Recipe> matches = recipe -> isInArea(MapArea.from(recipe, mode), filter)
                && hasRating(recipe, filter.minRating());
        if (filter.hasSearchCriteria()) {
            Set<Long> ids = searchService.findIds(filter.toSearchCriteria());
            matches = matches.and(recipe -> ids.contains(recipe.getId()));
        }
        return recipesOnMap(mode).stream()
                .filter(matches)
                .map(recipe -> MapRecipeResponse.from(recipe, mode))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<MapArea> getAreas(String modeName) {
        MapMode mode = parseMode(modeName);
        List<MapArea> areas = recipesOnMap(mode).stream()
                .map(recipe -> MapArea.from(recipe, mode))
                .filter(area -> area.country() != null || area.region() != null)
                .toList();
        Map<String, String> countries = spellings(areas, MapArea::country);
        Map<String, String> regions = spellings(areas, MapArea::region);
        Comparator<String> byName = Comparator.nullsFirst(Comparator.comparing(MapService::searchText));
        return areas.stream()
                .map(area -> new MapArea(spelling(countries, area.country()), spelling(regions, area.region())))
                .distinct()
                .sorted(Comparator.comparing(MapArea::country, byName).thenComparing(MapArea::region, byName))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<String> getPlaces(String query) {
        String term = searchText(query.trim());
        if (term.length() < MIN_PLACE_QUERY_LENGTH) {
            return List.of();
        }
        return knownPlaces().stream()
                .filter(place -> searchText(place).contains(term))
                .sorted(Comparator.comparing(place -> !searchText(place).startsWith(term)))
                .limit(MAX_PLACES)
                .toList();
    }

    public GeoLocation getLocation(String query) {
        String place = query.trim();
        if (place.isEmpty() || place.length() > MAX_LOCATION_LENGTH) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Location must have between 1 and " + MAX_LOCATION_LENGTH + " characters");
        }
        try {
            return geocodingService.find(place)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Location not found"));
        } catch (GeocodingUnavailableException e) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Location search is not available right now. Please try again later.", e);
        }
    }

    private List<Recipe> recipesOnMap(MapMode mode) {
        return mode == MapMode.ORIGIN
                ? repository.findByRemovedFalseAndOriginLatitudeNotNullAndOriginLongitudeNotNullOrderByCreatedAtDesc()
                : repository.findByRemovedFalseAndAuthorRegionLatitudeNotNullAndAuthorRegionLongitudeNotNullOrderByCreatedAtDesc();
    }

    private static boolean isInArea(MapArea area, MapFilter filter) {
        return isSamePlace(filter.country(), area.country()) && isSamePlace(filter.region(), area.region());
    }

    private static boolean isSamePlace(String wanted, String place) {
        return wanted == null || (place != null && searchText(place).equals(searchText(wanted)));
    }

    private static boolean hasRating(Recipe recipe, Integer minRating) {
        Double rating = recipe.getAverageRating();
        return minRating == null || (rating != null && rating >= minRating);
    }

    private static Map<String, String> spellings(List<MapArea> areas, Function<MapArea, String> name) {
        return areas.stream()
                .map(name)
                .filter(Objects::nonNull)
                .sorted()
                .collect(Collectors.toMap(MapService::searchText, Function.identity(), (first, next) -> first));
    }

    private static String spelling(Map<String, String> spellings, String name) {
        return name == null ? null : spellings.get(searchText(name));
    }

    private Collection<String> knownPlaces() {
        TreeSet<String> places = new TreeSet<>(String.CASE_INSENSITIVE_ORDER);
        places.addAll(COUNTRIES);
        repository.findOrigins().stream()
                .flatMap(origin -> Stream.of(
                        origin.country(),
                        new RecipeOrigin(origin.country(), origin.region(), null).text(),
                        origin.text()))
                .filter(Objects::nonNull)
                .forEach(places::add);
        for (String region : repository.findAuthorRegionNames()) {
            if (region != null) {
                places.add(region.trim());
            }
        }
        places.removeIf(place -> place.isEmpty() || place.length() > MAX_LOCATION_LENGTH);
        return places;
    }

    private static String searchText(String value) {
        return Normalizer.normalize(value, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .replace('\u2019', '\'')
                .toLowerCase(Locale.ROOT);
    }

    private static MapMode parseMode(String name) {
        try {
            return MapMode.valueOf(name.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Map mode must be ORIGIN or AUTHOR");
        }
    }
}