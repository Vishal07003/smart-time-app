import { AppRegistry } from 'react-native';
import { getMessaging, setBackgroundMessageHandler } from '@react-native-firebase/messaging';
import App from './App';
import { name as appName } from './app.json';

// Register background handler for FCM messages
try {
  const messagingInstance = getMessaging();
  setBackgroundMessageHandler(messagingInstance, async remoteMessage => {
    console.log('FCM Message handled in the background!', remoteMessage?.messageId);
  });
} catch (e) {
  console.log('FCM background handler setup info:', e);
}

AppRegistry.registerComponent(appName, () => App);


