/**
 * SafeLink AI - Migración No Destructiva del Sistema LMS (Academia Segura)
 * - No ejecuta DROP ni TRUNCATE.
 * - Conserva todos los registros existentes en academy_modules, academy_lessons y user_progress.
 * - Crea las tablas nuevas con CREATE TABLE IF NOT EXISTS y agrega columnas faltantes de forma idempotente.
 */

const { sequelize } = require('../config/sequelize');

async function addColumnIfMissing(tableName, columnName, columnDef) {
  const [rows] = await sequelize.query(
    `SELECT COUNT(*) AS cnt FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = :tableName AND COLUMN_NAME = :columnName`,
    { replacements: { tableName, columnName } }
  );
  if (Number(rows[0]?.cnt || 0) === 0) {
    await sequelize.query(`ALTER TABLE \`${tableName}\` ADD COLUMN \`${columnName}\` ${columnDef}`);
  }
}

async function runLmsMigration() {
  // 1. Tabla academy_courses
  await sequelize.query(`
    CREATE TABLE IF NOT EXISTS academy_courses (
      id INT AUTO_INCREMENT PRIMARY KEY,
      title VARCHAR(200) NOT NULL,
      slug VARCHAR(180) NOT NULL UNIQUE,
      short_description VARCHAR(500) NOT NULL,
      full_description TEXT NULL,
      cover_image VARCHAR(500) NULL,
      category VARCHAR(100) NOT NULL DEFAULT 'Prevención Digital',
      difficulty ENUM('BASICO', 'INTERMEDIO', 'AVANZADO') NOT NULL DEFAULT 'BASICO',
      estimated_duration VARCHAR(60) DEFAULT '30 min',
      learning_objectives JSON NULL,
      prerequisites TEXT NULL,
      instructor VARCHAR(150) DEFAULT 'Equipo SafeLink AI Costa Rica',
      status ENUM('DRAFT', 'PUBLISHED', 'ARCHIVED') NOT NULL DEFAULT 'DRAFT',
      order_index INT NOT NULL DEFAULT 1,
      is_featured TINYINT(1) NOT NULL DEFAULT 0,
      published_at DATETIME NULL,
      certificate_enabled TINYINT(1) NOT NULL DEFAULT 1,
      certificate_title VARCHAR(200) NULL,
      min_passing_score INT NOT NULL DEFAULT 70,
      created_by INT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_courses_status (status),
      INDEX idx_courses_category (category),
      CONSTRAINT fk_courses_creator FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  // 2. Extensión no destructiva de academy_modules
  await addColumnIfMissing('academy_modules', 'course_id', 'INT NULL');
  await addColumnIfMissing('academy_modules', 'duration_minutes', 'INT NOT NULL DEFAULT 15');
  await addColumnIfMissing('academy_modules', 'objectives', 'TEXT NULL');
  await addColumnIfMissing('academy_modules', 'status', "ENUM('DRAFT', 'PUBLISHED', 'ARCHIVED') NOT NULL DEFAULT 'PUBLISHED'");

  // 3. Extensión no destructiva de academy_lessons
  await addColumnIfMissing('academy_lessons', 'description', 'VARCHAR(500) NULL');
  await addColumnIfMissing(
    'academy_lessons',
    'content_type',
    "ENUM('TEXT','VIDEO','IMAGE','INFOGRAPHIC','PDF','RESOURCE','ACTIVITY','ASSESSMENT','CASE_STUDY','LINK') NOT NULL DEFAULT 'TEXT'"
  );
  await addColumnIfMissing('academy_lessons', 'video_url', 'VARCHAR(500) NULL');
  await addColumnIfMissing('academy_lessons', 'resource_url', 'VARCHAR(500) NULL');
  await addColumnIfMissing('academy_lessons', 'status', "ENUM('DRAFT', 'PUBLISHED', 'ARCHIVED') NOT NULL DEFAULT 'PUBLISHED'");
  await addColumnIfMissing('academy_lessons', 'is_required', 'TINYINT(1) NOT NULL DEFAULT 1');

  // 4. Tabla academy_enrollments
  await sequelize.query(`
    CREATE TABLE IF NOT EXISTS academy_enrollments (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      course_id INT NOT NULL,
      status ENUM('ACTIVE', 'COMPLETED') NOT NULL DEFAULT 'ACTIVE',
      progress_percent INT NOT NULL DEFAULT 0,
      enrolled_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      completed_at DATETIME NULL,
      last_activity_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY uq_enrollment_user_course (user_id, course_id),
      INDEX idx_enrollments_course (course_id),
      CONSTRAINT fk_enroll_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      CONSTRAINT fk_enroll_course FOREIGN KEY (course_id) REFERENCES academy_courses(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  // 5. Tabla academy_assessments
  await sequelize.query(`
    CREATE TABLE IF NOT EXISTS academy_assessments (
      id INT AUTO_INCREMENT PRIMARY KEY,
      course_id INT NOT NULL,
      module_id INT NULL,
      title VARCHAR(200) NOT NULL,
      description TEXT NULL,
      passing_score INT NOT NULL DEFAULT 70,
      max_attempts INT NOT NULL DEFAULT 3,
      time_limit_minutes INT NULL,
      status ENUM('DRAFT', 'PUBLISHED', 'ARCHIVED') NOT NULL DEFAULT 'PUBLISHED',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_assessments_course (course_id),
      CONSTRAINT fk_assess_course FOREIGN KEY (course_id) REFERENCES academy_courses(id) ON DELETE CASCADE,
      CONSTRAINT fk_assess_module FOREIGN KEY (module_id) REFERENCES academy_modules(id) ON DELETE SET NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  // 6. Tabla academy_questions
  await sequelize.query(`
    CREATE TABLE IF NOT EXISTS academy_questions (
      id INT AUTO_INCREMENT PRIMARY KEY,
      assessment_id INT NOT NULL,
      question_text TEXT NOT NULL,
      question_type ENUM('SINGLE_CHOICE', 'MULTIPLE_CHOICE', 'TRUE_FALSE', 'CASE_STUDY') NOT NULL DEFAULT 'SINGLE_CHOICE',
      points INT NOT NULL DEFAULT 10,
      explanation TEXT NULL,
      order_index INT NOT NULL DEFAULT 1,
      INDEX idx_questions_assessment (assessment_id),
      CONSTRAINT fk_q_assessment FOREIGN KEY (assessment_id) REFERENCES academy_assessments(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  // 7. Tabla academy_question_options
  await sequelize.query(`
    CREATE TABLE IF NOT EXISTS academy_question_options (
      id INT AUTO_INCREMENT PRIMARY KEY,
      question_id INT NOT NULL,
      option_text VARCHAR(500) NOT NULL,
      is_correct TINYINT(1) NOT NULL DEFAULT 0,
      order_index INT NOT NULL DEFAULT 1,
      INDEX idx_options_question (question_id),
      CONSTRAINT fk_opt_question FOREIGN KEY (question_id) REFERENCES academy_questions(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  // 8. Tabla academy_attempts
  await sequelize.query(`
    CREATE TABLE IF NOT EXISTS academy_attempts (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      assessment_id INT NOT NULL,
      score INT NOT NULL DEFAULT 0,
      max_score INT NOT NULL DEFAULT 0,
      percentage INT NOT NULL DEFAULT 0,
      passed TINYINT(1) NOT NULL DEFAULT 0,
      answers_json JSON NULL,
      attempt_number INT NOT NULL DEFAULT 1,
      submitted_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_attempts_user_assess (user_id, assessment_id),
      CONSTRAINT fk_att_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      CONSTRAINT fk_att_assessment FOREIGN KEY (assessment_id) REFERENCES academy_assessments(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  // 9. Tabla academy_certificates
  await sequelize.query(`
    CREATE TABLE IF NOT EXISTS academy_certificates (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      course_id INT NOT NULL,
      certificate_code VARCHAR(64) NOT NULL UNIQUE,
      title VARCHAR(220) NOT NULL,
      issued_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      revoked TINYINT(1) NOT NULL DEFAULT 0,
      revoked_reason VARCHAR(255) NULL,
      revoked_at DATETIME NULL,
      UNIQUE KEY uq_cert_user_course (user_id, course_id),
      CONSTRAINT fk_cert_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      CONSTRAINT fk_cert_course FOREIGN KEY (course_id) REFERENCES academy_courses(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  return true;
}

if (require.main === module) {
  require('dotenv').config();
  runLmsMigration()
    .then(() => {
      console.log('[LMS Migration] Tablas y columnas LMS verificadas/creadas sin pérdida de datos.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('[LMS Migration] Error:', err.message);
      process.exit(1);
    });
}

module.exports = { runLmsMigration };
