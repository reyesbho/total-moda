package com.totalmoda.inventory.controller;

import com.totalmoda.inventory.dto.response.VariantAvailabilityResponse;
import com.totalmoda.inventory.service.AvailabilityService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

/** Endpoint público (sin JWT) usado por el catálogo para mostrar tallas agotadas / últimas piezas. */
@RestController
@RequestMapping("/api/v1/public/availability")
@RequiredArgsConstructor
public class PublicAvailabilityController {

    private final AvailabilityService availabilityService;

    @GetMapping
    public List<VariantAvailabilityResponse> availability(@RequestParam List<UUID> variantIds) {
        return availabilityService.availability(variantIds);
    }
}
