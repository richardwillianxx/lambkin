-- ============================================================
-- LAMBKIN — Foto do evento da agenda
-- Uma foto por evento, numa tabela separada para a lista de eventos
-- não carregar as imagens.
-- ============================================================

CREATE TABLE event_covers (
    event_id INT UNSIGNED NOT NULL,

    image MEDIUMBLOB NOT NULL,

    mime VARCHAR(20) NOT NULL,

    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
        ON UPDATE CURRENT_TIMESTAMP(3),

    CONSTRAINT pk_event_covers
        PRIMARY KEY (event_id),

    CONSTRAINT fk_event_covers_event
        FOREIGN KEY (event_id)
        REFERENCES events(id)
        ON DELETE CASCADE
        ON UPDATE RESTRICT,

    CONSTRAINT chk_event_covers_mime
        CHECK (mime IN ('image/png', 'image/jpeg', 'image/webp'))
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;
