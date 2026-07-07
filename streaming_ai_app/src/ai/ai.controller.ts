import {
  BadRequestException,
  Controller,
  Get,
  Query,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import { AiService } from './ai.service';
import { SseEventName, SsePayload } from './ai.types';

@Controller('ai')
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Get('stream')
  async stream(
    @Query('prompt') prompt: string | undefined,
    @Res() response: Response,
  ): Promise<void> {
    const cleanPrompt = this.aiService.validatePrompt(prompt);

    if (!cleanPrompt) {
      throw new BadRequestException(
        'Prompt is required and must be between 2 and 4000 characters.',
      );
    }

    this.prepareSseResponse(response);

    let clientDisconnected = false;

    response.on('close', () => {
      clientDisconnected = true;
    });

    this.sendEvent(response, 'status', { message: 'AI is thinking...' });

    try {
      for await (const chunk of this.aiService.streamPrompt(cleanPrompt)) {
        if (clientDisconnected) {
          break;
        }

        for (const token of this.splitForVisibleStreaming(chunk)) {
          if (clientDisconnected) {
            break;
          }

          this.sendEvent(response, 'chunk', { text: token });
          await this.smallDelay(18);
        }
      }

      if (!clientDisconnected) {
        this.sendEvent(response, 'done', { message: 'Response Complete' });
      }
    } catch (error) {
      if (!clientDisconnected) {
        this.sendEvent(response, 'error', {
          message:
            error instanceof Error
              ? error.message
              : 'Unexpected streaming error occurred.',
        });
      }
    } finally {
      if (!response.writableEnded) {
        response.end();
      }
    }
  }

  private prepareSseResponse(response: Response): void {
    response.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    response.setHeader('Cache-Control', 'no-cache, no-transform');
    response.setHeader('Connection', 'keep-alive');
    response.setHeader('X-Accel-Buffering', 'no');
    response.flushHeaders();
  }

  private sendEvent(
    response: Response,
    eventName: SseEventName,
    payload: SsePayload,
  ): void {
    response.write(`event: ${eventName}\n`);
    response.write(`data: ${JSON.stringify(payload)}\n\n`);
  }

  private splitForVisibleStreaming(text: string): string[] {
    return text.match(/\s+|\S+/g) ?? [];
  }

  private smallDelay(milliseconds: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, milliseconds));
  }
}
