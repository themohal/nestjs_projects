import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenAI } from '@google/genai';

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);
  private readonly model = 'gemini-2.5-flash';

  constructor(private readonly configService: ConfigService) {}

  validatePrompt(prompt: unknown): string | null {
    if (typeof prompt !== 'string') {
      return null;
    }

    const cleanPrompt = prompt.trim();

    if (cleanPrompt.length < 2 || cleanPrompt.length > 4000) {
      return null;
    }

    return cleanPrompt;
  }

  async *streamPrompt(prompt: string): AsyncGenerator<string> {
    const apiKey = this.configService.get<string>('GEMINI_API_KEY');

    if (!apiKey) {
      throw new ServiceUnavailableException(
        'GEMINI_API_KEY is missing. Add it to your .env file.',
      );
    }

    const ai = new GoogleGenAI({ apiKey });

    try {
      const stream = await ai.models.generateContentStream({
        model: this.model,
        contents: prompt,
      });

      for await (const chunk of stream) {
        const text = chunk.text;

        if (text) {
          yield text;
        }
      }
    } catch (error) {
      this.logger.error('Gemini streaming failed', error);
      throw error;
    }
  }
}
