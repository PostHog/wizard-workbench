import type { APIRoute } from 'astro';
import { getPostHogLogLogger } from '../../lib/posthog-logs';

export const prerender = false;

interface ContactFormData {
  name: string;
  email: string;
  company?: string;
  interest: string;
  message: string;
}

export const POST: APIRoute = async ({ request }) => {
  try {
    const data: ContactFormData = await request.json();

    // Validate required fields
    if (!data.name || !data.email || !data.interest || !data.message) {
      getPostHogLogLogger()?.emit({
        severityText: 'WARN',
        body: 'contact form rejected',
        attributes: { route: '/api/contact', outcome: 'validation_failed' },
      });
      return new Response(
        JSON.stringify({ error: 'Please fill in all required fields.' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(data.email)) {
      getPostHogLogLogger()?.emit({
        severityText: 'WARN',
        body: 'contact form rejected',
        attributes: { route: '/api/contact', outcome: 'validation_failed' },
      });
      return new Response(
        JSON.stringify({ error: 'Please enter a valid email address.' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // In a real app, you would:
    // 1. Send to a CRM or email service
    // 2. Store in a database
    // 3. Trigger notifications

    console.log('Contact form submission:', {
      name: data.name,
      email: data.email,
      company: data.company || 'N/A',
      interest: data.interest,
      message: data.message,
      timestamp: new Date().toISOString(),
    });

    getPostHogLogLogger()?.emit({
      severityText: 'INFO',
      body: 'contact form processed',
      attributes: { route: '/api/contact', outcome: 'success' },
    });

    return new Response(
      JSON.stringify({
        message: 'Thank you! We\'ll be in touch within 24 hours.',
        success: true
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Contact form error:', error);
    getPostHogLogLogger()?.emit({
      severityText: 'ERROR',
      body: 'contact form processing failed',
      attributes: { route: '/api/contact', outcome: 'server_error' },
    });
    return new Response(
      JSON.stringify({ error: 'Server error. Please try again later.' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
};
