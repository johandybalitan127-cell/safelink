// Agente 7: SafeCoach Educativo
// Micro-cápsulas educativas y quizzes interactivos de ciberseguridad para Costa Rica
// Conectado al servicio centralizado OpenRouter (OPENROUTER_TEXT_MODEL) con respaldo curado

const { askOpenRouterJson } = require('../openRouterService');
const { adminConfigStore } = require('../adminConfigStore');

const fallbackScenarios = {
  SINPE_MOVIL: {
    title: 'El Comprobante con Prisa en Marketplace',
    microCapsule: 'En Costa Rica, los estafadores editan capturas de SINPE Móvil en menos de un minuto usando plantillas falsas. La única confirmación válida es el saldo acreditado dentro de tu propia app bancaria.',
    context: 'Usted puso a la venta una bicicleta en Marketplace por ¢85,000 colones. Un comprador le contacta diciendo que mandará a un servicio de mensajería inmediatamente a recogerla y le envía un comprobante de SINPE Móvil.',
    options: [
      {
        id: 'A',
        text: 'Entregar la bicicleta al mensajero de inmediato porque el comprobante tiene el sello de su banco.',
        isSecure: false,
        feedback: 'Riesgo alto: Los estafadores usan plantillas prediseñadas en teléfonos para generar recibos falsos en cuestión de segundos.'
      },
      {
        id: 'B',
        text: 'Abrir su aplicación bancaria, verificar que los ¢85,000 estén en su saldo disponible y luego entregar el producto.',
        isSecure: true,
        feedback: '¡Excelente decisión! La verificación autónoma en su cuenta bancaria es el único método certero para confirmar una transacción.'
      },
      {
        id: 'C',
        text: 'Pedirle una foto de la cédula del comprador para asegurarse.',
        isSecure: false,
        feedback: 'Señales que requieren revisión: Generalmente los estafadores utilizan cédulas robadas o fotos de terceros encontradas en internet para fingir autenticidad.'
      }
    ],
    tacticAnalysis: 'El atacante utiliza la presión de tiempo ("el mensajero ya va en camino") para que usted omita la comprobación en su banco.'
  },
  PHISHING_BANCARIO: {
    title: 'La Llamada del "Centro de Fraudes"',
    microCapsule: 'Ningún banco en Costa Rica (BAC, BNCR, BCR, Banco Popular) llama para pedir códigos token, OTP o claves dinámicas por teléfono. Si te piden un código, es un intento de robo.',
    context: 'Recibe una llamada de un número similar al de su banco. Le informan que hay un cargo fraudulento por $400 en un comercio en el extranjero y le solicitan el código de token que le acaba de llegar al teléfono para "bloquearlo".',
    options: [
      {
        id: 'A',
        text: 'Dictar el código rápidamente para evitar que le cobren los $400.',
        isSecure: false,
        feedback: 'Riesgo severo: Al dictar el token, usted le está autorizando al atacante el acceso o la transferencia que ellos mismos intentaban realizar.'
      },
      {
        id: 'B',
        text: 'Colgar inmediatamente, buscar el número oficial en su tarjeta bancaria y llamar usted mismo al banco.',
        isSecure: true,
        feedback: '¡Correcto! Los bancos nunca le pedirán códigos temporales para revertir cobros. Tomar la iniciativa y llamar usted anula cualquier suplantación (spoofing).'
      }
    ],
    tacticAnalysis: 'Uso del miedo y el susto financiero para inducir un estado de pánico que bloquea el pensamiento analítico.'
  },
  ESTAFA_HACIENDA: {
    title: 'El SMS de Embargo del Ministerio de Hacienda',
    microCapsule: 'El Ministerio de Hacienda de Costa Rica NO envía enlaces por SMS o WhatsApp para renovar la Firma Digital ni para evitar embargos bancarios.',
    context: 'Recibe un SMS con el texto: "HACIENDA CR: Su cuenta presenta omisión tributaria y será embargada en 24h. Regularice aquí: http://hacienda-atv-cr.info".',
    options: [
      {
        id: 'A',
        text: 'Ingresar al enlace del SMS e introducir su usuario bancario o tarjeta para evitar el embargo.',
        isSecure: false,
        feedback: 'Riesgo crítico: El dominio ".info" no pertenece al Gobierno de Costa Rica (.go.cr). Es un sitio clonado para capturar credenciales.'
      },
      {
        id: 'B',
        text: 'Ignorar el enlace, entrar directamente a www.hacienda.go.cr desde el navegador y verificar su estado tributario o en ATV.',
        isSecure: true,
        feedback: '¡Correcto! Siempre debe verificar en el portal oficial .go.cr sin usar enlaces recibidos por mensajería.'
      },
      {
        id: 'C',
        text: 'Reenviar el SMS a sus contactos para preguntar si les llegó igual.',
        isSecure: false,
        feedback: 'Evite reenviar enlaces maliciosos; repórtelo en SafeLink AI para alertar a la comunidad.'
      }
    ],
    tacticAnalysis: 'Suplantación de autoridad tributaria con amenaza de embargo inmediato para provocar obediencia rápida.'
  },
  LLAMADA_CARCELARIA: {
    title: 'La Llamada del "Contador y la Firma Digital"',
    microCapsule: 'Las llamadas desde centros penales suelen fingir ser contadores, funcionarios municipales o agentes del OIJ pidiendo llamadas tripartitas o códigos.',
    context: 'Un supuesto contador municipal le llama diciendo que debe actualizar su Firma Digital en ese instante y le pide hacer una llamada tripartita con un "técnico" mientras dicta un código que llegó a su celular.',
    options: [
      {
        id: 'A',
        text: 'Mantener la llamada tripartita y dictar el código para completar el trámite.',
        isSecure: false,
        feedback: 'Riesgo severo: La llamada tripartita busca capturar su sesión bancaria o WhatsApp mediante códigos OTP.'
      },
      {
        id: 'B',
        text: 'Colgar de inmediato, no compartir códigos y reportar el número a la línea confidencial del OIJ (800-8000-645).',
        isSecure: true,
        feedback: '¡Excelente reacción! Cortar la comunicación anula la presión psicológica del estafador.'
      }
    ],
    tacticAnalysis: 'Ingeniería social de autoridad técnica combinada con distracción en llamada tripartita.'
  },
  FALSA_OFERTA: {
    title: 'Trabajo Remoto Pagando por Likes en Telegram',
    microCapsule: 'Ninguna empresa seria en Costa Rica le pedirá depositar dinero previo para "desbloquear comisiones", uniformes o exámenes médicos.',
    context: 'Le escriben por WhatsApp ofreciendo ¢30,000 diarios por dar likes a videos y luego le piden pasar a Telegram y depositar ¢25,000 para subir de nivel VIP.',
    options: [
      {
        id: 'A',
        text: 'Depositar los ¢25,000 porque el primer día sí le pagaron ¢3,000 de prueba.',
        isSecure: false,
        feedback: 'Trampa clásica (Click-farm): Pagan montos pequeños al inicio para ganar confianza y luego retienen depósitos mayores.'
      },
      {
        id: 'B',
        text: 'Rechazar cualquier solicitud de depósito previo y verificar la empresa en Hacienda / CCSS.',
        isSecure: true,
        feedback: '¡Decisión segura! Un trabajo legítimo nunca exige que el candidato pague dinero para cobrar.'
      }
    ],
    tacticAnalysis: 'Principio de reciprocidad y prueba social falsa mediante micropagos iniciales.'
  }
};

