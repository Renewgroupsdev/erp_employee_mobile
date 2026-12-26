/**
 * @format
 */

import { AppRegistry } from 'react-native';
import { enableFreeze } from 'react-native-screens';
import App from './App';
import { name as appName } from './app.json';
import { PushService } from './src/core/push/pushService';

// Frozen (hidden) screens skip rendering: faster navigation
enableFreeze(true);

PushService.registerBackgroundHandler();

AppRegistry.registerComponent(appName, () => App);
