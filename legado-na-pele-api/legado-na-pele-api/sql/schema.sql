-- Legado na Pele — schema MySQL 8 / MariaDB 10.5+
-- O banco precisa existir antes:
--   CREATE DATABASE legado_na_pele CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS portfolio_items (
  id          CHAR(36)     NOT NULL,
  title       VARCHAR(120) NOT NULL,
  category    ENUM('lettering','realismo','boldline','cicatrizadas') NOT NULL,
  image_path  VARCHAR(255) NOT NULL,
  created_at  DATETIME     NOT NULL,
  PRIMARY KEY (id),
  KEY idx_portfolio_category_created (category, created_at),
  KEY idx_portfolio_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS quotes (
  id           CHAR(36)     NOT NULL,
  name         VARCHAR(100) NOT NULL,
  whatsapp     VARCHAR(30)  NOT NULL,
  style        VARCHAR(40)  NOT NULL,
  body_part    VARCHAR(40)  NOT NULL,
  size         VARCHAR(60)  NOT NULL,
  description  TEXT         NOT NULL,
  status       ENUM('novo','respondido','fechado') NOT NULL DEFAULT 'novo',
  created_at   DATETIME     NOT NULL,
  PRIMARY KEY (id),
  KEY idx_quotes_status_created (status, created_at),
  KEY idx_quotes_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS quote_references (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  quote_id    CHAR(36)     NOT NULL,
  image_path  VARCHAR(255) NOT NULL,
  PRIMARY KEY (id),
  KEY idx_refs_quote (quote_id),
  CONSTRAINT fk_refs_quote FOREIGN KEY (quote_id) REFERENCES quotes (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
