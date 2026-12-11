-- ============================================================
-- LAMBKIN — Avisos fixados no topo do feed
-- Só publicações feitas em nome de uma congregação podem ser fixadas.
-- O aviso sai do topo sozinho quando pinned_until passa.
-- ============================================================

ALTER TABLE posts
    ADD COLUMN pinned_until DATETIME(3) NULL AFTER moderated_at,
    ADD COLUMN pinned_at DATETIME(3) NULL AFTER pinned_until,
    ADD COLUMN pinned_by_user_id INT UNSIGNED NULL AFTER pinned_at,
    ADD CONSTRAINT fk_posts_pinned_by
        FOREIGN KEY (pinned_by_user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT
        ON UPDATE RESTRICT,
    ADD INDEX idx_posts_congregation_pinned (
        congregation_id,
        pinned_until
    );
