import { useEffect, useRef } from "react";
import { View } from "react-native";
import { Stack, usePathname } from "expo-router";
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { PostHogProvider } from "posthog-react-native";

import { Colors } from "@/constants/Colors";
import { posthog } from "@/lib/posthog";

const queryClient = new QueryClient();

export default function Layout() {
  const safeArea = useSafeAreaInsets();
  const pathname = usePathname();
  const previousScreen = useRef<string | null>(null);

  useEffect(() => {
    const screenName = pathname.startsWith("/users/")
      ? "/users/[userId]"
      : /^\/\d+$/.test(pathname)
        ? "/[itemId]"
        : pathname;

    if (previousScreen.current !== screenName) {
      posthog?.screen(screenName, {
        previous_screen: previousScreen.current,
      });
      previousScreen.current = screenName;
    }
  }, [pathname]);

  const appTree = (
    <Stack
      screenOptions={{
        headerBackground: () => (
          <View
            style={{
              backgroundColor: Colors.accent,
              height: safeArea.top,
            }}
          />
        ),
        headerTintColor: "#f1f1f1",
        headerBackButtonDisplayMode: "minimal",
        headerStyle: {
          backgroundColor: Colors.accent,
        },
      }}
    />
  );

  return (
    <QueryClientProvider client={queryClient}>
      <SafeAreaProvider style={{ backgroundColor: "#fff5ee" }}>
        {posthog ? (
          <PostHogProvider client={posthog}>{appTree}</PostHogProvider>
        ) : (
          appTree
        )}
      </SafeAreaProvider>
    </QueryClientProvider>
  );
}
