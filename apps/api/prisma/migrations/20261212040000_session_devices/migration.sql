-- ============================================================
-- LAMBKIN — "Onde estou conectado": aparelho, IP e último uso da sessão
-- ============================================================

ALTER TABLE user_sessions
    ADD COLUMN user_agent VARCHAR(255) NULL AFTER expires_at,
    ADD COLUMN ip_address VARCHAR(45) NULL AFTER user_agent,
    ADD COLUMN last_used_at DATETIME(3) NULL AFTER ip_address;
