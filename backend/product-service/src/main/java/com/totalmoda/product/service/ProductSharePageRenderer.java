package com.totalmoda.product.service;

import com.totalmoda.product.dto.response.ProductDetailResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.util.HtmlUtils;

import java.text.NumberFormat;
import java.util.Comparator;
import java.util.Locale;


/**
 * Genera una página HTML mínima con meta tags Open Graph / Twitter para un producto.
 * <p>
 * WhatsApp, Facebook, etc. no ejecutan JavaScript al generar la vista previa de un enlace,
 * así que la SPA no puede darles la foto/precio de cada producto. Esta página sí, y redirige
 * de inmediato al navegador del usuario a la ficha del producto en el catálogo.
 */
@Component
public class ProductSharePageRenderer {

    /** Escapa solo los caracteres especiales de HTML; deja intactos acentos, "·" y "—" (página en UTF-8). */
    private static String htmlEscape(String value) {
        return HtmlUtils.htmlEscape(value, "UTF-8");
    }

    private static final Locale MX = Locale.forLanguageTag("es-MX");

    private final String storeName;
    /** URL pública del catálogo (sin "/" final). Vacía → redirecciones relativas y sin og:url. */
    private final String publicSiteUrl;

    public ProductSharePageRenderer(@Value("${app.store-name:TotalModa}") String storeName,
                                    @Value("${app.public-site-url:}") String publicSiteUrl) {
        this.storeName = storeName;
        this.publicSiteUrl = publicSiteUrl.endsWith("/")
                ? publicSiteUrl.substring(0, publicSiteUrl.length() - 1)
                : publicSiteUrl;
    }

    public String render(ProductDetailResponse product) {
        String productPath = "/products/" + product.id();
        String title = product.name() + " | " + storeName;
        String description = describe(product);
        String image = primaryImageUrl(product);

        StringBuilder meta = new StringBuilder();
        metaProperty(meta, "og:type", "product");
        metaProperty(meta, "og:site_name", storeName);
        metaProperty(meta, "og:title", product.name());
        metaProperty(meta, "og:description", description);
        if (!publicSiteUrl.isEmpty()) metaProperty(meta, "og:url", publicSiteUrl + productPath);
        if (image != null) metaProperty(meta, "og:image", image);
        metaProperty(meta, "product:price:amount", product.finalPrice().toPlainString());
        metaProperty(meta, "product:price:currency", "MXN");
        metaName(meta, "twitter:card", image != null ? "summary_large_image" : "summary");
        metaName(meta, "description", description);

        return page(title, meta.toString(), publicSiteUrl + productPath);
    }

    /** Página para un producto inexistente o inactivo: manda al catálogo. */
    public String renderNotFound() {
        StringBuilder meta = new StringBuilder();
        metaProperty(meta, "og:site_name", storeName);
        metaProperty(meta, "og:title", storeName);
        metaName(meta, "robots", "noindex");
        return page(storeName, meta.toString(), publicSiteUrl + "/products");
    }

    private String describe(ProductDetailResponse p) {
        NumberFormat currency = NumberFormat.getCurrencyInstance(MX);
        StringBuilder sb = new StringBuilder(currency.format(p.finalPrice()));
        if (p.finalPrice().compareTo(p.basePrice()) < 0) {
            sb.append(" (antes ").append(currency.format(p.basePrice())).append(')');
        }
        sb.append(" · ").append(p.subcategoryName());
        if (p.brandName() != null) sb.append(" · ").append(p.brandName());
        if (p.description() != null && !p.description().isBlank()) {
            String text = p.description().strip().replaceAll("\\s+", " ");
            sb.append(" — ").append(text.length() > 140 ? text.substring(0, 137) + "..." : text);
        }
        return sb.toString();
    }

    private static String primaryImageUrl(ProductDetailResponse p) {
        return p.images().stream()
                .filter(ProductDetailResponse.ImageResponse::primary)
                .findFirst()
                .or(() -> p.images().stream().min(Comparator.comparingInt(ProductDetailResponse.ImageResponse::displayOrder)))
                .map(ProductDetailResponse.ImageResponse::imageUrl)
                .orElse(null);
    }

    private static void metaProperty(StringBuilder sb, String property, String content) {
        sb.append("    <meta property=\"").append(property).append("\" content=\"")
                .append(htmlEscape(content)).append("\">\n");
    }

    private static void metaName(StringBuilder sb, String name, String content) {
        sb.append("    <meta name=\"").append(name).append("\" content=\"")
                .append(htmlEscape(content)).append("\">\n");
    }

    private static String page(String title, String meta, String redirectTo) {
        String target = htmlEscape(redirectTo);
        return """
                <!doctype html>
                <html lang="es">
                  <head>
                    <meta charset="utf-8">
                    <title>%s</title>
                %s    <meta http-equiv="refresh" content="0; url=%s">
                    <link rel="canonical" href="%s">
                  </head>
                  <body>
                    <p><a href="%s">Ver producto</a></p>
                  </body>
                </html>
                """.formatted(htmlEscape(title), meta, target, target, target);
    }
}
