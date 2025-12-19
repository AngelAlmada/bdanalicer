// Analizador de IA para esquemas de base de datos - AHORA GRATIS CON GROQ
class AIAnalyzer {
  constructor() {
    this.apiKey = null;

    // 🚀 Nuevo endpoint gratuito
    this.apiEndpoint = "https://api.groq.com/openai/v1/chat/completions";

    // 🧠 Modelo gratuito recomendado
    this.model = "llama-3.3-70b-versatile";

    this.useMock = true; // Fallback si no hay API key
  }

  // Configurar la API key
  setApiKey(apiKey) {
    this.apiKey = apiKey;
    this.useMock = false;
    localStorage.setItem("db_visualizer_ai_key", apiKey);
  }

  // Obtener API key guardada
  loadApiKey() {
    const savedKey = localStorage.getItem("db_visualizer_ai_key");
    if (savedKey) {
      this.apiKey = savedKey;
      this.useMock = false;
    }
    return savedKey;
  }

  // Analizar esquema
  async analyzeSchema(schema) {
    try {
      if (this.useMock || !this.apiKey) {
        return this.mockAnalysis(schema);
      }

      return await this.realAnalysis(schema);
    } catch (error) {
      console.error("Error en análisis IA:", error);
      return this.mockAnalysis(schema);
    }
  }

  // 📌 Nueva implementación real con GROQ (IA GRATIS)
  async realAnalysis(schema) {
    const prompt = this.buildPrompt(schema);

    try {
      if (!this.apiKey) {
        throw new Error("No hay API key configurada.");
      }

      const response = await fetch(this.apiEndpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          model: this.model,
          messages: [
            {
              role: "system",
              content:
                "Eres un experto en bases de datos PostgreSQL. Analiza el esquema proporcionado y produce un análisis completo, claro y detallado en español."
            },
            {
              role: "user",
              content: prompt
            }
          ],
          temperature: 0.6,
          max_tokens: 2000
        }),
      });

      if (!response.ok) {
        let details = "";

        try {
          const err = await response.json();
          details = JSON.stringify(err);
        } catch {}

        throw new Error(`Error en API: ${response.status} - ${details}`);
      }

      const data = await response.json();

      const text =
        data.choices?.[0]?.message?.content ||
        "No se pudo obtener texto de la IA.";

      return this.formatAnalysis(text);

    } catch (error) {
      throw error;
    }
  }

  // Construcción del prompt
  buildPrompt(schema) {
    const tables = schema.tables || [];
    const relationships = schema.relationships || [];
    const enums = schema.enums || [];

    let prompt = `Analiza el siguiente esquema de base de datos PostgreSQL:\n\n`;

    prompt += `### TABLAS (${tables.length}):\n`;
    tables.forEach((table) => {
      prompt += `- ${table.name}\n`;
      table.columns.forEach((col) => {
        const PK = col.primaryKey ? " [PK]" : "";
        const FK = col.foreignKey ? " [FK]" : "";
        prompt += `   * ${col.name} (${col.type})${PK}${FK}\n`;
      });
      prompt += "\n";
    });

    if (relationships.length > 0) {
      prompt += `### RELACIONES (${relationships.length}):\n`;
      relationships.forEach((r) => {
        prompt += `- ${r.fromTable}.${r.fromColumn} → ${r.toTable}.${r.toColumn} (${r.type})\n`;
      });
    }

    if (enums.length > 0) {
      prompt += `\n### ENUMS (${enums.length}):\n`;
      enums.forEach((e) => {
        prompt += `- ${e.name}: ${e.values.join(", ")}\n`;
      });
    }

    prompt += `
Genera un análisis profundo incluyendo:

1. Propósito general de la base de datos.
2. Nivel de normalización.
3. Patrones de diseño identificados.
4. Relaciones importantes.
5. Si parece un sistema administrativo, web, punto de venta, etc.
6. Recomendaciones de optimización.
7. Consultas SQL comunes según la estructura.

Entrega el resultado estructurado en secciones claras.
`;

    return prompt;
  }

  // Formatear respuesta
  formatAnalysis(aiResponse) {
    const sections = aiResponse.split("\n\n");

    return {
      raw: aiResponse,
      sections: sections,
      summary: sections[0] || aiResponse.substring(0, 200) + "...",
    };
  }

  // MOCK (cuando no hay key)
  mockAnalysis(schema) {
    const tables = schema.tables || [];

    const text = `
# Análisis básico (versión sin IA real)

Se detectaron ${tables.length} tablas. Para obtener un análisis completo,
ingresa una API Key gratuita de GROQ.

https://console.groq.com/keys
`;

    return {
      raw: text,
      sections: text.split("\n\n"),
      summary: "Análisis básico generado sin IA real."
    };
  }
}

// Instancia global
const aiAnalyzer = new AIAnalyzer();
