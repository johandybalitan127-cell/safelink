/**
 * SafeLink AI - Migración No Destructiva: Programas de Formación, Desbloqueo Progresivo y Diplomas PDF
 * - No ejecuta DROP ni TRUNCATE.
 * - Conserva todos los cursos, módulos, lecciones, inscripciones y progreso existentes.
 */

const { sequelize } = require('../config/sequelize');
const { runLmsMigration } = require('./lmsMigration');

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

async function runProgramsMigration() {
  await runLmsMigration();

  // 1. Extensión no destructiva de academy_courses (desbloqueo secuencial)
  await addColumnIfMissing('academy_courses', 'is_sequential', 'TINYINT(1) NOT NULL DEFAULT 1');

  // 2. Extensión no destructiva de academy_assessments (evaluación final de programa + orden aleatorio)
  await addColumnIfMissing('academy_assessments', 'program_id', 'INT NULL');
  await addColumnIfMissing('academy_assessments', 'is_final_exam', 'TINYINT(1) NOT NULL DEFAULT 0');
  await addColumnIfMissing('academy_assessments', 'randomize_questions', 'TINYINT(1) NOT NULL DEFAULT 0');

  // 3. Tabla academy_programs
  await sequelize.query(`
    CREATE TABLE IF NOT EXISTS academy_programs (
      id INT AUTO_INCREMENT PRIMARY KEY,
      title VARCHAR(220) NOT NULL,
      slug VARCHAR(180) NOT NULL UNIQUE,
      description TEXT NOT NULL,
      cover_image VARCHAR(500) NULL,
      general_objectives JSON NULL,
      estimated_hours INT NOT NULL DEFAULT 12,
      academic_level ENUM('BASICO', 'INTERMEDIO', 'AVANZADO', 'INTEGRAL') NOT NULL DEFAULT 'INTEGRAL',
      passing_score INT NOT NULL DEFAULT 80,
      final_exam_question_count INT NOT NULL DEFAULT 30,
      final_exam_time_limit INT NOT NULL DEFAULT 60,
      final_exam_max_attempts INT NOT NULL DEFAULT 3,
      diploma_title VARCHAR(255) NOT NULL DEFAULT 'Diploma de Formación en Ciberseguridad y Prevención de Estafas Digitales',
      academic_director VARCHAR(150) NULL,
      status ENUM('DRAFT', 'PUBLISHED', 'ARCHIVED') NOT NULL DEFAULT 'DRAFT',
      created_by INT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_programs_status (status),
      CONSTRAINT fk_programs_creator FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  // 4. Tabla puente academy_program_courses
  await sequelize.query(`
    CREATE TABLE IF NOT EXISTS academy_program_courses (
      id INT AUTO_INCREMENT PRIMARY KEY,
      program_id INT NOT NULL,
      course_id INT NOT NULL,
      is_required TINYINT(1) NOT NULL DEFAULT 1,
      order_index INT NOT NULL DEFAULT 1,
      UNIQUE KEY uq_program_course (program_id, course_id),
      CONSTRAINT fk_pc_program FOREIGN KEY (program_id) REFERENCES academy_programs(id) ON DELETE CASCADE,
      CONSTRAINT fk_pc_course FOREIGN KEY (course_id) REFERENCES academy_courses(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  // 5. Inscripciones a programas
  await sequelize.query(`
    CREATE TABLE IF NOT EXISTS academy_program_enrollments (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      program_id INT NOT NULL,
      status ENUM('ACTIVE', 'COMPLETED') NOT NULL DEFAULT 'ACTIVE',
      progress_percent INT NOT NULL DEFAULT 0,
      enrolled_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      completed_at DATETIME NULL,
      UNIQUE KEY uq_prog_enroll_user (user_id, program_id),
      CONSTRAINT fk_pe_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      CONSTRAINT fk_pe_program FOREIGN KEY (program_id) REFERENCES academy_programs(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  // 6. Diplomas finales (con snapshot de requisitos para no invalidar diplomas ya obtenidos)
  await sequelize.query(`
    CREATE TABLE IF NOT EXISTS academy_diplomas (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      program_id INT NOT NULL,
      diploma_code VARCHAR(64) NOT NULL UNIQUE,
      title VARCHAR(255) NOT NULL,
      student_name_snapshot VARCHAR(160) NOT NULL,
      program_title_snapshot VARCHAR(220) NOT NULL,
      hours_snapshot INT NOT NULL DEFAULT 12,
      requirements_snapshot JSON NULL,
      final_exam_score INT NOT NULL DEFAULT 0,
      public_name_consent TINYINT(1) NOT NULL DEFAULT 1,
      issued_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      revoked TINYINT(1) NOT NULL DEFAULT 0,
      revoked_reason VARCHAR(255) NULL,
      revoked_at DATETIME NULL,
      UNIQUE KEY uq_diploma_user_program (user_id, program_id),
      CONSTRAINT fk_dip_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      CONSTRAINT fk_dip_program FOREIGN KEY (program_id) REFERENCES academy_programs(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  return true;
}

if (require.main === module) {
  require('dotenv').config();
  runProgramsMigration()
    .then(() => {
      console.log('[Programs Migration] Tablas de Programas y Diplomas creadas/verificadas sin pérdida de datos.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('[Programs Migration] Error:', err.message);
      process.exit(1);
    });
}

module.exports = { runProgramsMigration };