async function getSimulationScenario({ category = 'SINPE_MOVIL', difficulty = 'MEDIA' }) {
  // Intentar generar una micro-cápsula y quiz interactivo dinámico vía OpenRouter
  const aiResult = await askOpenRouterJson({
    systemPrompt: `Eres SafeCoach Educativo de SafeLink Costa Rica. Creas micro-cápsulas educativas y quizzes interactivos sobre ingeniería social y prevención de estafas costarricenses (SINPE Móvil, Phishing Bancario BAC/BNCR/BCR, SMS falsos de Hacienda, llamadas carcelarias) sin culpar a la víctima.
Responde SOLO en JSON válido con exactamente esta estructura:
{
  "title": "Título corto del caso",
  "microCapsule": "Cápsula educativa preventiva de 2 líneas",
  "context": "Situación realista en Costa Rica de 2-3 líneas",
  "options": [
    {"id": "A", "text": "opción A", "isSecure": false, "feedback": "explicación educativa"},
    {"id": "B", "text": "opción B", "isSecure": true, "feedback": "explicación positiva"},
    {"id": "C", "text": "opción C", "isSecure": false, "feedback": "explicación educativa"}
  ],
  "tacticAnalysis": "Explicación de la táctica psicológica usada por el estafador"
}`,
    userPrompt: `Genera un ejercicio educativo interactivo de categoría "${category}" y dificultad "${difficulty}" contextualizado a Costa Rica.`,
    temperature: 0.5
  });

  if (
    aiResult.usedOpenRouter &&
    aiResult.parsed?.title &&
    Array.isArray(aiResult.parsed?.options) &&
    aiResult.parsed.options.length >= 2
  ) {
    return {
      agent: 'safeCoach',
      displayName: 'SafeCoach Educativo',
      category,
      difficulty,
      provider: `OpenRouter (${aiResult.model})`,
      scenario: aiResult.parsed,
      learningObjective: 'Desarrollar reflejos preventivos sin sensación de culpa ni vulnerabilidad.'
    };
  }

  const adminMatch = (adminConfigStore.coachScenarios || []).find(
    (s) => s.isActive && (!category || s.category === category)
  );
  if (adminMatch) {
    return {
      agent: 'safeCoach',
      displayName: 'SafeCoach Educativo',
      category,
      difficulty,
      provider: 'Banco de Escenarios Administrado (SafeLink)',
      scenario: {
        title: adminMatch.title,
        microCapsule: adminMatch.safeAction || 'Verifica siempre por canales oficiales antes de entregar datos o dinero.',
        context: adminMatch.messagePrompt,
        options: [
          {
            id: 'A',
            text: adminMatch.safeAction || 'Detenerse y verificar por el canal oficial de la institución.',
            isSecure: true,
            feedback: '¡Excelente decisión! Confirmar por canales oficiales neutraliza la estafa.'
          },
          {
            id: 'B',
            text: 'Seguir las instrucciones urgentes del mensaje para evitar bloqueos o perder la oportunidad.',
            isSecure: false,
            feedback: `Señales detectadas: ${(adminMatch.redFlags || []).join(', ') || 'urgencia artificial y solicitud riesgosa'}.`
          }
        ],
        tacticAnalysis: (adminMatch.redFlags || []).join(' · ') || 'Manipulación por urgencia y suplantación.'
      },
      learningObjective: 'Desarrollar reflejos preventivos sin sensación de culpa ni vulnerabilidad.'
    };
  }

  const selected = fallbackScenarios[category] || fallbackScenarios.SINPE_MOVIL;
  return {
    agent: 'safeCoach',
    displayName: 'SafeCoach Educativo',
    category,
    difficulty,
    provider: 'Catálogo Educativo Local CR',
    scenario: selected,
    learningObjective: 'Desarrollar reflejos preventivos sin sensación de culpa ni vulnerabilidad.'
  };
}

module.exports = { getSimulationScenario };
