-- Initial categories
INSERT INTO products.categories (name, description) VALUES
    ('Ropa de Mujer', 'Prendas para mujer'),
    ('Ropa de Hombre', 'Prendas para hombre'),
    ('Ropa de Niños', 'Prendas para niños y niñas'),
    ('Accesorios', 'Bolsos, cinturones, sombreros y más');

-- Initial subcategories
INSERT INTO products.subcategories (category_id, name) VALUES
    (1, 'Blusas'),
    (1, 'Vestidos'),
    (1, 'Pantalones'),
    (1, 'Faldas'),
    (2, 'Camisas'),
    (2, 'Pantalones'),
    (2, 'Polos'),
    (3, 'Conjuntos'),
    (3, 'Uniformes'),
    (4, 'Bolsos'),
    (4, 'Cinturones');
