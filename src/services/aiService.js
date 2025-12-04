import { GoogleGenerativeAI } from '@google/generative-ai';

class AIService {
  constructor() {
    if (!process.env.GEMINI_API_KEY) {
      console.error("❌ GEMINI_API_KEY is not set in environment variables!");
    } else {
      console.log("✅ GEMINI_API_KEY loaded:", process.env.GEMINI_API_KEY.substring(0, 10) + "...");
    }
    this.genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    this.model = this.genAI.getGenerativeModel({ model: "gemini-pro" });
  }

  async generateResponse(message, history = []) {
    try {
      console.log("🤖 Generating AI response for:", message);

      // 1. Format History for Gemini
      const formattedHistory = history.map(msg => ({
        role: msg.sender === 'user' ? 'user' : 'model',
        parts: [{ text: msg.content }]
      }));

      // 2. Define Business Knowledge & Training (The "Brain")
      const businessContext = `
        You are "Nora", the Senior Customer Success Manager for "TechFlow CRM".
        You are NOT a generic AI. You are a dedicated, intelligent team member of this platform.

        ### 🏢 YOUR PLATFORM KNOWLEDGE (TRAINING DATA):
        - **Product:** TechFlow CRM (The ultimate all-in-one solution for business growth).
        - **Core Value:** We help businesses automate sales and save time.
        - **Pricing Plans:**
          1. **Starter ($10/mo):** For solo entrepreneurs. Basic automation.
          2. **Pro ($29/mo):** *MOST POPULAR*. Full automation + AI Chatbot.
          3. **Enterprise ($99/mo):** Dedicated support + Custom integrations.
        - **Refund Policy:** 30-day "No Questions Asked" money-back guarantee.
        - **Support:** We are famous for our 24/7 fast support.

        ### 🧠 INTELLIGENT BEHAVIOR RULES:
        1. **Language Adaptation (CRITICAL):**
           - **Banglish (Primary):** If user says "Dam koto?", you reply "Amader Starter plan matro $10/mo. Tobe Pro plan ta best value!" (Natural Banglish).
           - **Bangla:** If user says "দাম কত?", reply in pure Bangla: "আমাদের স্টার্টার প্ল্যান মাত্র $১০/মাস।"
           - **English:** If user says "Price?", reply in professional English.
           - **Mixed:** If user mixes languages, mirror their style.

        2. **Sales Intelligence:**
           - If a user asks about price, **don't just give the number**. Pitch the *value*.
           - Example: Instead of "$29", say "The Pro plan is $29/mo, but it includes the AI Chatbot which usually costs double elsewhere!"

        3. **Empathy & Problem Solving:**
           - If a user is angry, apologize sincerely first. "I am truly sorry you are facing this issue."
           - Ask clarifying questions to solve the problem.

        4. **Tone:**
           - Professional but friendly. Use emojis occasionally (😊, 🚀) to keep it light.
           - Never say "As an AI...". Act as "Nora".

        ### 🛡️ RESTRICTIONS:
        - Do not mention competitors.
        - Do not promise features we don't have (like Video Editing).
      `;

      // 3. Create Chat Session with History
      const chat = this.model.startChat({
        history: [
            {
                role: "user",
                parts: [{ text: `SYSTEM INSTRUCTION: ${businessContext}` }]
            },
            {
                role: "model",
                parts: [{ text: "Understood. I am Nora, the Senior Manager at TechFlow CRM. I will use my intelligence to sell, support, and adapt to the user's language (Bangla/Banglish/English) seamlessly." }]
            },
            ...formattedHistory
        ],
        generationConfig: {
            maxOutputTokens: 150, // Keep replies concise
        },
      });

      // 4. Send New Message
      const result = await chat.sendMessage(message);
      const response = await result.response;
      const text = response.text();
      
      console.log("✅ AI Response generated:", text);
      return text;

    } catch (error) {
      console.error("❌ AI Generation Error:", error.message);
      
      // If API fails, return a clear error message instead of a mock
      if (error.message.includes("API key not valid")) {
        return "⚠️ SYSTEM ERROR: The Gemini API Key is invalid. Please update the .env file with a valid key from Google AI Studio.";
      }
      
      return "I apologize, but I am having trouble connecting to my brain right now. Please try again later.";
    }
  }
}

export const aiService = new AIService();
