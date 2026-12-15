-- ============================================================
-- LAMBKIN — Agenda da congregação
-- Evento único ou repetido (semanal, quinzenal ou mensal).
-- Só a própria congregação vê. Lembretes no sininho 1 dia e 1 hora antes.
-- ============================================================

CREATE TABLE events (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,

    congregation_id INT UNSIGNED NOT NULL,

    created_by_user_id INT UNSIGNED NOT NULL,

    title VARCHAR(150) NOT NULL,

    description TEXT NULL,

    location VARCHAR(150) NULL,

    category ENUM(
        'WORSHIP',
        'REHEARSAL',
        'MEETING',
        'YOUTH',
        'CHILDREN',
        'OTHER'
    ) NOT NULL DEFAULT 'OTHER',

    -- Início da primeira ocorrência (UTC)
    starts_at DATETIME(3) NOT NULL,

    -- Duração em minutos (nulo = sem horário de término)
    duration_minutes SMALLINT UNSIGNED NULL,

    recurrence ENUM(
        'NONE',
        'WEEKLY',
        'BIWEEKLY',
        'MONTHLY'
    ) NOT NULL DEFAULT 'NONE',

    -- Último dia (inclusive) em que o evento se repete; nulo = sem fim
    recurrence_until DATE NULL,

    status CHAR(1) NOT NULL DEFAULT 'A',

    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
        ON UPDATE CURRENT_TIMESTAMP(3),

    CONSTRAINT pk_events
        PRIMARY KEY (id),

    CONSTRAINT fk_events_congregation
        FOREIGN KEY (congregation_id)
        REFERENCES congregations(id)
        ON DELETE RESTRICT
        ON UPDATE RESTRICT,

    CONSTRAINT fk_events_created_by
        FOREIGN KEY (created_by_user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT
        ON UPDATE RESTRICT,

    CONSTRAINT chk_events_status
        CHECK (status IN ('A', 'I')),

    INDEX idx_events_congregation_status_start (
        congregation_id,
        status,
        starts_at
    ),

    INDEX idx_events_status_recurrence (
        status,
        recurrence
    )
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;

-- Lembretes já enviados (um por ocorrência e tipo): evita repetir
-- mesmo com a API reiniciando ou rodando em mais de uma instância.
CREATE TABLE event_reminders (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,

    event_id INT UNSIGNED NOT NULL,

    occurrence_start DATETIME(3) NOT NULL,

    kind ENUM(
        'DAY',
        'HOUR'
    ) NOT NULL,

    sent_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    CONSTRAINT pk_event_reminders
        PRIMARY KEY (id),

    CONSTRAINT uq_event_reminders_occurrence
        UNIQUE (
            event_id,
            occurrence_start,
            kind
        ),

    CONSTRAINT fk_event_reminders_event
        FOREIGN KEY (event_id)
        REFERENCES events(id)
        ON DELETE CASCADE
        ON UPDATE RESTRICT
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;
