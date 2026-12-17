-- ============================================================
-- LAMBKIN — Vídeos recomendados (YouTube)
-- Cada congregação tem os seus vídeos e as suas categorias.
-- Ministério, Auxiliar ou Admin cadastram; todos da congregação assistem.
-- ============================================================

CREATE TABLE video_categories (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,

    congregation_id INT UNSIGNED NOT NULL,

    name VARCHAR(60) NOT NULL,

    created_by_user_id INT UNSIGNED NOT NULL,

    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
        ON UPDATE CURRENT_TIMESTAMP(3),

    CONSTRAINT pk_video_categories
        PRIMARY KEY (id),

    -- Sem nomes repetidos na mesma congregação
    CONSTRAINT uq_video_categories_name
        UNIQUE (
            congregation_id,
            name
        ),

    CONSTRAINT fk_video_categories_congregation
        FOREIGN KEY (congregation_id)
        REFERENCES congregations(id)
        ON DELETE RESTRICT
        ON UPDATE RESTRICT,

    CONSTRAINT fk_video_categories_created_by
        FOREIGN KEY (created_by_user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT
        ON UPDATE RESTRICT
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;

CREATE TABLE videos (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,

    congregation_id INT UNSIGNED NOT NULL,

    created_by_user_id INT UNSIGNED NOT NULL,

    -- ID de 11 caracteres do YouTube (a capa e o player saem dele)
    youtube_id VARCHAR(11) NOT NULL,

    title VARCHAR(200) NOT NULL,

    description VARCHAR(500) NULL,

    -- Nome do canal, quando o YouTube informa
    channel_name VARCHAR(150) NULL,

    -- Público: crianças, jovens ou todos
    audience ENUM(
        'CHILDREN',
        'YOUTH',
        'ALL'
    ) NOT NULL DEFAULT 'ALL',

    -- Destaque aparece no topo
    featured TINYINT(1) NOT NULL DEFAULT 0,

    -- Ordem escolhida pela congregação (menor primeiro)
    position INT UNSIGNED NOT NULL DEFAULT 0,

    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
        ON UPDATE CURRENT_TIMESTAMP(3),

    CONSTRAINT pk_videos
        PRIMARY KEY (id),

    -- O mesmo vídeo não entra duas vezes na mesma congregação
    CONSTRAINT uq_videos_congregation_youtube
        UNIQUE (
            congregation_id,
            youtube_id
        ),

    CONSTRAINT fk_videos_congregation
        FOREIGN KEY (congregation_id)
        REFERENCES congregations(id)
        ON DELETE RESTRICT
        ON UPDATE RESTRICT,

    CONSTRAINT fk_videos_created_by
        FOREIGN KEY (created_by_user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT
        ON UPDATE RESTRICT,

    INDEX idx_videos_congregation_order (
        congregation_id,
        featured,
        position,
        id
    )
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;

-- Todo vídeo tem uma ou mais categorias
CREATE TABLE video_category_links (
    video_id INT UNSIGNED NOT NULL,

    category_id INT UNSIGNED NOT NULL,

    CONSTRAINT pk_video_category_links
        PRIMARY KEY (
            video_id,
            category_id
        ),

    CONSTRAINT fk_video_category_links_video
        FOREIGN KEY (video_id)
        REFERENCES videos(id)
        ON DELETE CASCADE
        ON UPDATE RESTRICT,

    CONSTRAINT fk_video_category_links_category
        FOREIGN KEY (category_id)
        REFERENCES video_categories(id)
        ON DELETE CASCADE
        ON UPDATE RESTRICT,

    INDEX idx_video_category_links_category (
        category_id
    )
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;
