import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getHealth() {
    return {
      status: 'ok',
      service: 'ai-streaming-app',
      streaming: 'server-sent-events',
    };
  }
}
