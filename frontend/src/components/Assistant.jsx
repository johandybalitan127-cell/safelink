import React, { useState } from 'react';
import { Send, Headphones, Shield, User, ShieldCheck } from 'lucide-react';

export default function Assistant() {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: '¡Hola! Soy SafeAssistant, su tutor de prevención de fraudes digitales para Costa Rica. ¿Recibió un mensaje sospechoso, un comprobante dudoso de SINPE Móvil o una llamada extraña? Cuénteme y le oriento de forma segura.',
      tips: ['No comparta códigos token ni contraseñas', 'Verifique su cuenta bancaria de forma autónoma']
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage = { role: 'user', text: input };
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const res = await fetch('/api/agents/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: input })
      });
      const data = await res.json();
      if (data.success) {
        setMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            text: data.data.reply,
            tips: data.data.guidanceTips
          }
        ]);
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: 'En este momento no pude conectar con el agente. Recuerde como regla de oro: nunca comparta códigos de verificación ni deposite dinero por adelantado.',
          tips: ['Consulte los canales oficiales de su entidad financiera']
        }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto h-[600px] flex flex-col bg-[#111111] border border-[#222222] rounded-2xl overflow-hidden shadow-2xl">
      {/* Cabecera del Asistente */}
      <div className="p-4 border-b border-[#222222] bg-[#000000]/60 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#222222] border border-[#A855F7]/30 flex items-center justify-center text-[#D8B4FE]">
            <Headphones className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-[#F8F5FF]">SafeAssistant Ciudadano</h2>
            <p className="text-[11px] text-gray-400">Orientación preventiva en lenguaje claro • 24/7</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 px-2 py-1 rounded-full bg-[#222222] text-[10px] font-mono text-[#4EDEA3]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#4EDEA3] animate-pulse"></span>
          EN LÍNEA
        </div>
      </div>

      {/* Lista de Mensajes */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg, i) => (
          <div
            key={i}
            className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            {msg.role === 'assistant' && (
              <div className="w-7 h-7 rounded-lg bg-[#222222] border border-[#222222] flex items-center justify-center text-[#D8B4FE] shrink-0 mt-1">
                <ShieldCheck className="w-3.5 h-3.5" />
              </div>
            )}
            <div
              className={`max-w-[80%] rounded-2xl p-4 text-sm leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-[#A855F7] text-[#F8F5FF] font-medium'
                  : 'bg-[#222222]/70 text-[#F8F5FF] border border-[#222222]'
              }`}
            >
              <p>{msg.text}</p>
              {msg.tips && msg.tips.length > 0 && (
                <div className="mt-3 pt-2.5 border-t border-[#333333] space-y-1">
                  <span className="text-[11px] font-mono text-[#D8B4FE] uppercase block">
                    Puntos Clave:
                  </span>
                  {msg.tips.map((tip, tIdx) => (
                    <p key={tIdx} className="text-xs text-gray-300 flex items-center gap-1.5">
                      <span className="text-[#4EDEA3]">✓</span> {tip}
                    </p>
                  ))}
                </div>
              )}
            </div>
            {msg.role === 'user' && (
              <div className="w-7 h-7 rounded-lg bg-[#222222] border border-[#222222] flex items-center justify-center text-gray-300 shrink-0 mt-1">
                <User className="w-3.5 h-3.5" />
              </div>
            )}
          </div>
        ))}
        {isLoading && (
          <div className="flex items-center gap-2 text-xs font-mono text-gray-400 pl-10">
            <span className="w-2 h-2 rounded-full bg-[#A855F7] animate-ping"></span>
            Consultando marco ético y base RAG...
          </div>
        )}
      </div>

      {/* Input de Mensaje */}
      <form onSubmit={handleSend} className="p-3 border-t border-[#222222] bg-[#000000]/60 flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Escriba su consulta preventiva aquí..."
          className="flex-1 bg-[#000000] border border-[#222222] rounded-xl px-4 py-2.5 text-sm text-[#F8F5FF] focus:outline-none focus:border-[#A855F7] font-sans"
        />
        <button
          type="submit"
          disabled={!input.trim() || isLoading}
          className="px-4 py-2.5 rounded-xl bg-[#A855F7] hover:bg-[#9333EA] disabled:opacity-40 text-[#F8F5FF] transition flex items-center justify-center"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
