# PostHog is initialized once for the Rails process. The posthog-rails Railtie
# provides request, exception, and ActiveJob instrumentation.
PostHog::Rails.configure do |config|
  config.auto_capture_exceptions = true
  config.report_rescued_exceptions = true
  config.auto_instrument_active_job = true

  # Attribute controller errors to the authenticated, account-independent identity.
  config.capture_user_context = true
  config.current_user_method = :posthog_current_user
  config.user_id_method = :posthog_distinct_id
end

token = ENV["POSTHOG_PROJECT_TOKEN"]&.strip

if token.present?
  PostHog.init do |config|
    config.api_key = token
    config.host = ENV["POSTHOG_HOST"].presence if ENV["POSTHOG_HOST"].present?
    config.test_mode = true if Rails.env.test?
  end
elsif !Rails.env.production? && !Rails.env.test?
  Rails.logger.warn("POSTHOG_PROJECT_TOKEN variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once POSTHOG_PROJECT_TOKEN is configured")
end
