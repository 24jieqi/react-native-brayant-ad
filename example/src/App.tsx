import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import {
  createAdRequest,
  FeedAd,
  initializeAdSdk,
  preloadInterstitialAd,
  preloadRewardedAd,
  requestPermission,
  showInterstitialAd,
  showRewardedAd,
} from 'react-native-brayant-ad';
import type { AdEvent, AdRequest } from 'react-native-brayant-ad';

const APP_ID = '替换为穿山甲 App ID';
const GROMORE_TEST_APP_ID = '5940161';
const GROMORE_TEST_SLOT_ID = '104954158';
const REWARDED_SLOT_ID = '替换为激励视频代码位';
const INTERSTITIAL_SLOT_ID = '替换为新插屏代码位';
const showMediationDemo = Platform.OS === 'android' && __DEV__;
const PAGE_PADDING = 24;

export default function App() {
  const [initialized, setInitialized] = useState(false);
  const [initializing, setInitializing] = useState(false);
  const [message, setMessage] = useState('等待 SDK 初始化');
  const [appId, setAppId] = useState(GROMORE_TEST_APP_ID);
  const [mediationSlotId, setMediationSlotId] = useState(GROMORE_TEST_SLOT_ID);
  const [feedRequest, setFeedRequest] = useState<AdRequest>();
  const [feedMessage, setFeedMessage] = useState('等待请求信息流广告');
  const { width } = useWindowDimensions();

  const rewardedRequest = useMemo(
    () =>
      createAdRequest({
        format: 'rewarded',
        slotIds: [REWARDED_SLOT_ID],
        scene: 'example-reward',
        reward: {
          userId: 'example-user-001',
          rewardName: '金币',
          rewardAmount: 100,
          extra: JSON.stringify({ orderId: 'example-order-001' }),
        },
      }),
    []
  );

  const interstitialRequest = useMemo(
    () =>
      createAdRequest({
        format: 'interstitial',
        slotIds: [INTERSTITIAL_SLOT_ID],
        scene: 'example-level-complete',
      }),
    []
  );

  const startSdk = useCallback(async (id: string) => {
    setInitializing(true);
    setMessage('正在初始化 SDK');
    try {
      const result = await initializeAdSdk({
        appId: id,
        appName: 'BrayantAd Example',
        debug: __DEV__,
        allowInitialization: true,
        useMediation: showMediationDemo ? true : undefined,
      });
      if (result.initialized) {
        if (!showMediationDemo) {
          requestPermission();
        }
        setInitialized(true);
        setMessage('SDK 初始化完成');
      } else {
        setMessage('SDK 未完成初始化');
      }
    } catch (error) {
      setMessage(`SDK 初始化失败：${String(error)}`);
    } finally {
      setInitializing(false);
    }
  }, []);

  useEffect(() => {
    if (!showMediationDemo) {
      startSdk(APP_ID);
    }
  }, [startSdk]);

  const requestFeed = () => {
    setFeedMessage('正在加载信息流广告');
    setFeedRequest(
      createAdRequest({
        format: 'feed',
        slotIds: [mediationSlotId.trim()],
        scene: 'example-gromore-feed',
        size: { width: Math.max(1, Math.floor(width - PAGE_PADDING * 2)) },
      })
    );
  };

  const handleFeedEvent = (event: AdEvent) => {
    if (event.action === 'click') {
      return;
    }
    if (event.state === 'rendered') {
      setFeedMessage((previous) =>
        previous === '正在加载信息流广告'
          ? '广告已渲染，等待实际曝光'
          : previous
      );
    } else if (event.state === 'presented') {
      const { requestId, slotId, mediation } = event;
      console.log('GroMore 信息流曝光', { requestId, slotId, mediation });
      setFeedMessage(
        mediation
          ? `聚合位 ${slotId}\n曝光来源 ${mediation.network}\n来源代码位 ${mediation.slotId}`
          : `聚合位 ${slotId} 已曝光，SDK 未返回完整来源信息`
      );
    } else if (event.state === 'terminal') {
      if (event.error) {
        setFeedMessage(`信息流失败：${event.error.message}`);
      } else {
        setFeedMessage('信息流广告已关闭');
      }
      setFeedRequest(undefined);
    }
  };

  const preloadRewarded = async () => {
    try {
      const token = await preloadRewardedAd(rewardedRequest);
      setMessage(`激励视频预加载完成：${token.slotId}`);
    } catch (error) {
      setMessage(`激励视频预加载失败：${String(error)}`);
    }
  };

  const presentRewarded = async () => {
    try {
      const result = await showRewardedAd({
        request: rewardedRequest,
        loadTimeoutMs: 10_000,
        onEvent: (event) => console.log('Rewarded event', event),
      });
      if (result.reward?.valid) {
        // 业务必须依据奖励校验结果发奖，不能只判断广告关闭或视频播放完成。
        setMessage(
          `奖励有效：${result.reward.amount} ${result.reward.name ?? ''}`
        );
        return;
      }
      setMessage(`未获得奖励，广告状态：${result.status}`);
    } catch (error) {
      setMessage(`激励视频调用失败：${String(error)}`);
    }
  };

  const preloadInterstitial = async () => {
    try {
      const token = await preloadInterstitialAd(interstitialRequest);
      setMessage(`新插屏预加载完成：${token.slotId}`);
    } catch (error) {
      setMessage(`新插屏预加载失败：${String(error)}`);
    }
  };

  const presentInterstitial = async () => {
    try {
      const result = await showInterstitialAd({
        request: interstitialRequest,
        loadTimeoutMs: 10_000,
        onEvent: (event) => console.log('Interstitial event', event),
      });
      setMessage(`新插屏结束：${result.status}`);
    } catch (error) {
      setMessage(`新插屏调用失败：${String(error)}`);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.title}>穿山甲 v2 广告示例</Text>
        <Text style={styles.status}>{message}</Text>
        {showMediationDemo && (
          <View style={styles.group}>
            <Text style={styles.sectionTitle}>GroMore 信息流</Text>
            <TextInput
              accessibilityLabel="GroMore 应用 ID"
              editable={!initialized && !initializing}
              keyboardType="number-pad"
              onChangeText={setAppId}
              placeholder="GroMore 应用 ID"
              style={styles.input}
              value={appId}
            />
            <ActionButton
              label="初始化 GroMore"
              disabled={
                initialized || initializing || !/^5\d{6}$/.test(appId.trim())
              }
              onPress={() => startSdk(appId.trim())}
            />
            <TextInput
              accessibilityLabel="GroMore 聚合广告位 ID"
              keyboardType="number-pad"
              onChangeText={setMediationSlotId}
              placeholder="GroMore 聚合广告位 ID"
              style={styles.input}
              value={mediationSlotId}
            />
            <ActionButton
              label="请求信息流广告"
              disabled={!initialized || !/^1\d+$/.test(mediationSlotId.trim())}
              onPress={requestFeed}
            />
            <Text style={styles.card}>内容一 · 示例列表</Text>
            {feedRequest && (
              <FeedAd
                key={feedRequest.requestId}
                request={feedRequest}
                candidateTimeoutMs={15000}
                onEvent={handleFeedEvent}
              />
            )}
            <Text style={styles.card}>内容二 · 示例列表</Text>
            <Text style={styles.status}>{feedMessage}</Text>
          </View>
        )}
        <View style={styles.group}>
          <ActionButton
            label="预加载激励视频"
            disabled={!initialized}
            onPress={preloadRewarded}
          />
          <ActionButton
            label="展示激励视频"
            disabled={!initialized}
            onPress={presentRewarded}
          />
        </View>
        <View style={styles.group}>
          <ActionButton
            label="预加载新插屏"
            disabled={!initialized}
            onPress={preloadInterstitial}
          />
          <ActionButton
            label="展示新插屏"
            disabled={!initialized}
            onPress={presentInterstitial}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function ActionButton({
  label,
  disabled,
  onPress,
}: {
  label: string;
  disabled: boolean;
  onPress: () => void | Promise<void>;
}) {
  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      style={[styles.button, disabled && styles.buttonDisabled]}
    >
      <Text style={styles.buttonText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#f5f6f8' },
  container: { padding: PAGE_PADDING, gap: 20 },
  title: { fontSize: 24, fontWeight: '700', color: '#111827' },
  sectionTitle: { fontSize: 18, fontWeight: '600', color: '#111827' },
  status: { minHeight: 48, color: '#374151', lineHeight: 22 },
  group: { gap: 12 },
  input: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 10,
    paddingHorizontal: 12,
    color: '#111827',
  },
  card: { backgroundColor: '#ffffff', color: '#111827', padding: 16 },
  button: {
    backgroundColor: '#2563eb',
    borderRadius: 10,
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  buttonDisabled: { opacity: 0.4 },
  buttonText: { color: '#ffffff', fontSize: 16, textAlign: 'center' },
});
