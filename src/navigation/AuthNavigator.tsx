import React, { useState } from 'react';
import { View } from 'react-native';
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
          onNavigateLogin={() => setCurrentStep('LOGIN')}
        />
      )}
    </View>
  );
};
