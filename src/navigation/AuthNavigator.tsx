import React, { useEffect, useState } from 'react';
import { BackHandler, View } from 'react-native';
import { LoginScreen } from '../screens/auth/LoginScreen';
import { RegisterScreen } from '../screens/auth/RegisterScreen';

type AuthStep = 'LOGIN' | 'REGISTER';

export const AuthNavigator: React.FC = () => {
  const [currentStep, setCurrentStep] = useState<AuthStep>('LOGIN');

  useEffect(() => {
    const onBackPress = () => {
      if (currentStep === 'REGISTER') {
        setCurrentStep('LOGIN');
        return true;
      }
      return false;
    };

    const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => subscription.remove();
  }, [currentStep]);

  return (
    <View style={{ flex: 1 }}>
      {currentStep === 'LOGIN' && (
        <LoginScreen
          onNavigateRegister={() => setCurrentStep('REGISTER')}
        />
      )}

      {currentStep === 'REGISTER' && (
        <RegisterScreen
          onNavigateLogin={() => setCurrentStep('LOGIN')}
        />
      )}
    </View>
  );
};
