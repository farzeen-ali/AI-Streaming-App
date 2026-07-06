import { Controller, Get, Query, Req, Res } from '@nestjs/common';
import type { Request, Response } from 'express';
import { AiService } from './ai.service';

type SseEventName = 'status' | 'token' | 'complete' | 'error';

@Controller('ai')
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Get('stream')
  async stream(
    @Query('prompt') prompt: string | undefined,
    @Req() request: Request,
    @Res() response: Response,
  ): Promise<void> {
    this.prepareSse(response);

    const cleanPrompt = prompt?.trim();

    if (!cleanPrompt) {
      this.sendEvent(response, 'error', {
        message: 'Prompt is required. Use /ai/stream?prompt=YOUR_PROMPT',
      });
      this.sendEvent(response, 'complete', {
        message: 'Stream closed because the prompt was invalid.',
      });
      response.end();
      return;
    }

    let clientClosed = false;

    request.on('close', () => {
      clientClosed = true;
    });

    try {
      this.sendEvent(response, 'status', {
        message: 'AI is thinking...',
      });

      for await (const token of this.aiService.streamPrompt(cleanPrompt)) {
        if (clientClosed) {
          return;
        }

        this.sendEvent(response, 'token', {
          token,
        });
      }

      if (!clientClosed) {
        this.sendEvent(response, 'complete', {
          message: 'Response Complete',
        });
        response.end();
      }
    } catch (error) {
      if (!clientClosed) {
        this.sendEvent(response, 'error', {
          message: this.toPublicErrorMessage(error),
        });
        this.sendEvent(response, 'complete', {
          message: 'Stream closed after an AI provider error.',
        });
        response.end();
      }
    }
  }

  private prepareSse(response: Response): void {
    response.setHeader('Content-Type', 'text/event-stream');
    response.setHeader('Cache-Control', 'no-cache, no-transform');
    response.setHeader('Connection', 'keep-alive');
    response.setHeader('X-Accel-Buffering', 'no');
    response.flushHeaders();
  }

  private sendEvent(
    response: Response,
    eventName: SseEventName,
    payload: Record<string, string>,
  ): void {
    response.write(`event: ${eventName}\n`);
    response.write(`data: ${JSON.stringify(payload)}\n\n`);
  }

  private toPublicErrorMessage(error: unknown): string {
    if (error instanceof Error) {
      return error.message;
    }

    return 'Unexpected streaming error. Please try again.';
  }
}
