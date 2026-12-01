import { isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import posthog, { PostHogConfig } from 'posthog-js';

@Injectable({ providedIn: 'root' })
export class PostHogService {
  private readonly platformId = inject(PLATFORM_ID);
  private initialized = false;

  get posthog(): typeof posthog | null {
    return isPlatformBrowser(this.platformId) && this.initialized ? posthog : null;
  }

  init(apiKey: string | undefined, options: Partial<PostHogConfig>): void {
    if (!apiKey?.trim() || !isPlatformBrowser(this.platformId) || this.initialized) {
      return;
    }

    posthog.init(apiKey.trim(), options);
    this.initialized = true;
  }
}
