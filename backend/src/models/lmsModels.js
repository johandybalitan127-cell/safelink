const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/sequelize');

const AcademyCourse = sequelize.define('AcademyCourse', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  title: { type: DataTypes.STRING(200), allowNull: false },
  slug: { type: DataTypes.STRING(180), allowNull: false, unique: true },
  shortDescription: { type: DataTypes.STRING(500), allowNull: false, field: 'short_description' },
  fullDescription: { type: DataTypes.TEXT, allowNull: true, field: 'full_description' },
  coverImage: { type: DataTypes.STRING(500), allowNull: true, field: 'cover_image' },
  category: { type: DataTypes.STRING(100), defaultValue: 'Prevención Digital' },
  difficulty: { type: DataTypes.ENUM('BASICO', 'INTERMEDIO', 'AVANZADO'), defaultValue: 'BASICO' },
  estimatedDuration: { type: DataTypes.STRING(60), defaultValue: '30 min', field: 'estimated_duration' },
  learningObjectives: { type: DataTypes.JSON, allowNull: true, field: 'learning_objectives' },
  prerequisites: { type: DataTypes.TEXT, allowNull: true },
  instructor: { type: DataTypes.STRING(150), defaultValue: 'Equipo SafeLink AI Costa Rica' },
  status: { type: DataTypes.ENUM('DRAFT', 'PUBLISHED', 'ARCHIVED'), defaultValue: 'DRAFT' },
  orderIndex: { type: DataTypes.INTEGER, defaultValue: 1, field: 'order_index' },
  isFeatured: { type: DataTypes.BOOLEAN, defaultValue: false, field: 'is_featured' },
  publishedAt: { type: DataTypes.DATE, allowNull: true, field: 'published_at' },
  certificateEnabled: { type: DataTypes.BOOLEAN, defaultValue: true, field: 'certificate_enabled' },
  certificateTitle: { type: DataTypes.STRING(200), allowNull: true, field: 'certificate_title' },
  minPassingScore: { type: DataTypes.INTEGER, defaultValue: 80, field: 'min_passing_score' },
  isSequential: { type: DataTypes.BOOLEAN, defaultValue: true, field: 'is_sequential' },
  createdBy: { type: DataTypes.INTEGER, allowNull: true, field: 'created_by' }
}, {
  tableName: 'academy_courses',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at'
});

const AcademyEnrollment = sequelize.define('AcademyEnrollment', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  userId: { type: DataTypes.INTEGER, allowNull: false, field: 'user_id' },
  courseId: { type: DataTypes.INTEGER, allowNull: false, field: 'course_id' },
  status: { type: DataTypes.ENUM('ACTIVE', 'COMPLETED'), defaultValue: 'ACTIVE' },
  progressPercent: { type: DataTypes.INTEGER, defaultValue: 0, field: 'progress_percent' },
  enrolledAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW, field: 'enrolled_at' },
  completedAt: { type: DataTypes.DATE, allowNull: true, field: 'completed_at' },
  lastActivityAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW, field: 'last_activity_at' }
}, {
  tableName: 'academy_enrollments',
  timestamps: false
});

const AcademyAssessment = sequelize.define('AcademyAssessment', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  courseId: { type: DataTypes.INTEGER, allowNull: false, field: 'course_id' },
  moduleId: { type: DataTypes.INTEGER, allowNull: true, field: 'module_id' },
  programId: { type: DataTypes.INTEGER, allowNull: true, field: 'program_id' },
  isFinalExam: { type: DataTypes.BOOLEAN, defaultValue: false, field: 'is_final_exam' },
  randomizeQuestions: { type: DataTypes.BOOLEAN, defaultValue: false, field: 'randomize_questions' },
  title: { type: DataTypes.STRING(200), allowNull: false },
  description: { type: DataTypes.TEXT, allowNull: true },
  passingScore: { type: DataTypes.INTEGER, defaultValue: 80, field: 'passing_score' },
  maxAttempts: { type: DataTypes.INTEGER, defaultValue: 3, field: 'max_attempts' },
  timeLimitMinutes: { type: DataTypes.INTEGER, allowNull: true, field: 'time_limit_minutes' },
  status: { type: DataTypes.ENUM('DRAFT', 'PUBLISHED', 'ARCHIVED'), defaultValue: 'PUBLISHED' }
}, {
  tableName: 'academy_assessments',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at'
});

