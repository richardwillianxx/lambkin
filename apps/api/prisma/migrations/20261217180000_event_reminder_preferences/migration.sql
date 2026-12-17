-- ============================================================
-- LAMBKIN — Lembretes da agenda do jeito de cada um
-- Cada pessoa escolhe quando quer o aviso (1 semana, 1 dia, 1 hora
-- antes) e de quais tipos de evento. Sem linha = padrão (1 dia e
-- 1 hora antes, todos os tipos), igual a antes.
-- ============================================================

ALTER TABLE event_reminders
    MODIFY kind ENUM('WEEK', 'DAY', 'HOUR') NOT NULL;

CREATE TABLE event_reminder_preferences (
    user_id INT UNSIGNED NOT NULL,

    remind_week TINYINT(1) NOT NULL DEFAULT 0,
    remind_day TINYINT(1) NOT NULL DEFAULT 1,
    remind_hour TINYINT(1) NOT NULL DEFAULT 1,

    -- Tipos de evento que a pessoa quer (lista de events.category).
    categories JSON NOT NULL,

    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
        ON UPDATE CURRENT_TIMESTAMP(3),

    CONSTRAINT pk_event_reminder_preferences
        PRIMARY KEY (user_id),

    CONSTRAINT fk_event_reminder_preferences_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE
        ON UPDATE RESTRICT
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;
