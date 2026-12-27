package com.team10.recipes.service;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.team10.recipes.dto.GeoLocation;
import com.team10.recipes.exception.GeocodingUnavailableException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.time.Duration;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.Semaphore;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.locks.ReentrantLock;

@Service
public class GeocodingService {

    private static final int MAX_CACHE_SIZE = 500;
    private static final long REQUEST_INTERVAL_NANOS = TimeUnit.MILLISECONDS.toNanos(1100);
    private static final long MAX_QUEUE_SECONDS = 5;
    private static final int MAX_PENDING_REQUESTS = 5;
    private static final Duration TIMEOUT = Duration.ofSeconds(5);

    private final RestClient restClient;
    private final ReentrantLock requestLock = new ReentrantLock(true);
    private final Semaphore pendingRequests = new Semaphore(MAX_PENDING_REQUESTS);
    private final Map<String, Optional<GeoLocation>> cache = Collections.synchronizedMap(
            new LinkedHashMap<>(16, 0.75f, true) {
                @Override
                protected boolean removeEldestEntry(Map.Entry<String, Optional<GeoLocation>> eldest) {
                    return size() > MAX_CACHE_SIZE;
                }
            });

    private long nextRequestAt = System.nanoTime();

    public GeocodingService(@Value("${app.geocoding.url}") String url,
                            @Value("${app.geocoding.user-agent}") String userAgent) {
        SimpleClientHttpRequestFactory requestFactory = new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(TIMEOUT);
        requestFactory.setReadTimeout(TIMEOUT);
        this.restClient = RestClient.builder()
                .requestFactory(requestFactory)
                .baseUrl(url)
                .defaultHeader(HttpHeaders.USER_AGENT, userAgent)
                .build();
    }

    public Optional<GeoLocation> find(String place) {
        if (place == null || place.isBlank()) {
            return Optional.empty();
        }
        String query = place.trim();
        String key = query.toLowerCase(Locale.ROOT);
        Optional<GeoLocation> cached = cache.get(key);
        return cached != null ? cached : findInQueue(query, key);
    }

    private Optional<GeoLocation> findInQueue(String query, String key) {
        if (!pendingRequests.tryAcquire()) {
            throw new GeocodingUnavailableException("Too many geocoding requests are waiting", null);
        }
        try {
            if (!requestLock.tryLock(MAX_QUEUE_SECONDS, TimeUnit.SECONDS)) {
                throw new GeocodingUnavailableException("Geocoding request waited too long", null);
            }
            try {
                Optional<GeoLocation> cached = cache.get(key);
                if (cached != null) {
                    return cached;
                }
                TimeUnit.NANOSECONDS.sleep(nextRequestAt - System.nanoTime());
                Optional<GeoLocation> location = request(query);
                cache.put(key, location);
                return location;
            } finally {
                requestLock.unlock();
            }
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new GeocodingUnavailableException("Geocoding was interrupted", e);
        } finally {
            pendingRequests.release();
        }
    }

    private Optional<GeoLocation> request(String query) {
        nextRequestAt = System.nanoTime() + REQUEST_INTERVAL_NANOS;
        try {
            NominatimPlace[] places = restClient.get()
                    .uri(uri -> uri.path("/search")
                            .queryParam("q", "{query}")
                            .queryParam("format", "jsonv2")
                            .queryParam("limit", 1)
                            .queryParam("accept-language", "en")
                            .build(query))
                    .retrieve()
                    .body(NominatimPlace[].class);
            if (places == null) {
                throw new GeocodingUnavailableException("Geocoding service returned an empty response", null);
            }
            return places.length == 0 ? Optional.empty() : Optional.of(places[0].toLocation());
        } catch (RestClientException | IllegalArgumentException | NullPointerException | IndexOutOfBoundsException e) {
            throw new GeocodingUnavailableException("Geocoding service is not available: " + e.getMessage(), e);
        }
    }

    private record NominatimPlace(
            @JsonProperty("display_name") String displayName,
            String lat,
            String lon,
            List<String> boundingbox
    ) {
        GeoLocation toLocation() {
            return new GeoLocation(
                    displayName,
                    Double.parseDouble(lat),
                    Double.parseDouble(lon),
                    Double.parseDouble(boundingbox.get(0)),
                    Double.parseDouble(boundingbox.get(1)),
                    Double.parseDouble(boundingbox.get(2)),
                    Double.parseDouble(boundingbox.get(3))
            );
        }
    }
}
