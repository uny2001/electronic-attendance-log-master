import { Injectable } from '@nestjs/common';

@Injectable()
export class EventsService {
  getMeta() {
    return {
      entities: ['events', 'event-groups', 'event-responsibles', 'event-attendance-records'],
      scoringEnabled: false,
    };
  }
}
