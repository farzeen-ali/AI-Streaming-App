import { GoogleGenAI } from '@google/genai';
import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

const GEMINI_MODEL = 'gemini-2.5-flash';

@Injectable()
export class AiService {
  private ai?: GoogleGenAI;

  constructor(private readonly configService: ConfigService) {}

  async *streamPrompt(prompt: string): AsyncGenerator<string> {
    const stream = await this.getClient().models.generateContentStream({
      model: GEMINI_MODEL,
      contents: prompt,
    });

    for await (const chunk of stream) {
      const text = this.extractText(chunk);

      if (text) {
        yield text;
      }
    }
  }

  private getClient(): GoogleGenAI {
    if (this.ai) {
      return this.ai;
    }

    const apiKey = this.configService.get<string>('GEMINI_API_KEY');

    if (!apiKey) {
      throw new ServiceUnavailableException(
        'GEMINI_API_KEY is missing. Add it to your .env file.',
      );
    }

    this.ai = new GoogleGenAI({ apiKey });

    return this.ai;
  }

  private extractText(chunk: unknown): string {
    const maybeChunk = chunk as {
      text?: string | (() => string);
      candidates?: Array<{
        content?: {
          parts?: Array<{ text?: string }>;
        };
      }>;
    };

    if (typeof maybeChunk.text === 'string') {
      return maybeChunk.text;
    }

    if (typeof maybeChunk.text === 'function') {
      return maybeChunk.text();
    }

    return (
      maybeChunk.candidates
        ?.flatMap((candidate) => candidate.content?.parts ?? [])
        .map((part) => part.text ?? '')
        .join('') ?? ''
    );
  }
}
