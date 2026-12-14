/**
 * SafeLink AI - Generador Institucional de Diplomas PDF (Formato A4 Horizontal)
 * Incluye: fondo marfil, bordes azul medianoche / morado SafeLink / dorado discreto,
 * logo original transparente, código único, código QR de verificación y nota aclaratoria honesta.
 */

const fs = require('fs');
const path = require('path');
const PDFDocument = require(path.join(__dirname, '../../node_modules/pdfkit/js/pdfkit.standalone.js'));
const QRCode = require('qrcode');

async function generateDiplomaPdfBuffer(diploma, program = null) {
  const clientBase = (process.env.CLIENT_URL || 'http://localhost:5173').split(',')[0].trim().replace(/\/+$/, '');
  const verifyUrl = `${clientBase}/verify-certificate/${encodeURIComponent(diploma.diplomaCode)}`;
  const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
    width: 140,
    margin: 1,
    color: { dark: '#1E1B4B', light: '#FCFBF8' }
  });
  const qrBuffer = Buffer.from(qrDataUrl.split(',')[1], 'base64');

  const logoCandidates = [
    path.join(__dirname, '../../../frontend/public/logo-transparent.png'),
    path.join(__dirname, '../../../frontend/public/logo.png')
  ];
  const logoPath = logoCandidates.find((p) => fs.existsSync(p)) || null;

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      layout: 'landscape',
      margin: 0
    });

    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const W = doc.page.width;  // 841.89
    const H = doc.page.height; // 595.28

    // 1. Fondo marfil elegante
    doc.rect(0, 0, W, H).fill('#FCFBF8');

    // 2. Marco exterior azul medianoche + marco morado SafeLink + filete dorado
    doc.lineWidth(6).strokeColor('#0F172A').rect(22, 22, W - 44, H - 44).stroke();
    doc.lineWidth(2).strokeColor('#4C1D75').rect(34, 34, W - 68, H - 68).stroke();
    doc.lineWidth(1).strokeColor('#C5A059').rect(42, 42, W - 84, H - 84).stroke();

    // 3. Logo original de SafeLink centrado arriba
    if (logoPath) {
      try {
        doc.image(logoPath, W / 2 - 42, 56, { fit: [84, 68], align: 'center' });
      } catch {
        // Fallback silencioso si la imagen no pudiera leerse
      }
    }

    // 4. Encabezado institucional
    doc
      .fillColor('#4C1D75')
      .font('Helvetica-Bold')
      .fontSize(11)
      .text('ACADEMIA SEGURA  ·  SAFELINK AI', 60, 134, { width: W - 120, align: 'center', characterSpacing: 2 });

    // 5. Título principal del diploma
    doc
      .fillColor('#0F172A')
      .font('Helvetica-Bold')
      .fontSize(22)
      .text(
        diploma.title || 'Diploma de Formación en Ciberseguridad y Prevención de Estafas Digitales',
        70,
        160,
        { width: W - 140, align: 'center' }
      );

    // Línea decorativa dorada
    doc.moveTo(W / 2 - 110, 222).lineTo(W / 2 + 110, 222).lineWidth(1.5).strokeColor('#C5A059').stroke();

    // 6. Nombre del estudiante destacado
    doc
      .fillColor('#475569')
      .font('Helvetica')
      .fontSize(11)
      .text('Se otorga el presente diploma a', 70, 238, { width: W - 140, align: 'center' });

    doc
      .fillColor('#4C1D75')
      .font('Helvetica-Bold')
      .fontSize(26)
      .text(diploma.studentNameSnapshot || 'Estudiante SafeLink AI', 70, 260, { width: W - 140, align: 'center' });

    // 7. Texto oficial del diploma
    const programName = diploma.programTitleSnapshot || program?.title || 'Formación en Ciberseguridad y Prevención de Estafas Digitales';
    doc
      .fillColor('#1E293B')
      .font('Helvetica')
      .fontSize(11.5)
      .text(
        `por haber completado satisfactoriamente el programa de ${programName}, cumpliendo los requisitos académicos y las evaluaciones establecidos por Academia Segura de SafeLink AI.`,
        105,
        304,
        { width: W - 210, align: 'center', lineGap: 4 }
      );

    // 8. Metadatos académicos (Fecha, Horas, Calificación final, Código)
    const issuedDate = new Date(diploma.issuedAt || Date.now()).toLocaleDateString('es-CR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
    const hours = diploma.hoursSnapshot || program?.estimatedHours || 10;

    doc
      .fillColor('#334155')
      .font('Helvetica-Bold')
      .fontSize(10)
      .text(`Fecha de finalización: ${issuedDate}   ·   Duración del programa: ${hours} horas   ·   Código: ${diploma.diplomaCode}`, 70, 368, {
        width: W - 140,
        align: 'center'
      });

    // 9. Sección inferior: Sello gráfico (izquierda), Responsable académico (centro), QR verificación (derecha)
    // Sello gráfico Academia Segura
    doc.circle(135, 456, 36).lineWidth(2).strokeColor('#C5A059').stroke();
    doc.circle(135, 456, 30).lineWidth(1).strokeColor('#4C1D75').stroke();
    doc.fillColor('#4C1D75').font('Helvetica-Bold').fontSize(7.5).text('ACADEMIA', 105, 446, { width: 60, align: 'center' });
    doc.fillColor('#0F172A').font('Helvetica-Bold').fontSize(7.5).text('SEGURA', 105, 456, { width: 60, align: 'center' });
    doc.fillColor('#C5A059').font('Helvetica').fontSize(6.5).text('SAFELINK AI', 105, 467, { width: 60, align: 'center' });

    // Responsable académico con firma (si existe firma-admin.png)
    const signaturePath = path.join(__dirname, '../../../frontend/public/firma-admin.png');
    if (fs.existsSync(signaturePath)) {
      try {
        doc.image(signaturePath, W / 2 - 70, 386, { fit: [140, 86], align: 'center' });
      } catch {
        // Fallback silencioso
      }
    }
    const director = program?.academicDirector || 'Dirección Académica — Academia Segura SafeLink AI';
    doc.moveTo(W / 2 - 120, 468).lineTo(W / 2 + 120, 468).lineWidth(1).strokeColor('#94A3B8').stroke();
    doc
      .fillColor('#0F172A')
      .font('Helvetica-Bold')
      .fontSize(10)
      .text(director, W / 2 - 150, 476, { width: 300, align: 'center' });
    doc
      .fillColor('#64748B')
      .font('Helvetica')
      .fontSize(8.5)
      .text('Institución emisora: Academia Segura — SafeLink AI', W / 2 - 150, 492, { width: 300, align: 'center' });

    // Código QR de verificación
    doc.image(qrBuffer, W - 168, 408, { width: 84, height: 84 });
    doc
      .fillColor('#475569')
      .font('Helvetica')
      .fontSize(7)
      .text('Verificar autenticidad', W - 186, 495, { width: 120, align: 'center' });

    // 10. Aclaración legal honesta y discreta
    doc
      .fillColor('#64748B')
      .font('Helvetica')
      .fontSize(7.5)
      .text(
        'Diploma de finalización de formación privada emitido por Academia Segura de SafeLink AI. No constituye un título universitario ni una acreditación profesional oficial.',
        60,
        H - 64,
        { width: W - 120, align: 'center' }
      );

    doc.end();
  });
}

module.exports = { generateDiplomaPdfBuffer };
