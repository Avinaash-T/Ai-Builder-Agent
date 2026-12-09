CREATE DATABASE IF NOT EXISTS build_knot
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE build_knot;

-- A. Customers
CREATE TABLE IF NOT EXISTS customers (
  customer_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(255) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  phone VARCHAR(20) NULL,
  city VARCHAR(100) NULL,
  state VARCHAR(100) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT uq_customers_email UNIQUE (email),
  INDEX idx_customers_city_state (city, state)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- B. Projects
CREATE TABLE IF NOT EXISTS projects (
  project_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  customer_id INT UNSIGNED NOT NULL,
  project_name VARCHAR(150) NOT NULL,
  plot_area DECIMAL(10, 2) NULL,
  builtup_area DECIMAL(10, 2) NULL,
  budget DECIMAL(14, 2) NOT NULL,
  planning_focus ENUM('Interior', 'Exterior', 'Both') NOT NULL DEFAULT 'Interior',
  floors TINYINT UNSIGNED NOT NULL DEFAULT 1,
  bedrooms TINYINT UNSIGNED NULL,
  bathrooms TINYINT UNSIGNED NULL,
  parking BOOLEAN NOT NULL DEFAULT FALSE,
  garden BOOLEAN NOT NULL DEFAULT FALSE,
  location VARCHAR(200) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_projects_customer
    FOREIGN KEY (customer_id) REFERENCES customers (customer_id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT chk_projects_areas CHECK (
    (plot_area IS NULL OR plot_area > 0) AND
    (builtup_area IS NULL OR builtup_area > 0) AND
    budget >= 0
  ),
  INDEX idx_projects_customer_created (customer_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- C. AI Recommendations
CREATE TABLE IF NOT EXISTS ai_recommendations (
  recommendation_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  project_id INT UNSIGNED NOT NULL,
  customer_id INT UNSIGNED NOT NULL,
  design_style VARCHAR(120) NULL,
  floor_plan TEXT NULL,
  interior_suggestions TEXT NULL,
  exterior_suggestions TEXT NULL,
  material_suggestions TEXT NULL,
  estimated_cost DECIMAL(14, 2) NULL,
  ai_response JSON NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_ai_recommendations_project
    FOREIGN KEY (project_id) REFERENCES projects (project_id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_ai_recommendations_customer
    FOREIGN KEY (customer_id) REFERENCES customers (customer_id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  INDEX idx_ai_rec_project_created (project_id, created_at),
  INDEX idx_ai_rec_customer_created (customer_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- D. Cost Estimates
CREATE TABLE IF NOT EXISTS cost_estimates (
  estimate_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  project_id INT UNSIGNED NOT NULL,
  customer_id INT UNSIGNED NOT NULL,
  material_cost DECIMAL(14, 2) NOT NULL DEFAULT 0.00,
  labour_cost DECIMAL(14, 2) NOT NULL DEFAULT 0.00,
  interior_cost DECIMAL(14, 2) NOT NULL DEFAULT 0.00,
  electrical_cost DECIMAL(14, 2) NOT NULL DEFAULT 0.00,
  plumbing_cost DECIMAL(14, 2) NOT NULL DEFAULT 0.00,
  other_cost DECIMAL(14, 2) NOT NULL DEFAULT 0.00,
  total_cost DECIMAL(14, 2) NOT NULL DEFAULT 0.00,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_cost_estimates_project
    FOREIGN KEY (project_id) REFERENCES projects (project_id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_cost_estimates_customer
    FOREIGN KEY (customer_id) REFERENCES customers (customer_id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  INDEX idx_cost_est_project_created (project_id, created_at),
  INDEX idx_cost_est_customer_created (customer_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- E. Chat History
CREATE TABLE IF NOT EXISTS chat_history (
  chat_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  customer_id INT UNSIGNED NOT NULL,
  project_id INT UNSIGNED NULL,
  user_message TEXT NOT NULL,
  ai_response TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_chat_history_customer
    FOREIGN KEY (customer_id) REFERENCES customers (customer_id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_chat_history_project
    FOREIGN KEY (project_id) REFERENCES projects (project_id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  INDEX idx_chat_customer_created (customer_id, created_at),
  INDEX idx_chat_project_created (project_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- F. Saved Designs
CREATE TABLE IF NOT EXISTS saved_designs (
  saved_design_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  customer_id INT UNSIGNED NOT NULL,
  recommendation_id INT UNSIGNED NOT NULL,
  saved_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_saved_designs_customer
    FOREIGN KEY (customer_id) REFERENCES customers (customer_id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_saved_designs_recommendation
    FOREIGN KEY (recommendation_id) REFERENCES ai_recommendations (recommendation_id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT uq_saved_design_customer_rec UNIQUE (customer_id, recommendation_id),
  INDEX idx_saved_designs_customer_saved (customer_id, saved_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- G. Builders
CREATE TABLE IF NOT EXISTS builders (
  builder_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  builder_name VARCHAR(120) NOT NULL,
  company_name VARCHAR(150) NOT NULL,
  email VARCHAR(255) NOT NULL,
  phone VARCHAR(20) NULL,
  city VARCHAR(100) NOT NULL,
  state VARCHAR(100) NOT NULL,
  experience TINYINT UNSIGNED NOT NULL DEFAULT 0,
  description TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_builders_email UNIQUE (email),
  INDEX idx_builders_city_state (city, state)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- H. Saved Builders
CREATE TABLE IF NOT EXISTS saved_builders (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  customer_id INT UNSIGNED NOT NULL,
  builder_id INT UNSIGNED NOT NULL,
  saved_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_saved_builders_customer
    FOREIGN KEY (customer_id) REFERENCES customers (customer_id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_saved_builders_builder
    FOREIGN KEY (builder_id) REFERENCES builders (builder_id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT uq_saved_builder_customer UNIQUE (customer_id, builder_id),
  INDEX idx_saved_builders_customer_saved (customer_id, saved_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- I. Builder Enquiries
CREATE TABLE IF NOT EXISTS builder_enquiries (
  enquiry_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  customer_id INT UNSIGNED NOT NULL,
  builder_id INT UNSIGNED NOT NULL,
  project_id INT UNSIGNED NULL,
  message TEXT NOT NULL,
  status ENUM('pending', 'reviewed', 'responded', 'closed') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_enquiries_customer
    FOREIGN KEY (customer_id) REFERENCES customers (customer_id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_enquiries_builder
    FOREIGN KEY (builder_id) REFERENCES builders (builder_id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_enquiries_project
    FOREIGN KEY (project_id) REFERENCES projects (project_id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  INDEX idx_enquiries_customer_created (customer_id, created_at),
  INDEX idx_enquiries_builder_status (builder_id, status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- J. Feedback
CREATE TABLE IF NOT EXISTS feedback (
  feedback_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  customer_id INT UNSIGNED NOT NULL,
  rating TINYINT UNSIGNED NOT NULL,
  comments TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_feedback_customer
    FOREIGN KEY (customer_id) REFERENCES customers (customer_id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT chk_feedback_rating CHECK (rating BETWEEN 1 AND 5),
  INDEX idx_feedback_customer_created (customer_id, created_at),
  INDEX idx_feedback_rating (rating)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
