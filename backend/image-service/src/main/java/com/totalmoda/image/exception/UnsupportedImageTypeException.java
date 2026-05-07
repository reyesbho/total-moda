package com.totalmoda.image.exception;

public class UnsupportedImageTypeException extends RuntimeException {

    public UnsupportedImageTypeException(String contentType) {
        super("Unsupported image type: '" + contentType
              + "'. Allowed types: image/jpeg, image/png, image/webp");
    }
}
