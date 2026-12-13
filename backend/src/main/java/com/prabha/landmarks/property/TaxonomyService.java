/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks.property;

import com.prabha.landmarks.audit.AuditService;
import com.prabha.landmarks.common.ApiException;
import com.prabha.landmarks.property.Enums.Category;
import com.prabha.landmarks.property.Enums.Division;
import com.prabha.landmarks.property.PropertyDtos.TypeDto;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicReference;

/** Dynamic division / category / property-type taxonomy with an in-memory cache. */
@Service
public class TaxonomyService {

    public record TypeRequest(@NotNull Division division, @NotNull Category category,
                              @NotBlank @Pattern(regexp = "^[A-Z][A-Z0-9_]{1,39}$", message = "Use UPPER_SNAKE_CASE") String code,
                              @NotBlank @Size(max = 80) String label, @Size(max = 200) String description,
                              boolean hasRooms, boolean isLand, boolean isOffice, boolean active, int sortOrder,
                              /** The type's extra fields in display order. Null leaves them unchanged. */
                              @Valid @Size(max = 30, message = "Up to 30 extra fields") List<FieldInput> fields) {}

    /** An extra field as the admin edits it. {@code key} is empty for a new field. */
    public record FieldInput(@Size(max = 40) String key,
                             @NotBlank(message = "Field name is required") @Size(max = 80) String label,
                             @NotNull CustomFieldDef.FieldType type,
                             @Size(max = 30) List<@NotBlank @Size(max = 60) String> options,
                             @Size(max = 20) String unit,
                             Boolean required,
                             /** Show as a search filter on the website (Yes/No and list fields only). */
                             Boolean filterable) {}

    private final PropertyTypeRepository repo;
    private final AuditService audit;
    private final AtomicReference<List<TypeDto>> cache = new AtomicReference<>();

    private final com.prabha.landmarks.common.PublicCache publicCache;

    public TaxonomyService(PropertyTypeRepository repo, AuditService audit, com.prabha.landmarks.common.PublicCache publicCache) {
        this.repo = repo;
        this.audit = audit;
        this.publicCache = publicCache;
    }

    @Transactional(readOnly = true)
    public List<TypeDto> all() {
        List<TypeDto> c = cache.get();
        if (c == null) {
            c = repo.findAllByOrderByDivisionAscCategoryDescSortOrderAsc().stream().map(TypeDto::of).toList();
            cache.set(c);
        }
        return c;
    }

    @Transactional(readOnly = true)
    public List<TypeDto> active() {
        return all().stream().filter(TypeDto::active).toList();
    }

    public Optional<TypeDto> find(Division d, Category c, String code) {
        return all().stream().filter(t -> t.division() == d && t.category() == c && t.code().equals(code)).findFirst();
    }

    public TypeDto require(Division d, Category c, String code) {
        return find(d, c, code).orElseThrow(() -> ApiException.badRequest("INVALID_PROPERTY_TYPE",
                "Property type " + code + " is not valid for " + d + " / " + c));
    }

    public String label(Division d, Category c, String code) {
        return find(d, c, code).map(TypeDto::label).orElse(code);
    }

    @Transactional
    public TypeDto create(TypeRequest r) {
        if (repo.existsByDivisionAndCategoryAndCode(r.division(), r.category(), r.code())) {
            throw new ApiException(HttpStatus.CONFLICT, "TYPE_EXISTS", "This property type already exists");
        }
        PropertyTypeDef t = new PropertyTypeDef();
        t.setDivision(r.division());
        t.setCategory(r.category());
        t.setCode(r.code());
        apply(t, r);
        t = repo.save(t);
        cache.set(null);
        publicCache.invalidate();
        audit.log("PROPERTY_TYPE_CREATED", "PROPERTY_TYPE", t.getId(), r.division() + "/" + r.category() + "/" + r.code());
        return TypeDto.of(t);
    }

