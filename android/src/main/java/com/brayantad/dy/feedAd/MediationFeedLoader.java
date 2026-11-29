package com.brayantad.dy.feedAd;

import com.bytedance.sdk.openadsdk.AdSlot;
import com.bytedance.sdk.openadsdk.TTAdLoadType;
import com.bytedance.sdk.openadsdk.TTAdNative;
import com.bytedance.sdk.openadsdk.mediation.ad.MediationAdSlot;

public final class MediationFeedLoader {
  private MediationFeedLoader() {}

  public static void load(
    TTAdNative adNative,
    String slotId,
    int width,
    TTAdLoadType loadType,
    TTAdNative.FeedAdListener listener
  ) {
    AdSlot slot = new AdSlot.Builder()
      .setCodeId(slotId)
      .setAdCount(1)
      .setExpressViewAcceptedSize(width, 0)
      .setAdLoadType(loadType)
      .setMediationAdSlot(new MediationAdSlot.Builder().build())
      .build();
    adNative.loadFeedAd(slot, listener);
  }
}
