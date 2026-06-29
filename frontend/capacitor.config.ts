import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.laostyle.admin',
  appName: 'LaoStyle Admin',
  webDir: 'dist',
  server: {
    androidScheme: 'https'
  }
};

export default config;