    @Transactional
    public TypeDto update(Long id, TypeRequest r) {
        PropertyTypeDef t = repo.findById(id).orElseThrow(() -> ApiException.notFound("Property type"));
        apply(t, r); // division, category and code are immutable to keep listings valid
        cache.set(null);
        publicCache.invalidate();
        repo.flush();
        audit.log("PROPERTY_TYPE_UPDATED", "PROPERTY_TYPE", id, r.label() + (r.active() ? "" : " (inactive)")
                + (r.fields() == null ? "" : ", " + r.fields().size() + " extra field(s)"));
        return TypeDto.of(t);
    }

    private void apply(PropertyTypeDef t, TypeRequest r) {
        t.setLabel(r.label().trim());
        t.setDescription(r.description());
        t.setHasRooms(r.hasRooms());
        t.setLand(r.isLand());
        t.setOffice(r.isOffice());
        t.setActive(r.active());
        t.setSortOrder(r.sortOrder());
        if (r.fields() != null) applyFields(t, r.fields());
    }

    /** Replaces the type's field list, keeping existing keys so saved listing values still match. */
    private void applyFields(PropertyTypeDef t, List<FieldInput> inputs) {
        Map<String, CustomFieldDef> existing = new HashMap<>();
        t.getFields().forEach(f -> existing.put(f.getFieldKey(), f));
        Set<String> labels = new HashSet<>();
        Set<String> usedKeys = new HashSet<>();
        List<CustomFieldDef> next = new ArrayList<>();
        int order = 0;
        for (FieldInput in : inputs) {
            String label = in.label().trim();
            if (!labels.add(label.toLowerCase())) {
                throw ApiException.badRequest("DUPLICATE_FIELD", "Two fields are called \"" + label + "\"");
            }
            List<String> options = in.options() == null ? List.of()
                    : in.options().stream().map(String::trim).filter(s -> !s.isEmpty()).distinct().toList();
            if (in.type() == CustomFieldDef.FieldType.SELECT && options.size() < 2) {
                throw ApiException.badRequest("FIELD_OPTIONS", "\"" + label + "\" needs at least 2 choices");
            }
            if (options.stream().anyMatch(o -> o.contains("|"))) {
                throw ApiException.badRequest("FIELD_OPTIONS", "Choices cannot contain the | character");
            }
            CustomFieldDef f = in.key() == null ? null : existing.remove(in.key());
            if (f == null) {
                f = new CustomFieldDef();
                f.setType(t);
                f.setFieldKey(newKey(label, existing.keySet(), usedKeys));
            } else if (f.getFieldType() != in.type()) {
                // changing the kind of field would make saved values meaningless
                throw ApiException.badRequest("FIELD_TYPE_LOCKED",
                        "The kind of field \"" + f.getLabel() + "\" cannot be changed. Remove it and add a new one instead.");
            }
            usedKeys.add(f.getFieldKey());
            f.setLabel(label);
            f.setFieldType(in.type());
            f.setOptions(in.type() == CustomFieldDef.FieldType.SELECT ? String.join("|", options) : null);
            f.setUnit(in.type() == CustomFieldDef.FieldType.NUMBER && in.unit() != null && !in.unit().isBlank() ? in.unit().trim() : null);
            f.setRequired(Boolean.TRUE.equals(in.required()));
            f.setFilterable(Boolean.TRUE.equals(in.filterable())
                    && (in.type() == CustomFieldDef.FieldType.YES_NO || in.type() == CustomFieldDef.FieldType.SELECT));
            f.setSortOrder(order += 10);
            next.add(f);
        }
        t.getFields().clear();
        t.getFields().addAll(next);
    }

    private static String newKey(String label, Set<String> taken1, Set<String> taken2) {
        String base = label.toLowerCase().replaceAll("[^a-z0-9]+", "_").replaceAll("^_+|_+$", "");
        if (base.isEmpty()) base = "field";
        if (base.length() > 34) base = base.substring(0, 34);
        String key = base;
        for (int i = 2; taken1.contains(key) || taken2.contains(key); i++) key = base + "_" + i;
        return key;
    }
}
