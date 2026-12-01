<script lang="ts">
  import { invalidate } from "$app/navigation"
  import { env } from "$env/dynamic/public"
  import posthog from "posthog-js"
  import { onMount } from "svelte"

  let { data, children } = $props()
  let identifiedUserId: string | null = null

  let { supabase, session } = $state(data)
  $effect(() => {
    ;({ supabase, session } = data)
  })

  function identifyUser(user: { id: string; email?: string }) {
    if (!env.PUBLIC_POSTHOG_PROJECT_TOKEN?.trim() || !user.id) {
      return
    }

    if (identifiedUserId && identifiedUserId !== user.id) {
      posthog.reset()
    }

    posthog.identify(user.id, user.email ? { email: user.email } : undefined)
    identifiedUserId = user.id
  }

  onMount(() => {
    // `data.user` comes from the server-validated Supabase session, so `id` is the stable auth UUID.
    if (data.user?.id) {
      identifyUser(data.user)
    }

    const { data: authListener } = supabase.auth.onAuthStateChange(
      (event, nextSession) => {
        if (event === "SIGNED_OUT") {
          if (identifiedUserId) {
            posthog.reset()
            identifiedUserId = null
          }
        } else if (event === "SIGNED_IN" && nextSession?.user.id) {
          identifyUser(nextSession.user)
        }

        if (nextSession?.expires_at !== session?.expires_at) {
          invalidate("supabase:auth")
        }
      },
    )

    return () => authListener.subscription.unsubscribe()
  })
</script>

{@render children?.()}
