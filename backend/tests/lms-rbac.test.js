/**
 * SafeLink AI - Prueba Funcional End-to-End (21 pasos) de Separación RBAC y LMS Academia Segura
 * Ejecuta persistencia real contra MySQL + Sequelize (sin mocks de base de datos).
 */

const request = require('supertest');
const app = require('../src/server');
const { runLmsMigration } = require('../src/database/lmsMigration');

describe('SafeLink AI - Flujo Completo RBAC + LMS Academia Segura (MySQL Real)', () => {
  let adminToken = '';
  let userToken = '';
  let courseId = null;
  const lessonIds = [];
  let assessmentId = null;
  let correctOptionId = null;
  let certificateId = null;
  let certificateCode = null;

  beforeAll(async () => {
    await runLmsMigration();

    // 1. Iniciar sesión como administrador
    const adminLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@safelink.cr', password: 'SafeLink2026!' });
    expect(adminLogin.status).toBe(200);
    expect(adminLogin.body.user.role).toBe('ROLE_ADMIN');
    adminToken = adminLogin.body.token;

    // Iniciar sesión como usuario normal
    const userLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'mariana@safelink.cr', password: 'SafeLink2026!' });
    expect(userLogin.status).toBe(200);
    expect(userLogin.body.user.role).toBe('ROLE_USER');
    userToken = userLogin.body.token;
  }, 20000);

  test('RBAC: Usuario normal recibe 403 al intentar acceder a endpoints administrativos LMS', async () => {
    const res = await request(app)
      .get('/api/admin/academy/courses')
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(403);
  });

  test('Flujo completo 21 pasos: Admin crea curso/módulos/lecciones/video/evaluación -> Borrador protegido -> Publica -> Usuario completa y obtiene certificado', async () => {
    // 2. Crear curso en borrador
    const createCourse = await request(app)
      .post('/api/admin/academy/courses')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Prevención de estafas digitales en Costa Rica',
        shortDescription: 'Aprende a identificar phishing, comprobantes falsos de SINPE Móvil y mensajes fraudulentos.',
        category: 'Ciberseguridad Ciudadana',
        difficulty: 'BASICO',
        estimatedDuration: '45 min',
        status: 'DRAFT',
        certificateEnabled: true,
        minPassingScore: 70
      });
    expect(createCourse.status).toBe(201);
    courseId = createCourse.body.data.id;
    expect(createCourse.body.data.status).toBe('DRAFT');

    // 3, 4, 5. Crear 3 módulos
    const modSpecs = [
      { title: 'Enlaces peligrosos', description: 'Identificación de dominios clonados y phishing.', orderIndex: 1 },
      { title: 'Comprobantes falsos de SINPE Móvil', description: 'Señales de edición y verificación bancaria real.', orderIndex: 2 },
      { title: 'Mensajes sospechosos', description: 'Ingeniería social por WhatsApp y SMS.', orderIndex: 3 }
    ];

    const moduleIds = [];
    for (const m of modSpecs) {
      const mRes = await request(app)
        .post(`/api/admin/academy/courses/${courseId}/modules`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(m);
      expect(mRes.status).toBe(201);
      moduleIds.push(mRes.body.data.id);
    }

    // 6 y 7. Agregar lecciones educativas y video autorizado (verificando sanitización XSS)
    const l1 = await request(app)
      .post(`/api/admin/academy/modules/${moduleIds[0]}/lessons`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Qué es el phishing y cómo reconocer enlaces sospechosos',
        contentType: 'TEXT',
        contentHtml: '<p>Verifica siempre el dominio oficial antes de hacer clic.</p><script>alert(1)</script>',
        durationMinutes: 10
      });
    expect(l1.status).toBe(201);
    expect(l1.body.data.contentHtml).not.toContain('<script>');
    lessonIds.push(l1.body.data.id);

    const l2 = await request(app)
      .post(`/api/admin/academy/modules/${moduleIds[1]}/lessons`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Video educativo: Cómo detectar estafas digitales',
        contentType: 'VIDEO',
        contentHtml: '<p>Revisa siempre el depósito en tu aplicación bancaria oficial.</p>',
        videoUrl: '/videos/estafas-digitales.mp4',
        durationMinutes: 8
      });
    expect(l2.status).toBe(201);
    lessonIds.push(l2.body.data.id);

    const l3 = await request(app)
      .post(`/api/admin/academy/modules/${moduleIds[2]}/lessons`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Estafas por WhatsApp y robo de códigos SMS',
        contentType: 'CASE_STUDY',
        contentHtml: '<p>Nunca compartas códigos de 6 dígitos enviados por SMS.</p>',
        durationMinutes: 10
      });
    expect(l3.status).toBe(201);
    lessonIds.push(l3.body.data.id);

    // 8. Crear evaluación del curso
    const assessRes = await request(app)
      .post('/api/admin/academy/assessments')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        courseId,
        title: 'Evaluación final de prevención digital',
        passingScore: 70,
        maxAttempts: 3,
        questions: [
          {
            questionText: '¿Cómo se confirma realmente que recibiste un pago por SINPE Móvil?',
            questionType: 'SINGLE_CHOICE',
            points: 100,
            explanation: 'Una captura puede editarse; solo el movimiento en tu banco confirma el depósito.',
            options: [
              { optionText: 'Verificando el saldo y movimientos directamente en la app oficial del banco', isCorrect: true },
              { optionText: 'Confiando únicamente en la captura de WhatsApp del comprador', isCorrect: false }
            ]
          }
        ]
      });
    expect(assessRes.status).toBe(201);
    assessmentId = assessRes.body.data.id;
    const question = assessRes.body.data.questions[0];
    correctOptionId = question.options.find((o) => o.isCorrect).id;

    // 9 y 10. Mientras el curso está en DRAFT, el usuario NO puede verlo (404)
    const draftCheck = await request(app)
      .get(`/api/academy/courses/${courseId}`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(draftCheck.status).toBe(404);

    // 11. Publicar el curso
    const pubRes = await request(app)
      .patch(`/api/admin/academy/courses/${courseId}/publish`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'PUBLISHED' });
    expect(pubRes.status).toBe(200);
    expect(pubRes.body.data.status).toBe('PUBLISHED');

    // RBAC inverso: ADMIN recibe 403 al intentar inscribirse como estudiante
    const adminEnroll = await request(app)
      .post(`/api/academy/courses/${courseId}/enroll`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminEnroll.status).toBe(403);

    // 14. Usuario ve el curso publicado y NO recibe isCorrect antes de responder
    const userCourseRes = await request(app)
      .get(`/api/academy/courses/${courseId}`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(userCourseRes.status).toBe(200);
    const leakedOption = userCourseRes.body.data.assessments[0].questions[0].options[0];
    expect(leakedOption).not.toHaveProperty('isCorrect');

    // 15. Usuario se inscribe
    const enrollRes = await request(app)
      .post(`/api/academy/courses/${courseId}/enroll`)
      .set('Authorization', `Bearer ${userToken}`);
    expect([200, 201]).toContain(enrollRes.status);

    // 16. Usuario completa todas las lecciones
    for (const lid of lessonIds) {
      const compRes = await request(app)
        .post(`/api/academy/lessons/${lid}/complete`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ score: 100 });
      expect(compRes.status).toBe(200);
    }

    // 17. Usuario realiza evaluación -> Backend califica 100% y emite certificado
    const submitRes = await request(app)
      .post(`/api/academy/assessments/${assessmentId}/submit`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ answers: { [question.id]: correctOptionId } });
    expect(submitRes.status).toBe(201);
    expect(submitRes.body.data.attempt.passed).toBe(true);
    expect(submitRes.body.data.attempt.percentage).toBe(100);
    expect(submitRes.body.data.courseSync.certificate).toBeTruthy();

    certificateId = submitRes.body.data.courseSync.certificate.id;
    certificateCode = submitRes.body.data.courseSync.certificate.certificateCode;

    // 18 y 19. Verificar progreso y descarga/verificación de certificado
    const progRes = await request(app)
      .get('/api/academy/my-progress')
      .set('Authorization', `Bearer ${userToken}`);
    expect(progRes.status).toBe(200);
    expect(progRes.body.data.certificatesCount).toBeGreaterThanOrEqual(1);

    const dlRes = await request(app)
      .get(`/api/academy/certificates/${certificateId}/download`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(dlRes.status).toBe(200);
    expect(dlRes.body.data.certificateCode).toBe(certificateCode);

    const verifyRes = await request(app).get(`/api/academy/certificates/verify/${certificateCode}`);
    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.valid).toBe(true);

    // 20 y 21. Admin verifica progreso del estudiante y estadísticas académicas en MySQL
    const studentsRes = await request(app)
      .get('/api/admin/academy/students')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(studentsRes.status).toBe(200);
    const enrolledRecord = studentsRes.body.data.find((s) => s.course?.id === courseId);
    expect(enrolledRecord).toBeTruthy();
    expect(enrolledRecord.progressPercent).toBe(100);
    expect(enrolledRecord.certificateCode).toBe(certificateCode);

    const statsRes = await request(app)
      .get('/api/admin/academy/statistics')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(statsRes.status).toBe(200);
    expect(statsRes.body.data.publishedCourses).toBeGreaterThanOrEqual(1);
    expect(statsRes.body.data.issuedCertificates).toBeGreaterThanOrEqual(1);
  }, 30000);
});
