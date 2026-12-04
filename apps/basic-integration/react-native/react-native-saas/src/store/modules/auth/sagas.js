import { takeLatest, all, call, put, select } from 'redux-saga/effects';
import AsyncStorage from '@react-native-async-storage/async-storage';
import toast from '../../../services/toast';
import api from '../../../services/api';
import NavigationService from '../../../services/navigation';
import { posthog } from '../../../config/posthog';
import { posthogLogger } from '../../../config/posthogLogger';
import { DEMO_TOKEN, isDemoMode, demoPermissions } from '../../../services/demoData';

import {
  signInSuccess,
  getPermissionsSuccess,
  initCheckSuccess,
} from './actions';

import { selectTeam } from '../teams/actions';

function createPseudonymousId(value) {
  let firstHash = 17;
  let secondHash = 23;

  for (let index = 0; index < value.length; index += 1) {
    const character = value.charCodeAt(index);
    firstHash = (firstHash * 31 + character) % 2147483647;
    secondHash = (secondHash * 37 + character) % 2147483629;
  }

  return `user_${firstHash.toString(36)}${secondHash.toString(36)}`;
}

function identifyUser(email) {
  const normalizedEmail = email?.trim().toLowerCase();

  if (!normalizedEmail) {
    return;
  }

  try {
    posthog?.identify(createPseudonymousId(normalizedEmail), {
      $set: {
        email: normalizedEmail,
      },
    });
  } catch (error) {
    console.warn('PostHog user identification failed', error);
  }
}

function resetAnalytics() {
  try {
    posthog?.reset();
  } catch (error) {
    console.warn('PostHog identity reset failed', error);
  }
}

function captureEvent(event, properties) {
  try {
    posthog?.capture(event, properties);
  } catch (error) {
    console.warn('PostHog event capture failed', error);
  }
}

export function* init() {
  const token = yield call([AsyncStorage, 'getItem'], '@Omni:token');

  if (token) {
    yield put(signInSuccess(token));
    // Grant permissions immediately in demo mode
    if (isDemoMode(token)) {
      yield put(getPermissionsSuccess(demoPermissions.roles, demoPermissions.permissions));
    }
  }

  const team = yield call([AsyncStorage, 'getItem'], '@Omni:team');

  if (team) {
    yield put(selectTeam(JSON.parse(team)));
  }

  yield put(initCheckSuccess());
}

export function* signIn({ payload }) {
  try {
    const { email, password } = payload;

    // Demo mode - login with demo@test.com / demo
    if (email === 'demo@test.com' && password === 'demo') {
      yield call([AsyncStorage, 'setItem'], '@Omni:token', DEMO_TOKEN);
      yield put(signInSuccess(DEMO_TOKEN));
      identifyUser(email);
      captureEvent('user_signed_in', { sign_in_method: 'demo' });
      posthogLogger.info('sign-in completed', { sign_in_method: 'demo' });
      // Grant all permissions immediately in demo mode
      yield put(getPermissionsSuccess(demoPermissions.roles, demoPermissions.permissions));
      toast.showSuccess('Welcome to demo mode!');
      NavigationService.navigate('Main');
      return;
    }

    const response = yield call(api.post, 'sessions', { email, password });

    yield call([AsyncStorage, 'setItem'], '@Omni:token', response.data.token);

    yield put(signInSuccess(response.data.token));
    identifyUser(email);
    captureEvent('user_signed_in', { sign_in_method: 'password' });
    posthogLogger.info('sign-in completed', { sign_in_method: 'password' });
    NavigationService.navigate('Main');
  } catch (err) {
    toast.showError('Invalid credentials');
  }
}

export function* signOut() {
  resetAnalytics();
  yield call([AsyncStorage, 'clear']);
  NavigationService.reset('SignIn');
}

export function* getPermissions() {
  const team = yield select(state => state.teams.active);
  const signedIn = yield select(state => state.auth.signedIn);
  const token = yield select(state => state.auth.token);

  if (!signedIn || !team) {
    return;
  }

  // Demo mode - grant full admin permissions
  if (isDemoMode(token)) {
    yield put(getPermissionsSuccess(demoPermissions.roles, demoPermissions.permissions));
    return;
  }

  const response = yield call(api.get, 'permissions');

  const { roles, permissions } = response.data;

  yield put(getPermissionsSuccess(roles, permissions));
}

export default all([
  takeLatest('@auth/SIGN_IN_REQUEST', signIn),
  takeLatest('@auth/SIGN_OUT', signOut),
  takeLatest('@auth/INIT_CHECK_SUCCESS', getPermissions),
]);
