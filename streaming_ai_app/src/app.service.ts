import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getHealthMessage(): string {
    return 'AI Streaming Application is running. Open / in your browser.';
  }
}
