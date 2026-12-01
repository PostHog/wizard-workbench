import { HttpErrorResponse } from '@angular/common/http';
import { ErrorHandler, Injectable, Provider, inject } from '@angular/core';
import { PostHogService } from '@core/services';

@Injectable({ providedIn: 'root' })
class PostHogErrorHandler extends ErrorHandler {
  private readonly posthogService = inject(PostHogService);

  override handleError(error: unknown): void {
    const extractedError = extractError(error);

    if (extractedError) {
      this.posthogService.posthog?.captureException(extractedError);
    }

    super.handleError(error);
  }
}

function extractError(errorCandidate: unknown): Error | string | null {
  const error = unwrapZoneError(errorCandidate);

  if (error instanceof HttpErrorResponse) {
    return error.error instanceof Error ? error.error : error.message;
  }

  return error instanceof Error || typeof error === 'string' ? error : null;
}

function unwrapZoneError(error: unknown): unknown {
  return error && typeof error === 'object' && 'ngOriginalError' in error
    ? (error as { ngOriginalError: unknown }).ngOriginalError
    : error;
}

export function providePostHogErrorHandler(): Provider {
  return {
    provide: ErrorHandler,
    useClass: PostHogErrorHandler,
  };
}
