/**
 * SafeLink AI - Pruebas Automatizadas de Programas de Formación, Desbloqueo Progresivo,
 * Evaluación Final, Generación Real de Diploma PDF (A4 Horizontal con QR) y Revocación.
 */

const request = require('supertest');
const app = require('../src/server');
const { seedCybersecurityProgram } = require('../src/database/seedCyberProgram');

describe('SafeLink AI - Programas, Desbloqueo Progresivo y Diplomas PDF con QR (MySQL Real)', () => {
  let adminToken = '';
  let userToken = '';
  let seededProgram = null;

  beforeAll(async () => {
    seededProgram = await seedCybersecurityProgram();

    const adminLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@safelink.cr', password: 'SafeLink2026!' });
    expect(adminLogin.status).toBe(200);
    adminToken = adminLogin.body.token;

    const userLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'mariana@safelink.cr', password: 'SafeLink2026!' });
    expect(userLogin.status).toBe(200);
    userToken = userLogin.body.token;
  }, 20000);

  test('Programa principal de 7 cursos existe en MySQL y es visible para usuarios publicados', async () => {
    const res = await request(app).get('/api/academy/programs');
    expect(res.status).toBe(200);
    const main = res.body.data.find((p) => p.id === seededProgram.id);
    expect(main).toBeTruthy();
    expect(main.title).toBe('Formación en Ciberseguridad y Prevención de Estafas Digitales');
    expect(main.programCourses.length).toBeGreaterThanOrEqual(7);
  });

  test('Desbloqueo progresivo: el backend bloquea el examen final antes de completar los cursos obligatorios', async () => {
    const detail = await request(app)
      .get(`/api/academy/programs/${seededProgram.id}`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(detail.status).toBe(200);
    expect(detail.body.data.courses[0].modules[0].locked).toBe(false);
    expect(detail.body.data.courses[0].modules[1].locked).toBe(true);

    const earlyExam = await request(app)
      .post(`/api/academy/programs/${seededProgram.id}/final-exam/submit`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ answers: {} });
    expect(earlyExam.status).toBe(403);
  });

  test('Flujo completo de Programa -> Examen Final -> Diploma PDF real (%PDF-) -> Verificación QR -> Revocación Admin', async () => {
    // 1. Admin crea curso + módulo + lección + programa de prueba
    const cRes = await request(app)
      .post('/api/admin/academy/courses')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Curso Intensivo de Verificación Diploma',
        shortDescription: 'Curso para prueba real de emisión de diploma PDF.',
        status: 'PUBLISHED',
        certificateEnabled: true,
        minPassingScore: 80
      });
    expect(cRes.status).toBe(201);
    const courseId = cRes.body.data.id;

    const mRes = await request(app)
      .post(`/api/admin/academy/courses/${courseId}/modules`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ title: 'Módulo Único', description: 'Contenido obligatorio', status: 'PUBLISHED' });
    expect(mRes.status).toBe(201);

    const lRes = await request(app)
      .post(`/api/admin/academy/modules/${mRes.body.data.id}/lessons`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ title: 'Lección obligatoria', contentType: 'TEXT', contentHtml: '<p>Contenido seguro</p>' });
    expect(lRes.status).toBe(201);

    const pRes = await request(app)
      .post('/api/admin/academy/programs')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Programa Test Diploma PDF',
        description: 'Validación real de diploma PDF y QR.',
        estimatedHours: 8,
        passingScore: 80,
        diplomaTitle: 'Diploma de Formación en Ciberseguridad y Prevención de Estafas Digitales',
        status: 'PUBLISHED',
        courseIds: [courseId]
      });
    expect(pRes.status).toBe(201);
    const programId = pRes.body.data.id;

    // Crear examen final del programa
    const { AcademyAssessment, AcademyQuestion, AcademyQuestionOption } = require('../src/models');
    const finalExam = await AcademyAssessment.create({
      courseId,
      programId,
      isFinalExam: true,
      title: 'Examen Final Test',
      passingScore: 80,
      maxAttempts: 3,
      status: 'PUBLISHED'
    });
    const q = await AcademyQuestion.create({
      assessmentId: finalExam.id,
      questionText: '¿Debes verificar el SINPE en tu app bancaria?',
      questionType: 'SINGLE_CHOICE',
      points: 100,
      orderIndex: 1
    });
    const okOpt = await AcademyQuestionOption.create({ questionId: q.id, optionText: 'Sí, siempre', isCorrect: true, orderIndex: 1 });
    await AcademyQuestionOption.create({ questionId: q.id, optionText: 'No', isCorrect: false, orderIndex: 2 });

    // 2. Usuario se inscribe, completa la lección y aprueba el examen final
    const enroll = await request(app)
      .post(`/api/academy/programs/${programId}/enroll`)
      .set('Authorization', `Bearer ${userToken}`);
    expect([200, 201]).toContain(enroll.status);

    const comp = await request(app)
      .post(`/api/academy/lessons/${lRes.body.data.id}/complete`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ score: 100 });
    expect(comp.status).toBe(200);

    const submit = await request(app)
      .post(`/api/academy/programs/${programId}/final-exam/submit`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ answers: { [q.id]: okOpt.id } });
    expect(submit.status).toBe(201);
    expect(submit.body.data.attempt.passed).toBe(true);
    expect(submit.body.data.diploma).toBeTruthy();

    const diplomaId = submit.body.data.diploma.id;
    const diplomaCode = submit.body.data.diploma.diplomaCode;

    // 3. Descargar PDF real del diploma y verificar firma binaria %PDF-
    const pdfRes = await request(app)
      .get(`/api/academy/diplomas/${diplomaId}/pdf`)
      .set('Authorization', `Bearer ${userToken}`)
      .buffer(true)
      .parse((res, cb) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => cb(null, Buffer.concat(chunks)));
      });
    expect(pdfRes.status).toBe(200);
    expect(pdfRes.headers['content-type']).toMatch(/application\/pdf/);
    expect(pdfRes.body.slice(0, 5).toString('ascii')).toBe('%PDF-');

    // 4. Verificación pública QR -> Válido (sin exponer correo/teléfono)
    const verifyValid = await request(app).get(`/api/academy/verify-certificate/${diplomaCode}`);
    expect(verifyValid.status).toBe(200);
    expect(verifyValid.body.status).toBe('Válido');
    expect(verifyValid.body.data).not.toHaveProperty('email');

    // 5. Admin revoca diploma -> Verificación pública QR cambia a Revocado
    const revoke = await request(app)
      .patch(`/api/admin/academy/diplomas/${diplomaId}/revoke`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ reason: 'Prueba de revocación auditada' });
    expect(revoke.status).toBe(200);

    const verifyRevoked = await request(app).get(`/api/academy/verify-certificate/${diplomaCode}`);
    expect(verifyRevoked.status).toBe(200);
    expect(verifyRevoked.body.status).toBe('Revocado');
    expect(verifyRevoked.body.valid).toBe(false);
  }, 25000);
});
