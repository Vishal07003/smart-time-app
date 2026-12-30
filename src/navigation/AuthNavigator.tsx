import React, { useEffect, useState } from 'react';
import { BackHandler, View } from 'react-native';
import { LoginScreen } from '../screens/auth/LoginScreen';
import { RegisterScreen } from '../screens/auth/RegisterScreen';
import { VerifyEmailScreen } from '../screens/auth/VerifyEmailScreen';

type AuthStep = 'LOGIN' | 'REGISTER' | 'VERIFY';

export const AuthNavigator: React.FC = () => {
  const [currentStep, setCurrentStep] = useState<AuthStep>('LOGIN');
  const [verifyEmail, setVerifyEmail] = useState<string>('');

  const navigateToVerify = (email?: string) => {
    if (email) {
      setVerifyEmail(email);
    }
    setCurrentStep('VERIFY');
  };

  useEffect(() => {
    const onBackPress = () => {
      if (currentStep === 'VERIFY') {
        setCurrentStep('REGISTER');
        return true;
      }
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
          onNavigateVerify={navigateToVerify}
        />
      )}

      {currentStep === 'REGISTER' && (
        <RegisterScreen
          onNavigateLogin={() => setCurrentStep('LOGIN')}
          onNavigateVerify={navigateToVerify}
        />
      )}

      {currentStep === 'VERIFY' && (
        <VerifyEmailScreen
          initialEmail={verifyEmail}
          onNavigateBack={() => setCurrentStep('REGISTER')}
          onNavigateLogin={() => setCurrentStep('LOGIN')}
        />
      )}
    </View>
  );
};
