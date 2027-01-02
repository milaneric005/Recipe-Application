package com.team10.recipes.model;

import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;

// Ingredient the user currently has at home
@Entity
@Table(name = "user_ingredients")
public class UserIngredient {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "ingredient_id", nullable = false)
    private Ingredient ingredient;

    @Column(length = 100)
    private String brand;

    @Column(precision = 12, scale = 3)
    private BigDecimal quantity;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "unit_id")
    private Unit unit;

    @Column(name = "expiry_date")
    private LocalDate expiryDate;

    // Set when the "expires in a week" notification was sent, so it is sent only once
    @Column(name = "expiry_notified_at")
    private OffsetDateTime expiryNotifiedAt;

    @Column(length = 50)
    private String barcode;

    public UserIngredient() {
    }

    public UserIngredient(User user) {
        this.user = user;
    }

    public Long getId() { return id; }

    public User getUser() { return user; }

    public Ingredient getIngredient() { return ingredient; }
    public void setIngredient(Ingredient ingredient) { this.ingredient = ingredient; }

    public String getBrand() { return brand; }
    public void setBrand(String brand) { this.brand = brand; }

    public BigDecimal getQuantity() { return quantity; }
    public void setQuantity(BigDecimal quantity) { this.quantity = quantity; }

    public Unit getUnit() { return unit; }
    public void setUnit(Unit unit) { this.unit = unit; }

    public LocalDate getExpiryDate() { return expiryDate; }
    public void setExpiryDate(LocalDate expiryDate) { this.expiryDate = expiryDate; }

    public OffsetDateTime getExpiryNotifiedAt() { return expiryNotifiedAt; }
    public void setExpiryNotifiedAt(OffsetDateTime expiryNotifiedAt) { this.expiryNotifiedAt = expiryNotifiedAt; }

    public String getBarcode() { return barcode; }
    public void setBarcode(String barcode) { this.barcode = barcode; }
}