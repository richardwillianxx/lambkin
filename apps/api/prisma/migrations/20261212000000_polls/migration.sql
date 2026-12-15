-- ============================================================
-- LAMBKIN — Enquetes (aba própria, fora do feed)
-- Votos são anônimos: a tela mostra só os totais.
-- ============================================================

CREATE TABLE polls (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,

    congregation_id INT UNSIGNED NOT NULL,

    created_by_user_id INT UNSIGNED NOT NULL,

    question VARCHAR(300) NOT NULL,

    description TEXT NULL,

    allow_multiple TINYINT(1) NOT NULL DEFAULT 0,

    -- Quando quem vota vê o resultado
    results_visibility ENUM(
        'ALWAYS',
        'AFTER_VOTE',
        'AFTER_CLOSE'
    ) NOT NULL DEFAULT 'AFTER_VOTE',

    -- Encerramento automático (nulo = só manual)
    closes_at DATETIME(3) NULL,

    -- Encerrada manualmente
    closed_at DATETIME(3) NULL,

    status CHAR(1) NOT NULL DEFAULT 'A',

    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
        ON UPDATE CURRENT_TIMESTAMP(3),

    CONSTRAINT pk_polls
        PRIMARY KEY (id),

    CONSTRAINT fk_polls_congregation
        FOREIGN KEY (congregation_id)
        REFERENCES congregations(id)
        ON DELETE RESTRICT
        ON UPDATE RESTRICT,

    CONSTRAINT fk_polls_created_by
        FOREIGN KEY (created_by_user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT
        ON UPDATE RESTRICT,

    CONSTRAINT chk_polls_status
        CHECK (status IN ('A', 'I')),

    INDEX idx_polls_congregation_status (
        congregation_id,
        status,
        id
    )
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;

CREATE TABLE poll_options (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,

    poll_id INT UNSIGNED NOT NULL,

    option_text VARCHAR(150) NOT NULL,

    position TINYINT UNSIGNED NOT NULL,

    CONSTRAINT pk_poll_options
        PRIMARY KEY (id),

    CONSTRAINT uq_poll_options_position
        UNIQUE (
            poll_id,
            position
        ),

    CONSTRAINT fk_poll_options_poll
        FOREIGN KEY (poll_id)
        REFERENCES polls(id)
        ON DELETE CASCADE
        ON UPDATE RESTRICT
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;

CREATE TABLE poll_votes (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,

    poll_id INT UNSIGNED NOT NULL,

    option_id INT UNSIGNED NOT NULL,

    user_id INT UNSIGNED NOT NULL,

    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    CONSTRAINT pk_poll_votes
        PRIMARY KEY (id),

    -- Um voto por pessoa em cada opção
    CONSTRAINT uq_poll_votes_user_option
        UNIQUE (
            option_id,
            user_id
        ),

    CONSTRAINT fk_poll_votes_poll
        FOREIGN KEY (poll_id)
        REFERENCES polls(id)
        ON DELETE CASCADE
        ON UPDATE RESTRICT,

    CONSTRAINT fk_poll_votes_option
        FOREIGN KEY (option_id)
        REFERENCES poll_options(id)
        ON DELETE CASCADE
        ON UPDATE RESTRICT,

    CONSTRAINT fk_poll_votes_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT
        ON UPDATE RESTRICT,

    INDEX idx_poll_votes_poll_user (
        poll_id,
        user_id
    )
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;
