import { Platform } from 'react-native';
import { getNativeAdV2Module } from './native';
import type { AdSdkConfig, AdSdkInitResult } from './types';

let initializedAppId: string | null = null;
let initializedWithMediation = false;
let initializationTask: Promise<AdSdkInitResult> | null = null;
let pendingMediation = false;

export const initializeAdSdk = async (
  config: AdSdkConfig
): Promise<AdSdkInitResult> => {
  if (!config.allowInitialization) {
    return { initialized: false, reused: false };
  }

  const useMediation =
    Platform.OS === 'android' ? config.useMediation : undefined;
  if (initializedAppId === config.appId) {
    if (
      useMediation !== undefined &&
      useMediation !== initializedWithMediation
    ) {
      throw new Error('请重启应用后修改 GroMore 初始化配置');
    }
    return { initialized: true, reused: true };
  }

  if (initializationTask) {
    if (useMediation !== undefined && useMediation !== pendingMediation) {
      throw new Error('SDK 正在使用另一种 GroMore 配置初始化');
    }
    return initializationTask;
  }

  pendingMediation = useMediation ?? false;
  initializationTask = (async () => {
    const initialized = await getNativeAdV2Module().initializeAdSdk(config);
    if (initialized) {
      initializedAppId = config.appId;
      initializedWithMediation = pendingMediation;
    }
    return { initialized, reused: false };
  })();

  try {
    return await initializationTask;
  } finally {
    initializationTask = null;
  }
};

export const resetAdSdkForTests = (): void => {
  initializedAppId = null;
  initializedWithMediation = false;
  initializationTask = null;
  pendingMediation = false;
};
