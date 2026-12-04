/**
 * @format
 */

import { AppRegistry } from 'react-native';
import { enableFreeze } from 'react-native-screens';
import App from './App';
import { name as appName } from './app.json';

// Frozen (hidden) screens skip rendering: faster navigation
enableFreeze(true);

AppRegistry.registerComponent(appName, () => App);