const AcademyQuestion = sequelize.define('AcademyQuestion', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  assessmentId: { type: DataTypes.INTEGER, allowNull: false, field: 'assessment_id' },
  questionText: { type: DataTypes.TEXT, allowNull: false, field: 'question_text' },
  questionType: {
    type: DataTypes.ENUM('SINGLE_CHOICE', 'MULTIPLE_CHOICE', 'TRUE_FALSE', 'CASE_STUDY'),
    defaultValue: 'SINGLE_CHOICE',
    field: 'question_type'
  },
  points: { type: DataTypes.INTEGER, defaultValue: 10 },
  explanation: { type: DataTypes.TEXT, allowNull: true },
  orderIndex: { type: DataTypes.INTEGER, defaultValue: 1, field: 'order_index' }
}, {
  tableName: 'academy_questions',
  timestamps: false
});

const AcademyQuestionOption = sequelize.define('AcademyQuestionOption', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  questionId: { type: DataTypes.INTEGER, allowNull: false, field: 'question_id' },
  optionText: { type: DataTypes.STRING(500), allowNull: false, field: 'option_text' },
  isCorrect: { type: DataTypes.BOOLEAN, defaultValue: false, field: 'is_correct' },
  orderIndex: { type: DataTypes.INTEGER, defaultValue: 1, field: 'order_index' }
}, {
  tableName: 'academy_question_options',
  timestamps: false
});

const AcademyAttempt = sequelize.define('AcademyAttempt', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  userId: { type: DataTypes.INTEGER, allowNull: false, field: 'user_id' },
  assessmentId: { type: DataTypes.INTEGER, allowNull: false, field: 'assessment_id' },
  score: { type: DataTypes.INTEGER, defaultValue: 0 },
  maxScore: { type: DataTypes.INTEGER, defaultValue: 0, field: 'max_score' },
  percentage: { type: DataTypes.INTEGER, defaultValue: 0 },
  passed: { type: DataTypes.BOOLEAN, defaultValue: false },
  answersJson: { type: DataTypes.JSON, allowNull: true, field: 'answers_json' },
  attemptNumber: { type: DataTypes.INTEGER, defaultValue: 1, field: 'attempt_number' },
  submittedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW, field: 'submitted_at' }
}, {
  tableName: 'academy_attempts',
  timestamps: false
});

const AcademyCertificate = sequelize.define('AcademyCertificate', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  userId: { type: DataTypes.INTEGER, allowNull: false, field: 'user_id' },
  courseId: { type: DataTypes.INTEGER, allowNull: false, field: 'course_id' },
  certificateCode: { type: DataTypes.STRING(64), allowNull: false, unique: true, field: 'certificate_code' },
  title: { type: DataTypes.STRING(220), allowNull: false },
  issuedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW, field: 'issued_at' },
  revoked: { type: DataTypes.BOOLEAN, defaultValue: false },
  revokedReason: { type: DataTypes.STRING(255), allowNull: true, field: 'revoked_reason' },
  revokedAt: { type: DataTypes.DATE, allowNull: true, field: 'revoked_at' }
}, {
  tableName: 'academy_certificates',
  timestamps: false
});

module.exports = {
  AcademyCourse,
  AcademyEnrollment,
  AcademyAssessment,
  AcademyQuestion,
  AcademyQuestionOption,
  AcademyAttempt,
  AcademyCertificate
};
