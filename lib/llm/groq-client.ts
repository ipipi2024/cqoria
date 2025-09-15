import Groq from 'groq-sdk';

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY!,
});

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export async function generateQuestions(highlightedText: string): Promise<string[]> {
  try {
    const prompt = `Based on the following highlighted text, generate 3 thoughtful questions that would help someone dive deeper into this topic. The questions should be:
1. One question about clarification or understanding
2. One question about broader context or implications
3. One question about practical application or examples

Highlighted text: "${highlightedText}"

Return only the 3 questions, each on a new line, without numbering or additional text.`;

    const completion = await groq.chat.completions.create({
      messages: [
        {
          role: 'user',
          content: prompt,
        },
      ],
      model: 'llama-3.1-8b-instant',
      temperature: 0.7,
      max_tokens: 300,
    });

    const response = completion.choices[0]?.message?.content || '';
    const questions = response
      .split('\n')
      .map(q => q.trim())
      .filter(q => q.length > 0)
      .slice(0, 3);

    return questions.length === 3 ? questions : [
      'What is the main concept being discussed here?',
      'How does this relate to broader themes in the text?',
      'Can you provide an example to illustrate this point?'
    ];
  } catch (error) {
    console.error('Error generating questions:', error);
    return [
      'What is the main concept being discussed here?',
      'How does this relate to broader themes in the text?',
      'Can you provide an example to illustrate this point?'
    ];
  }
}

export async function chatWithLLM(messages: ChatMessage[]): Promise<string> {
  try {
    const completion = await groq.chat.completions.create({
      messages: messages.map(msg => ({
        role: msg.role,
        content: msg.content,
      })),
      model: 'llama-3.1-8b-instant',
      temperature: 0.7,
      max_tokens: 1000,
    });

    return completion.choices[0]?.message?.content || 'I apologize, but I could not generate a response.';
  } catch (error) {
    console.error('Error in chat with LLM:', error);
    return 'I apologize, but I encountered an error. Please try again.';
  }
}

export async function* chatWithLLMStream(messages: ChatMessage[]): AsyncGenerator<string, void, unknown> {
  try {
    const stream = await groq.chat.completions.create({
      messages: messages.map(msg => ({
        role: msg.role,
        content: msg.content,
      })),
      model: 'llama-3.1-8b-instant',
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