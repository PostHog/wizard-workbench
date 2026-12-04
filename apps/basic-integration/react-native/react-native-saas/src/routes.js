import React, { useEffect, useRef } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useSelector } from 'react-redux';
import { PostHogProvider, usePostHog } from 'posthog-react-native';

import { isPostHogConfigured, posthogHost, posthogProjectToken } from './config/posthog';
import Main from './pages/Main';
import SignIn from './pages/SignIn';
import NavigationService from './services/navigation';

const Stack = createNativeStackNavigator();

function PostHogIdentity() {
  const { signedIn, email } = useSelector(state => state.auth);
  const posthog = usePostHog();
  const identifiedEmail = useRef(null);
  const wasSignedIn = useRef(signedIn);

  useEffect(() => {
    if (signedIn && email && identifiedEmail.current !== email) {
      // The authentication API exposes no stable user ID, so email is the only available fallback.
      posthog?.identify(email, {
        $set: { email },
      });
      posthog?.logger.info('authenticated session established', {
        event: 'authenticated_session_established',
      });
      identifiedEmail.current = email;
    }

    if (!signedIn && wasSignedIn.current) {
      posthog?.logger.info('authenticated session ended', {
        event: 'authenticated_session_ended',
      });
      posthog?.reset();
      identifiedEmail.current = null;
    }

    wasSignedIn.current = signedIn;
  }, [email, posthog, signedIn]);

  return null;
}

export default function Routes({ initialRouteName }) {
  const appTree = (
    <Stack.Navigator
      initialRouteName={initialRouteName}
      screenOptions={{ headerShown: false }}
    >
      <Stack.Screen name="SignIn" component={SignIn} />
      <Stack.Screen name="Main" component={Main} />
    </Stack.Navigator>
  );

  return (
    <NavigationContainer ref={NavigationService.navigationRef}>
      {isPostHogConfigured ? (
        <PostHogProvider
          projectToken={posthogProjectToken}
          options={{
            host: posthogHost,
            captureAppLifecycleEvents: true,
            logs: {
              serviceName: 'react-native-saas',
              environment: __DEV__ ? 'development' : 'production',
            },
            errorTracking: {
              autocapture: {
                uncaughtExceptions: true,
                unhandledRejections: true,
                console: [],
              },
            },
          }}
        >
          <PostHogIdentity />
          {appTree}
        </PostHogProvider>
      ) : (
        appTree
      )}
    </NavigationContainer>
  );
}
