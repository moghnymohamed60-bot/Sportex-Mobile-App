import { Injectable } from '@nestjs/common';
import { z } from 'zod';

export interface PushMessage {
  to: string;
  title: string;
  body: string;
  data: { deepLink?: string };
}

export abstract class PushService {
  /** Returns the tokens of phones that no longer have the app. */
  abstract send(messages: PushMessage[]): Promise<string[]>;
}

const answerSchema = z.object({
  data: z.array(
    z.object({ status: z.string(), details: z.object({ error: z.string().optional() }).nullish() }),
  ),
});

@Injectable()
export class ExpoPushService extends PushService {
  async send(messages: PushMessage[]): Promise<string[]> {
    const response = await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(messages.map((message) => ({ ...message, sound: 'default' }))),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) throw new Error(`Expo push answered ${response.status}`);
    const { data } = answerSchema.parse(await response.json());
    return messages
      .filter((_message, index) => data[index]?.details?.error === 'DeviceNotRegistered')
      .map(({ to }) => to);
  }
}
