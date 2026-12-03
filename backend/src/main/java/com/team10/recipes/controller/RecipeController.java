    @GetMapping("/newest")
    public PageResponse<RecipeResponse> getNewest(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "6") int size) {
        return service.getNewest(page, size);
    }

    @GetMapping("/popular")
    public PageResponse<RecipeResponse> getPopular(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "6") int size) {
        return service.getPopular(page, size);
    }