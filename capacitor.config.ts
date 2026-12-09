import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.vokaloop.app',
  appName: 'VokaLoop',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 2000,
      backgroundColor: '#faf7f2',
      showSpinner: false,
      androidScaleType: 'CENTER_CROP',
    },
    StatusBar: {
      style: 'dark',
      backgroundColor: '#faf7f2',
      overlaysWebView: false,
    },
    Browser: {},
  },
};

export default config;