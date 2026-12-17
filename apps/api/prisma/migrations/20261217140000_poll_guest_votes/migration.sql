-- ============================================================
-- LAMBKIN — Enquete com link público
-- Quem não tem conta no Lambkin vota pelo link, informando o nome.
-- O voto aparece como "Nome (fora)".
-- ============================================================

-- Token do link público (nulo = link desligado). Não é segredo forte:
-- quem gerencia precisa copiar o link de novo quando quiser.
ALTER TABLE polls
    ADD COLUMN public_token VARCHAR(43) NULL AFTER closed_at,
    ADD CONSTRAINT uq_polls_public_token UNIQUE (public_token);

CREATE TABLE poll_guest_voters (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,

    poll_id INT UNSIGNED NOT NULL,

    -- Nome como a pessoa escreveu
    voter_name VARCHAR(80) NOT NULL,

    -- Nome sem espaços extras e em minúsculas (um voto por nome)
    voter_key VARCHAR(80) NOT NULL,

    ip_address VARCHAR(45) NULL,

    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    CONSTRAINT pk_poll_guest_voters
        PRIMARY KEY (id),

    CONSTRAINT uq_poll_guest_voters_name
        UNIQUE (
            poll_id,
            voter_key
        ),

    CONSTRAINT fk_poll_guest_voters_poll
        FOREIGN KEY (poll_id)
        REFERENCES polls(id)
        ON DELETE CASCADE
        ON UPDATE RESTRICT
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;

CREATE TABLE poll_guest_votes (
    voter_id INT UNSIGNED NOT NULL,

    option_id INT UNSIGNED NOT NULL,

    CONSTRAINT pk_poll_guest_votes
        PRIMARY KEY (
            voter_id,
            option_id
        ),

    CONSTRAINT fk_poll_guest_votes_voter
        FOREIGN KEY (voter_id)
        REFERENCES poll_guest_voters(id)
        ON DELETE CASCADE
        ON UPDATE RESTRICT,

    CONSTRAINT fk_poll_guest_votes_option
        FOREIGN KEY (option_id)
        REFERENCES poll_options(id)
        ON DELETE CASCADE
        ON UPDATE RESTRICT,

    INDEX idx_poll_guest_votes_option (
        option_id
    )
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;
