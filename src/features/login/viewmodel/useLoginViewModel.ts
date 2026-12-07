import { useCallback, useEffect, useRef, useState } from 'react';
import { Keyboard } from 'react-native';
import { AppAlert } from '../../../shared/alert';

import { useApi } from '../../../core/hooks/useApi';
import { SessionStorage } from '../../../core/storage/sessionStorage';
import { LOGIN_DEVICE_INFO } from '../../../core/constants/appConstants';
import {
  Coordinates,
  LocationError,
  LocationService,
  toLocationError,
  useCurrentLocation,
} from '../../../core/location';
import { NavPlan } from '../../../navigation/dynamic/navPlan';
import type { AuthTextFieldHandle } from '../../../shared/components/AuthTextField';
import { AuthService } from '../service/authService';
import { AttendanceService } from '../../attendance/service/attendanceService';
import { LoginFormErrors } from '../model/auth.types';
import {
  hasErrors,
  validateIdentifier,
  validateLoginForm,
  validatePassword,
} from '../model/loginValidation';

type Field = 'identifier' | 'password';

export const useLoginViewModel = () => {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [touched, setTouched] = useState<Record<Field, boolean>>({
    identifier: false,
    password: false,
  });
  const [errors, setErrors] = useState<LoginFormErrors>({});
  // Message when the server answers "success: false"
  const [loginMessage, setLoginMessage] = useState<string | undefined>();
  // true only when Log in has to WAIT for the location
  const [locating, setLocating] = useState(false);

  // Location starts loading as soon as the Login screen opens
  const location = useCurrentLocation();
  const { getCoords, hasFreshCoords, load: reloadLocation } = location;

  const identifierRef = useRef<AuthTextFieldHandle>(null);
  const passwordRef = useRef<AuthTextFieldHandle>(null);
  const submittingRef = useRef(false);

  const login = useApi(AuthService.login);
  const { error: serverError, reset: resetServerError, execute: executeLogin } = login;

  // ---- Prefill remembered ID ----
  useEffect(() => {
    let active = true;
    SessionStorage.getRememberedId().then(savedId => {
      if (active && savedId) {
        setIdentifier(prev => prev || savedId); // never overwrite what the user typed
        setRemember(true);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const clearServerMessages = useCallback(() => {
    if (serverError) {
      resetServerError();
    }
    setLoginMessage(undefined);
  }, [serverError, resetServerError]);

  // ---- Change handlers (live validation after first blur) ----
  const onChangeIdentifier = useCallback(
    (text: string) => {
      setIdentifier(text);
      if (touched.identifier) {
        setErrors(prev => ({ ...prev, identifier: validateIdentifier(text) }));
      }
      clearServerMessages();
    },
    [touched.identifier, clearServerMessages],
  );

  const onChangePassword = useCallback(
    (text: string) => {
      setPassword(text);
      if (touched.password) {
        setErrors(prev => ({ ...prev, password: validatePassword(text) }));
      }
      clearServerMessages();
    },
    [touched.password, clearServerMessages],
  );

  // ---- Blur handlers (validate when leaving a field) ----
  const onBlurIdentifier = useCallback(() => {
    setTouched(prev => ({ ...prev, identifier: true }));
    setErrors(prev => ({ ...prev, identifier: validateIdentifier(identifier) }));
  }, [identifier]);

  const onBlurPassword = useCallback(() => {
    setTouched(prev => ({ ...prev, password: true }));
    setErrors(prev => ({ ...prev, password: validatePassword(password) }));
  }, [password]);

  // ---- Toggles ----
  const toggleShowPassword = useCallback(() => setShowPassword(v => !v), []);
  const toggleRemember = useCallback(() => setRemember(v => !v), []);
  const focusPassword = useCallback(() => passwordRef.current?.focus(), []);

  // ---- Location problems: message + Settings shortcut when blocked ----
  // (the message itself is shown in the location row under the button)
  const handleLocationError = useCallback((error: LocationError) => {
    if (error.type === 'blocked') {
      AppAlert.show('Location permission needed', error.message, [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Open Settings', onPress: () => LocationService.openSettings() },
      ]);
    }
  }, []);

  // ---- Submit ----
  const onSubmit = useCallback(async () => {
    if (submittingRef.current) {
      return; // block double taps
    }

    const formErrors = validateLoginForm(identifier, password);
    setTouched({ identifier: true, password: true });
    setErrors(formErrors);
    setLoginMessage(undefined);

    if (hasErrors(formErrors)) {
      // Jump to the first field with a problem
      if (formErrors.identifier) {
        identifierRef.current?.focus();
      } else {
        passwordRef.current?.focus();
      }
      return;
    }

    Keyboard.dismiss();
    submittingRef.current = true;

    try {
      const id = identifier.trim();

      // 1. Location: already saved when the screen opened -> no waiting.
      //    Only if it's missing / too old do we read it again here.
      // let coords: Coordinates;
      // const mustWait = !hasFreshCoords();
      // if (mustWait) {
      //   setLocating(true);
      // }
      // try {
      //   coords = await getCoords();
      // } catch (error) {
      //   handleLocationError(toLocationError(error));
      //   return;
      // } finally {
      //   if (mustWait) {
      //     setLocating(false);
      //   }
      // }

      // 2. Login with the real location
      const result = await executeLogin({
        emp_code: id,
        password,
        ...LOGIN_DEVICE_INFO,
        latitude: 0, // coords.latitude,
        longitude: 0, // coords.longitude,
      });

      if (!result) {
        return; // network / server error: shown by useApi
      }

      // 3. API answered: check it says success
      const session = AuthService.parseLoginResponse(result);

      if (!session.ok) {
        setLoginMessage(session.message);
        return;
      }

      // The user object carries the role. If the API sent only a top-level role,
      // keep it on the user so a restored session resolves the same role.
      // A roles list sent outside the user object is kept on the user too.
      const baseUser =
        session.user ??
        (session.role || session.roles ? { role: session.role } : undefined);
      const user =
        baseUser && session.roles && !baseUser.roles
          ? { ...baseUser, roles: session.roles }
          : baseUser;

      // 4. Save token (sent as Bearer on every other API) + refresh token + remembered ID
      // Role id (data.role_id) is stored and sent as "X-Role-Id" header on every API
      await AuthService.startSession(
        session.token,
        id,
        remember,
        session.refreshToken,
        user,
        session.roleId,
        session.access,
      );

      // Login time + location for the Attendance history (runs in the background)
      AttendanceService.recordLogin(location.coords).catch(() => undefined);

      // 5. Open the tabs (one dashboard for everyone)
      await NavPlan.open(session.navConfig, session.access);
    } finally {
      submittingRef.current = false;
    }
  }, [
    identifier,
    password,
    remember,
    executeLogin,
    location.coords,
    handleLocationError,
    hasFreshCoords,
    getCoords,
  ]);

  // ---- Location row under the button ----
  const locationError = location.error;
  const isLocationBlocked = locationError?.type === 'blocked';

  const onLocationAction = useCallback(() => {
    if (isLocationBlocked) {
      LocationService.openSettings();
    } else {
      reloadLocation().catch(() => undefined);
    }
  }, [isLocationBlocked, reloadLocation]);

  const locationMessage =
    location.status === 'ready'
      ? 'Location ready'
      : location.status === 'loading'
      ? 'Getting your location…'
      : location.status === 'error'
      ? locationError?.message
      : undefined;

  const locationActionLabel =
    location.status === 'error'
      ? isLocationBlocked
        ? 'Open Settings'
        : 'Try again'
      : undefined;

  const onForgotPassword = useCallback(() => {
    AppAlert.show(
      'Forgot password?',
      'Contact your administrator or HR team to reset your password.',
    );
  }, []);

  // ---- Errors shown on screen ----
  const isCredentialError = serverError?.type === 'unauthorized';

  const passwordError =
    errors.password ??
    (isCredentialError ? 'Incorrect username or password.' : undefined);

  const generalError =
    loginMessage ??
    (serverError && !isCredentialError && !serverError.isCancelled
      ? serverError.message
      : undefined);

  return {
    // values
    identifier,
    password,
    remember,
    showPassword,
    isLoading: locating || login.loading,
    loadingText: locating ? 'Getting location…' : 'Logging in…',

    // location (loaded when the screen opens)
    locationStatus: location.status,
    locationMessage,
    locationActionLabel,
    onLocationAction,

    // errors
    identifierError: errors.identifier,
    passwordError,
    generalError,

    // refs
    identifierRef,
    passwordRef,

    // actions
    onChangeIdentifier,
    onChangePassword,
    onBlurIdentifier,
    onBlurPassword,
    toggleShowPassword,
    toggleRemember,
    focusPassword,
    onSubmit,
    onForgotPassword,
  };
};
