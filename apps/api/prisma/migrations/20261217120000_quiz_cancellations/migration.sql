-- ============================================================
-- LAMBKIN — Quiz cancelado
-- Quem sai da tela, troca de aba ou desiste no meio do quiz perde a
-- tentativa. Fica registrado aqui (conta no limite de tentativas,
-- mas não entra no ranking).
-- ============================================================

CREATE TABLE quiz_cancellations (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,

    quiz_id INT UNSIGNED NOT NULL,

    user_id INT UNSIGNED NOT NULL,

    reason ENUM(
        'LEFT_PAGE',
        'TAB_HIDDEN',
        'GAVE_UP'
    ) NOT NULL,

    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    CONSTRAINT pk_quiz_cancellations
        PRIMARY KEY (id),

    CONSTRAINT fk_quiz_cancellations_quiz
        FOREIGN KEY (quiz_id)
        REFERENCES quizzes(id)
        ON DELETE CASCADE
        ON UPDATE RESTRICT,

    CONSTRAINT fk_quiz_cancellations_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT
        ON UPDATE RESTRICT,

    INDEX idx_quiz_cancellations_quiz_user (
        quiz_id,
        user_id
    )
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;
