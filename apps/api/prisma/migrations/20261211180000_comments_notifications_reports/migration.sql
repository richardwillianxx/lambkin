-- ============================================================
-- LAMBKIN — Comentários, notificações e denúncias (moderação)
-- ============================================================

-- ------------------------------------------------------------
-- Comentários nas publicações
-- status: A = visível, I = apagado pelo autor/admin ou ocultado
-- pela moderação (moderated_at preenchido)
-- ------------------------------------------------------------
CREATE TABLE post_comments (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,

    post_id INT UNSIGNED NOT NULL,

    user_id INT UNSIGNED NOT NULL,

    body VARCHAR(1000) NOT NULL,

    status CHAR(1) NOT NULL DEFAULT 'A',

    moderated_at DATETIME(3) NULL,

    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
        ON UPDATE CURRENT_TIMESTAMP(3),

    CONSTRAINT pk_post_comments
        PRIMARY KEY (id),

    CONSTRAINT fk_post_comments_post
        FOREIGN KEY (post_id)
        REFERENCES posts(id)
        ON DELETE RESTRICT
        ON UPDATE RESTRICT,

    CONSTRAINT fk_post_comments_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT
        ON UPDATE RESTRICT,

    CONSTRAINT chk_post_comments_status
        CHECK (status IN ('A', 'I')),

    INDEX idx_post_comments_post_status (
        post_id,
        status,
        id
    ),

    INDEX idx_post_comments_user (
        user_id,
        status
    )
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;

-- Publicação ocultada pela moderação (status vira I e isto é preenchido)
ALTER TABLE posts
    ADD COLUMN moderated_at DATETIME(3) NULL AFTER status;

-- ------------------------------------------------------------
-- Notificações (sininho)
-- ------------------------------------------------------------
CREATE TABLE notifications (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,

    -- Quem recebe
    user_id INT UNSIGNED NOT NULL,

    -- Quem causou (pode ser nulo: avisos do sistema)
    actor_user_id INT UNSIGNED NULL,

    type VARCHAR(40) NOT NULL,

    entity_type VARCHAR(40) NULL,

    entity_id INT UNSIGNED NULL,

    -- Texto pronto para exibir (ex.: trecho do comentário, título do quiz)
    preview VARCHAR(200) NULL,

    read_at DATETIME(3) NULL,

    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    CONSTRAINT pk_notifications
        PRIMARY KEY (id),

    CONSTRAINT fk_notifications_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT
        ON UPDATE RESTRICT,

    CONSTRAINT fk_notifications_actor
        FOREIGN KEY (actor_user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT
        ON UPDATE RESTRICT,

    INDEX idx_notifications_user_id (
        user_id,
        id
    ),

    INDEX idx_notifications_user_unread (
        user_id,
        read_at
    ),

    INDEX idx_notifications_dedupe (
        user_id,
        type,
        entity_type,
        entity_id,
        actor_user_id
    )
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Denúncias de publicações e comentários
-- ------------------------------------------------------------
CREATE TABLE content_reports (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,

    reporter_user_id INT UNSIGNED NOT NULL,

    target_type ENUM(
        'POST',
        'COMMENT'
    ) NOT NULL,

    target_id INT UNSIGNED NOT NULL,

    reason ENUM(
        'OFFENSIVE',
        'INAPPROPRIATE',
        'SPAM',
        'PRIVACY',
        'OTHER'
    ) NOT NULL,

    details VARCHAR(500) NULL,

    report_status ENUM(
        'PENDING',
        'HIDDEN',
        'KEPT'
    ) NOT NULL DEFAULT 'PENDING',

    resolved_by_user_id INT UNSIGNED NULL,

    resolved_at DATETIME(3) NULL,

    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    CONSTRAINT pk_content_reports
        PRIMARY KEY (id),

    -- Uma denúncia por pessoa por conteúdo
    CONSTRAINT uq_content_reports_reporter_target
        UNIQUE (
            reporter_user_id,
            target_type,
            target_id
        ),

    CONSTRAINT fk_content_reports_reporter
        FOREIGN KEY (reporter_user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT
        ON UPDATE RESTRICT,

    CONSTRAINT fk_content_reports_resolved_by
        FOREIGN KEY (resolved_by_user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT
        ON UPDATE RESTRICT,

    INDEX idx_content_reports_status (
        report_status,
        created_at
    ),

    INDEX idx_content_reports_target (
        target_type,
        target_id,
        report_status
    )
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;
