import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.vokaloop.app',
  appName: 'notecatus',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 2000,
      backgroundColor: '#F5F2EA',
      showSpinner: false,
      androidScaleType: 'CENTER_CROP',
    },
    StatusBar: {
      style: 'dark',
      backgroundColor: '#F5F2EA',
      overlaysWebView: false,
    },
    Browser: {},
  },
};

export default config;