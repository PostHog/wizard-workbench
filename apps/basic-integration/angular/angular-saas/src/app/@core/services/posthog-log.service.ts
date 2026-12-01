import { Injectable, inject } from '@angular/core';
import { PostHogService } from './posthog.service';

type PostHogLogAttributes = Record<string, boolean | number | string>;

/**
 * Emits only purpose-built, structured application logs to PostHog.
 * Existing application and console loggers remain unexported.
 */
@Injectable({ providedIn: 'root' })
export class PostHogLogService {
  private readonly posthogService = inject(PostHogService);

  info(message: string, attributes: PostHogLogAttributes): void {
    this.posthogService.posthog?.logger.info(message, attributes);
  }
}
