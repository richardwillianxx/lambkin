-- ============================================================
-- LAMBKIN — Designs da ficha de recitativo
-- CONFIGURABLE: cores, fonte, borda, enfeite e cabeçalho (config JSON).
-- BACKGROUND: imagem de fundo pronta + posição de cada campo (config JSON).
-- Sem congregação = design de todas as congregações (só o Admin cria).
-- ============================================================

CREATE TABLE sheet_designs (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,

    -- Nulo: vale para todas as congregações
    congregation_id INT UNSIGNED NULL,

    created_by_user_id INT UNSIGNED NOT NULL,

    name VARCHAR(60) NOT NULL,

    kind ENUM(
        'CONFIGURABLE',
        'BACKGROUND'
    ) NOT NULL,

    -- Configuração validada pela API (formato depende do kind)
    config JSON NOT NULL,

    -- Imagem de fundo (só BACKGROUND), já reduzida pelo navegador
    background_image MEDIUMBLOB NULL,

    background_mime VARCHAR(20) NULL,

    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
        ON UPDATE CURRENT_TIMESTAMP(3),

    CONSTRAINT pk_sheet_designs
        PRIMARY KEY (id),

    CONSTRAINT fk_sheet_designs_congregation
        FOREIGN KEY (congregation_id)
        REFERENCES congregations(id)
        ON DELETE RESTRICT
        ON UPDATE RESTRICT,

    CONSTRAINT fk_sheet_designs_created_by
        FOREIGN KEY (created_by_user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT
        ON UPDATE RESTRICT,

    CONSTRAINT chk_sheet_designs_background_mime
        CHECK (
            background_mime IS NULL
            OR background_mime IN ('image/png', 'image/jpeg', 'image/webp')
        ),

    INDEX idx_sheet_designs_congregation (
        congregation_id,
        name
    )
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;
