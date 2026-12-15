-- ============================================================
-- LAMBKIN — Convite por link
-- O admin gera um link; a pessoa preenche o próprio cadastro; o pedido
-- fica aguardando até o admin aprovar (aí viram pessoa + conta).
-- ============================================================

CREATE TABLE invites (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,

    -- Só o hash do token fica no banco (o link completo aparece uma vez)
    token_hash CHAR(64) NOT NULL,

    congregation_id INT UNSIGNED NOT NULL,

    role ENUM(
        'MINISTRY',
        'ASSISTANT',
        'GUARDIAN',
        'LAMB'
    ) NOT NULL DEFAULT 'GUARDIAN',

    max_uses SMALLINT UNSIGNED NOT NULL DEFAULT 1,

    uses SMALLINT UNSIGNED NOT NULL DEFAULT 0,

    expires_at DATETIME(3) NOT NULL,

    note VARCHAR(150) NULL,

    created_by_user_id INT UNSIGNED NOT NULL,

    status CHAR(1) NOT NULL DEFAULT 'A',

    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    CONSTRAINT pk_invites
        PRIMARY KEY (id),

    CONSTRAINT uq_invites_token_hash
        UNIQUE (token_hash),

    CONSTRAINT fk_invites_congregation
        FOREIGN KEY (congregation_id)
        REFERENCES congregations(id)
        ON DELETE RESTRICT
        ON UPDATE RESTRICT,

    CONSTRAINT fk_invites_created_by
        FOREIGN KEY (created_by_user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT
        ON UPDATE RESTRICT,

    CONSTRAINT chk_invites_status
        CHECK (status IN ('A', 'I')),

    INDEX idx_invites_status_created (
        status,
        created_at
    )
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;

CREATE TABLE invite_requests (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,

    invite_id INT UNSIGNED NOT NULL,

    full_name VARCHAR(180) NOT NULL,

    preferred_name VARCHAR(80) NOT NULL,

    birth_date DATE NOT NULL,

    gender ENUM(
        'MALE',
        'FEMALE'
    ) NOT NULL,

    email VARCHAR(254) NOT NULL,

    whatsapp VARCHAR(20) NULL,

    username VARCHAR(80) NOT NULL,

    password_hash VARCHAR(255) NOT NULL,

    request_status ENUM(
        'PENDING',
        'APPROVED',
        'REJECTED'
    ) NOT NULL DEFAULT 'PENDING',

    decided_by_user_id INT UNSIGNED NULL,

    decided_at DATETIME(3) NULL,

    -- Pessoa criada na aprovação
    person_id INT UNSIGNED NULL,

    ip_address VARCHAR(45) NULL,

    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    CONSTRAINT pk_invite_requests
        PRIMARY KEY (id),

    CONSTRAINT fk_invite_requests_invite
        FOREIGN KEY (invite_id)
        REFERENCES invites(id)
        ON DELETE RESTRICT
        ON UPDATE RESTRICT,

    CONSTRAINT fk_invite_requests_decided_by
        FOREIGN KEY (decided_by_user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT
        ON UPDATE RESTRICT,

    CONSTRAINT fk_invite_requests_person
        FOREIGN KEY (person_id)
        REFERENCES people(id)
        ON DELETE RESTRICT
        ON UPDATE RESTRICT,

    INDEX idx_invite_requests_status (
        request_status,
        created_at
    ),

    INDEX idx_invite_requests_username (
        username
    ),

    INDEX idx_invite_requests_email (
        email
    )
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;
