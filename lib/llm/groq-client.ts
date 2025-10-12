import Groq from 'groq-sdk';

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY!,
});

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export type GroqModel = 'llama-3.1-8b-instant' | 'groq/compound' | 'groq/compound-mini';

export async function chatWithLLM(messages: ChatMessage[], model: GroqModel = 'llama-3.1-8b-instant'): Promise<string> {
  try {
    const completion = await groq.chat.completions.create({
      messages: messages.map(msg => ({
        role: msg.role,
        content: msg.content,
      })),
      model,
      temperature: 0.7,
      max_tokens: 1000,
    });

    return completion.choices[0]?.message?.content || 'I apologize, but I could not generate a response.';
  } catch (error) {
    console.error('Error in chat with LLM:', error);
    return 'I apologize, but I encountered an error. Please try again.';
  }
}

export async function* chatWithLLMStream(messages: ChatMessage[], model: GroqModel = 'llama-3.1-8b-instant'): AsyncGenerator<string, void, unknown> {
  try {
    const stream = await groq.chat.completions.create({
      messages: messages.map(msg => ({
        role: msg.role,
        content: msg.content,
      })),
      model,
      temperature: 0.7,
      max_tokens: 1000,
      stream: true,
    });

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content || '';
      if (content) {
        yield content;
      }
    }
  } catch (error) {
    console.error('Error in streaming chat with LLM:', error);
    yield 'I apologize, but I encountered an error. Please try again.';
  }
}