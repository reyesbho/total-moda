package com.totalmoda.image.exception;

import java.util.UUID;

public class ImageNotFoundException extends RuntimeException {

    public ImageNotFoundException(UUID id) {
        super("Image not found: " + id);
    }
}
