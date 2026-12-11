const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/sequelize');

const AcademyProgram = sequelize.define('AcademyProgram', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  title: { type: DataTypes.STRING(220), allowNull: false },
  slug: { type: DataTypes.STRING(180), allowNull: false, unique: true },
  description: { type: DataTypes.TEXT, allowNull: false },
  coverImage: { type: DataTypes.STRING(500), allowNull: true, field: 'cover_image' },
  generalObjectives: { type: DataTypes.JSON, allowNull: true, field: 'general_objectives' },
  estimatedHours: { type: DataTypes.INTEGER, defaultValue: 12, field: 'estimated_hours' },
  academicLevel: {
    type: DataTypes.ENUM('BASICO', 'INTERMEDIO', 'AVANZADO', 'INTEGRAL'),
    defaultValue: 'INTEGRAL',
    field: 'academic_level'
  },
  passingScore: { type: DataTypes.INTEGER, defaultValue: 80, field: 'passing_score' },
  finalExamQuestionCount: { type: DataTypes.INTEGER, defaultValue: 30, field: 'final_exam_question_count' },
  finalExamTimeLimit: { type: DataTypes.INTEGER, defaultValue: 60, field: 'final_exam_time_limit' },
  finalExamMaxAttempts: { type: DataTypes.INTEGER, defaultValue: 3, field: 'final_exam_max_attempts' },
  diplomaTitle: {
    type: DataTypes.STRING(255),
    defaultValue: 'Diploma de Formación en Ciberseguridad y Prevención de Estafas Digitales',
    field: 'diploma_title'
  },
  academicDirector: { type: DataTypes.STRING(150), allowNull: true, field: 'academic_director' },
  status: { type: DataTypes.ENUM('DRAFT', 'PUBLISHED', 'ARCHIVED'), defaultValue: 'DRAFT' },
  createdBy: { type: DataTypes.INTEGER, allowNull: true, field: 'created_by' }
}, {
  tableName: 'academy_programs',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at'
});

const AcademyProgramCourse = sequelize.define('AcademyProgramCourse', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  programId: { type: DataTypes.INTEGER, allowNull: false, field: 'program_id' },
  courseId: { type: DataTypes.INTEGER, allowNull: false, field: 'course_id' },
  isRequired: { type: DataTypes.BOOLEAN, defaultValue: true, field: 'is_required' },
  orderIndex: { type: DataTypes.INTEGER, defaultValue: 1, field: 'order_index' }
}, {
  tableName: 'academy_program_courses',
  timestamps: false
});

const AcademyProgramEnrollment = sequelize.define('AcademyProgramEnrollment', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  userId: { type: DataTypes.INTEGER, allowNull: false, field: 'user_id' },
  programId: { type: DataTypes.INTEGER, allowNull: false, field: 'program_id' },
  status: { type: DataTypes.ENUM('ACTIVE', 'COMPLETED'), defaultValue: 'ACTIVE' },
  progressPercent: { type: DataTypes.INTEGER, defaultValue: 0, field: 'progress_percent' },
  enrolledAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW, field: 'enrolled_at' },
  completedAt: { type: DataTypes.DATE, allowNull: true, field: 'completed_at' }
}, {
  tableName: 'academy_program_enrollments',
  timestamps: false
});

const AcademyDiploma = sequelize.define('AcademyDiploma', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  userId: { type: DataTypes.INTEGER, allowNull: false, field: 'user_id' },
  programId: { type: DataTypes.INTEGER, allowNull: false, field: 'program_id' },
  diplomaCode: { type: DataTypes.STRING(64), allowNull: false, unique: true, field: 'diploma_code' },
  title: { type: DataTypes.STRING(255), allowNull: false },
  studentNameSnapshot: { type: DataTypes.STRING(160), allowNull: false, field: 'student_name_snapshot' },
  programTitleSnapshot: { type: DataTypes.STRING(220), allowNull: false, field: 'program_title_snapshot' },
  hoursSnapshot: { type: DataTypes.INTEGER, defaultValue: 12, field: 'hours_snapshot' },
  requirementsSnapshot: { type: DataTypes.JSON, allowNull: true, field: 'requirements_snapshot' },
  finalExamScore: { type: DataTypes.INTEGER, defaultValue: 0, field: 'final_exam_score' },
  publicNameConsent: { type: DataTypes.BOOLEAN, defaultValue: true, field: 'public_name_consent' },
  issuedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW, field: 'issued_at' },
  revoked: { type: DataTypes.BOOLEAN, defaultValue: false },
  revokedReason: { type: DataTypes.STRING(255), allowNull: true, field: 'revoked_reason' },
  revokedAt: { type: DataTypes.DATE, allowNull: true, field: 'revoked_at' }
}, {
  tableName: 'academy_diplomas',
  timestamps: false
});

module.exports = {
  AcademyProgram,
  AcademyProgramCourse,
  AcademyProgramEnrollment,
  AcademyDiploma
};
