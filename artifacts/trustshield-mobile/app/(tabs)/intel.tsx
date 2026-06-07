import React from "react";
import {
  Platform,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import {
  useGetIntelFeed,
  useGetIntelRising,
} from "@workspace/api-client-react";
import {
  buildUnifiedIntel,
  HOT_THRESHOLD,
  CATEGORY_LABEL,
  type ScamCategory,
} from "@workspace/intelligence";

import { useColors } from "@/hooks/useColors";

type IconName = React.ComponentProps<typeof Feather>["name"];

const CATEGORY_ICON: Record<ScamCategory, IconName> = {
  PHISHING: "shield-off",
  FRAUD: "credit-card",
  IMPERSONATION: "user-x",
  JOB_SCAM: "briefcase",
  OTP_SCAM: "key",
  FAKE_SUPPORT: "headphones",
  BUSINESS_PARTNERSHIP: "briefcase",
  CRYPTO_SCAM: "trending-up",
  ROMANCE_SCAM: "heart",
  GIVEAWAY_SCAM: "gift",
  AI_IMPERSONATION: "cpu",
  MOBILE_MONEY_SCAM: "smartphone",
  GRANT_SCAM: "award",
  ADVANCE_FEE_SCAM: "dollar-sign",
  SIM_SWAP: "refresh-cw",
  WHATSAPP_HIJACK: "message-circle",
  ELECTRICITY_SCAM: "zap",
  SHOPPING_FRAUD: "shopping-cart",
  PARCEL_SCAM: "package",
  GENERIC_THREAT: "alert-triangle",
};

export default function IntelScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { data: feed, isFetching, refetch } = useGetIntelFeed();
  const { data: risingFeed, refetch: refetchRising } = useGetIntelRising();

  const intel = buildUnifiedIntel(feed?.trending, risingFeed?.rising);
  const updatedAt = feed?.updatedAt ? new Date(feed.updatedAt) : null;

  const webBottomPad = Platform.OS === "web" ? 84 : 90;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={{
        paddingTop: insets.top + (Platform.OS === "web" ? 67 : 16),
        paddingBottom: insets.bottom + webBottomPad,
        paddingHorizontal: 18,
      }}
      refreshControl={
        <RefreshControl
          refreshing={isFetching}
          onRefresh={() => {
            void refetch();
            void refetchRising();
          }}
          tintColor={c.mutedForeground}
        />
      }
    >
      <View style={{ marginBottom: 22 }}>
        <View
          style={{
            width: 44,
            height: 44,
            borderRadius: 22,
            backgroundColor: c.cautionBg,
            alignItems: "center",
            justifyContent: "center",
            marginBottom: 12,
          }}
        >
          <Feather name="radio" size={20} color={c.caution} />
        </View>
        <Text
          style={{
            color: c.foreground,
            fontFamily: "Inter_700Bold",
            fontSize: 26,
            lineHeight: 32,
          }}
        >
          Intelligence Feed
        </Text>
        <Text
          style={{
            color: c.mutedForeground,
            fontFamily: "Inter_400Regular",
            fontSize: 14,
            lineHeight: 20,
            marginTop: 4,
          }}
        >
          Live scam activity from community reports in the last 24 hours.
        </Text>
        {updatedAt && (
          <Text
            style={{
              color: c.mutedForeground,
              fontFamily: "Inter_400Regular",
              fontSize: 11,
              marginTop: 8,
            }}
          >
            Updated{" "}
            {updatedAt.toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </Text>
        )}
      </View>

      <SectionHeader label="Trending scams" />
      <View style={{ gap: 10, marginBottom: 24 }}>
        {intel.trending.length === 0 ? (
          <View
            style={{
              backgroundColor: c.card,
              borderColor: c.border,
              borderWidth: 1,
              borderStyle: "dashed",
              borderRadius: 14,
              padding: 20,
              alignItems: "center",
            }}
          >
            <Text
              style={{
                color: c.mutedForeground,
                fontFamily: "Inter_400Regular",
                fontSize: 13,
                textAlign: "center",
                lineHeight: 19,
              }}
            >
              No trending data yet. As people report scams, you&apos;ll see
              what&apos;s spiking here.
            </Text>
          </View>
        ) : (
          intel.trending.map((item) => {
            const isHot = item.count >= HOT_THRESHOLD;
            const accent = isHot ? c.danger : c.caution;
            const accentBg = isHot ? c.dangerBg : c.cautionBg;
            const accentBorder = isHot ? c.dangerBorder : c.cautionBorder;
            return (
              <View
                key={item.category}
                style={{
                  backgroundColor: c.card,
                  borderColor: c.border,
                  borderWidth: 1,
                  borderRadius: 14,
                  padding: 14,
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 12,
                }}
              >
                <View
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 19,
                    backgroundColor: c.background,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Feather
                    name={CATEGORY_ICON[item.category]}
                    size={17}
                    color={accent}
                  />
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text
                    style={{
                      color: c.foreground,
                      fontFamily: "Inter_600SemiBold",
                      fontSize: 15,
                    }}
                  >
                    {CATEGORY_LABEL[item.category]}
                  </Text>
                  <Text
                    style={{
                      color: c.mutedForeground,
                      fontFamily: "Inter_400Regular",
                      fontSize: 12,
                      marginTop: 2,
                    }}
                  >
                    {item.count} report{item.count === 1 ? "" : "s"} in last
                    24h
                  </Text>
                </View>
                <View
                  style={{
                    paddingHorizontal: 8,
                    paddingVertical: 4,
                    borderRadius: 999,
                    backgroundColor: accentBg,
                    borderWidth: 1,
                    borderColor: accentBorder,
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 4,
                  }}
                >
                  {isHot && (
                    <Feather name="trending-up" size={11} color={accent} />
                  )}
                  <Text
                    style={{
                      color: accent,
                      fontFamily: "Inter_700Bold",
                      fontSize: 11,
                      letterSpacing: 0.4,
                    }}
                  >
                    {isHot ? "HOT" : "ACTIVE"}
                  </Text>
                </View>
              </View>
            );
          })
        )}
      </View>

      {intel.rising.length > 0 && (
        <>
          <SectionHeader label="Rising threats" />
          <View style={{ gap: 10, marginBottom: 24 }}>
            {intel.rising.map((item) => {
              const up = item.change > 0;
              const flat = item.change === 0;
              const accent = flat
                ? c.mutedForeground
                : up
                  ? c.danger
                  : c.safe;
              const accentBg = flat
                ? c.background
                : up
                  ? c.dangerBg
                  : c.safeBg;
              const accentBorder = flat
                ? c.border
                : up
                  ? c.dangerBorder
                  : c.safeBorder;
              return (
                <View
                  key={item.category}
                  style={{
                    backgroundColor: c.card,
                    borderColor: c.border,
                    borderWidth: 1,
                    borderRadius: 14,
                    padding: 14,
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 12,
                  }}
                >
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text
                      style={{
                        color: c.foreground,
                        fontFamily: "Inter_600SemiBold",
                        fontSize: 15,
                      }}
                    >
                      {CATEGORY_LABEL[item.category]}
                    </Text>
                    <Text
                      style={{
                        color: c.mutedForeground,
                        fontFamily: "Inter_400Regular",
                        fontSize: 12,
                        marginTop: 2,
                      }}
                    >
                      {item.previous} → {item.current} reports vs yesterday
                    </Text>
                  </View>
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 4,
                      paddingHorizontal: 8,
                      paddingVertical: 4,
                      borderRadius: 999,
                      backgroundColor: accentBg,
                      borderWidth: 1,
                      borderColor: accentBorder,
                    }}
                  >
                    <Feather
                      name={
                        flat
                          ? "minus"
                          : up
                            ? "arrow-up-right"
                            : "arrow-down-right"
                      }
                      size={11}
                      color={accent}
                    />
                    <Text
                      style={{
                        color: accent,
                        fontFamily: "Inter_700Bold",
                        fontSize: 11,
                        letterSpacing: 0.4,
                      }}
                    >
                      {flat ? "0%" : `${up ? "+" : ""}${item.change}%`}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        </>
      )}

      <SectionHeader label="System insight" />
      <View
        style={{
          backgroundColor: c.card,
          borderColor: c.border,
          borderWidth: 1,
          borderLeftWidth: 3,
          borderLeftColor:
            intel.urgency === "CRITICAL"
              ? c.danger
              : intel.urgency === "WARNING"
                ? c.caution
                : intel.topTrend
                  ? c.caution
                  : c.border,
          borderRadius: 14,
          padding: 16,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 8,
            marginBottom: 6,
          }}
        >
          <Feather name="cpu" size={14} color={c.foreground} />
          <Text
            style={{
              color: c.foreground,
              fontFamily: "Inter_600SemiBold",
              fontSize: 14,
            }}
          >
            What&apos;s happening
          </Text>
        </View>
        <Text
          style={{
            color: c.mutedForeground,
            fontFamily: "Inter_400Regular",
            fontSize: 13,
            lineHeight: 19,
          }}
        >
          {intel.insight}
        </Text>
      </View>
    </ScrollView>
  );
}

function SectionHeader({ label }: { label: string }) {
  const c = useColors();
  return (
    <Text
      style={{
        color: c.mutedForeground,
        fontFamily: "Inter_600SemiBold",
        fontSize: 11,
        letterSpacing: 0.6,
        textTransform: "uppercase",
        marginBottom: 10,
        paddingHorizontal: 2,
      }}
    >
      {label}
    </Text>
  );
}
