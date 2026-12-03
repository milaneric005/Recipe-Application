package com.team10.recipes.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class AdminSecurityConfig implements WebMvcConfigurer {

    private final AdminInterceptor adminInterceptor;

    public AdminSecurityConfig(AdminInterceptor adminInterceptor) {
        this.adminInterceptor = adminInterceptor;
    }

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(adminInterceptor).addPathPatterns(
                "/api/dish-types/**",
                "/api/meal-types/**",
                "/api/diet-types/**",
                "/api/ingredient-categories/**",
                "/api/allergens/**");
    }
}
