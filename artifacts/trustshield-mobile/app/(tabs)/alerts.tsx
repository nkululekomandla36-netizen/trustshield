import React from "react";
import {
  ActivityIndicator,
  Platform,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useGetReports, useGetIntelFeed } from "@workspace/api-client-react";
import {
  buildUnifiedIntel,
  CATEGORY_LABEL,
  type ScamCategory,
} from "@workspace/intelligence";

import { useColors } from "@/hooks/useColors";
import { timeAgo } from "@/lib/scam-detect";

type Risk = "HIGH" | "MEDIUM";

interface CuratedAlert {
  category: ScamCategory;
  title: string;
  description: string;
  risk: Risk;
}

const CURATED_ALERTS: CuratedAlert[] = [
  {
    category: "PHISHING",
    title: "FNB Fake Login Alert",
    description:
      "Fake FNB links asking users to verify their accounts and enter banking login details.",
    risk: "HIGH",
  },
  {
    category: "FRAUD",
    title: "MTN WhatsApp Giveaway",
    description:
      "Messages claiming you won money or airtime, asking for your banking details and ID number.",
    risk: "HIGH",
  },
  {
    category: "OTP_SCAM",
    title: "SARS Refund Scam",
    description:
      "Emails requesting your OTP or banking details to release a tax refund. SARS will never ask for this.",
    risk: "HIGH",
  },
  {
    category: "JOB_SCAM",
    title: "Work From Home Scam",
    description:
      "Fake job offers asking for an upfront registration or training fee before you can start.",
    risk: "MEDIUM",
  },
];

export default function AlertsScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { data: reports = [], isLoading } = useGetReports();
  const { data: feed } = useGetIntelFeed();
  const intel = buildUnifiedIntel(feed?.trending);

  const isTrending = (category: ScamCategory) =>
    intel.trending.some((t) => t.category === category);

  const webBottomPad = Platform.OS === "web" ? 84 : 90;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={{
        paddingTop: insets.top + (Platform.OS === "web" ? 67 : 16),
        paddingBottom: insets.bottom + webBottomPad,
        paddingHorizontal: 18,
      }}
    >
      <View style={{ marginBottom: 22 }}>
        <View
          style={{
            width: 44,
            height: 44,
            borderRadius: 22,
            backgroundColor: c.dangerBg,
            alignItems: "center",
            justifyContent: "center",
            marginBottom: 12,
          }}
        >
          <Feather name="bell" size={20} color={c.danger} />
        </View>
        <Text
          style={{
            color: c.foreground,
            fontFamily: "Inter_700Bold",
            fontSize: 26,
            lineHeight: 32,
          }}
        >
          Scam Alerts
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
          The latest scams targeting people right now. Know what to watch for.
        </Text>
      </View>

      {intel.trending.length > 0 && (
        <View
          style={{
            backgroundColor: c.cautionBg,
            borderColor: c.cautionBorder,
            borderWidth: 1,
            borderRadius: 14,
            padding: 12,
            marginBottom: 22,
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 6,
              marginBottom: 8,
            }}
          >
            <Feather name="radio" size={12} color={c.caution} />
            <Text
              style={{
                color: c.caution,
                fontFamily: "Inter_600SemiBold",
                fontSize: 11,
                letterSpacing: 0.6,
                textTransform: "uppercase",
              }}
            >
              Trending in last 24h
            </Text>
          </View>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            {intel.trending.map((t) => (
              <View
                key={t.category}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 6,
                  paddingHorizontal: 8,
                  paddingVertical: 4,
                  borderRadius: 999,
                  backgroundColor: c.background,
                  borderWidth: 1,
                  borderColor: c.cautionBorder,
                }}
              >
                <Text
                  style={{
                    color: c.foreground,
                    fontFamily: "Inter_500Medium",
                    fontSize: 11.5,
                  }}
                >
                  {CATEGORY_LABEL[t.category]}
                </Text>
                <View
                  style={{
                    minWidth: 18,
                    paddingHorizontal: 5,
                    paddingVertical: 1,
                    borderRadius: 9,
                    backgroundColor: c.caution,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Text
                    style={{
                      color: c.background,
                      fontFamily: "Inter_700Bold",
                      fontSize: 10,
                    }}
                  >
                    {t.count}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </View>
      )}

      <SectionHeader label="Trending threats" />
      <View style={{ gap: 10, marginBottom: 24 }}>
        {CURATED_ALERTS.map((alert, i) => {
          const isHigh = alert.risk === "HIGH";
          const accent = isHigh ? c.danger : c.caution;
          const accentBg = isHigh ? c.dangerBg : c.cautionBg;
          const accentBorder = isHigh ? c.dangerBorder : c.cautionBorder;
          return (
            <View
              key={i}
              style={{
                backgroundColor: c.card,
                borderColor: c.border,
                borderWidth: 1,
                borderRadius: 14,
                padding: 14,
                flexDirection: "row",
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
                  name={isHigh ? "alert-octagon" : "alert-triangle"}
                  size={17}
                  color={accent}
                />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 6,
                    flexWrap: "wrap",
                    marginBottom: 4,
                  }}
                >
                  <Text
                    style={{
                      color: c.foreground,
                      fontFamily: "Inter_600SemiBold",
                      fontSize: 15,
                      flexShrink: 1,
                    }}
                  >
                    {alert.title}
                  </Text>
                  <View
                    style={{
                      paddingHorizontal: 6,
                      paddingVertical: 2,
                      borderRadius: 5,
                      backgroundColor: accentBg,
                      borderWidth: 1,
                      borderColor: accentBorder,
                    }}
                  >
                    <Text
                      style={{
                        color: accent,
                        fontFamily: "Inter_600SemiBold",
                        fontSize: 10,
                      }}
                    >
                      {isHigh ? "HIGH" : "MEDIUM"}
                    </Text>
                  </View>
                </View>
                <Text
                  style={{
                    color: c.mutedForeground,
                    fontFamily: "Inter_500Medium",
                    fontSize: 10.5,
                    letterSpacing: 0.5,
                    textTransform: "uppercase",
                    marginBottom: 6,
                  }}
                >
                  {CATEGORY_LABEL[alert.category]}
                </Text>
                <Text
                  style={{
                    color: c.mutedForeground,
                    fontFamily: "Inter_400Regular",
                    fontSize: 13,
                    lineHeight: 19,
                  }}
                >
                  {alert.description}
                </Text>
                {isTrending(alert.category) && (
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 5,
                      marginTop: 8,
                      alignSelf: "flex-start",
                      paddingHorizontal: 8,
                      paddingVertical: 3,
                      borderRadius: 999,
                      backgroundColor: c.dangerBg,
                      borderWidth: 1,
                      borderColor: c.dangerBorder,
                    }}
                  >
                    <Feather name="radio" size={10} color={c.danger} />
                    <Text
                      style={{
                        color: c.danger,
                        fontFamily: "Inter_600SemiBold",
                        fontSize: 10.5,
                      }}
                    >
                      Currently trending scam
                    </Text>
                  </View>
                )}
              </View>
            </View>
          );
        })}
      </View>

      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 6,
          marginBottom: 10,
          paddingHorizontal: 2,
        }}
      >
        <Feather name="users" size={12} color={c.mutedForeground} />
        <Text
          style={{
            color: c.mutedForeground,
            fontFamily: "Inter_600SemiBold",
            fontSize: 11,
            letterSpacing: 0.6,
            textTransform: "uppercase",
          }}
        >
          Reported by users{reports.length > 0 ? ` (${reports.length})` : ""}
        </Text>
      </View>

      {isLoading ? (
        <View style={{ paddingVertical: 40, alignItems: "center" }}>
          <ActivityIndicator size="small" color={c.mutedForeground} />
        </View>
      ) : reports.length === 0 ? (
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
            No community reports yet. After scanning a suspicious item, tap{" "}
            <Text
              style={{
                color: c.foreground,
                fontFamily: "Inter_600SemiBold",
              }}
            >
              Report scam
            </Text>{" "}
            to share it here and protect others.
          </Text>
        </View>
      ) : (
        <View style={{ gap: 10 }}>
          {reports.map((r) => (
            <View
              key={r.id}
              style={{
                backgroundColor: c.card,
                borderColor: c.border,
                borderWidth: 1,
                borderRadius: 14,
                padding: 14,
                flexDirection: "row",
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
                <Feather name="alert-octagon" size={17} color={c.danger} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 8,
                    marginBottom: 4,
                    flexWrap: "wrap",
                  }}
                >
                  <View
                    style={{
                      paddingHorizontal: 6,
                      paddingVertical: 2,
                      borderRadius: 5,
                      backgroundColor: c.dangerBg,
                      borderWidth: 1,
                      borderColor: c.dangerBorder,
                    }}
                  >
                    <Text
                      style={{
                        color: c.danger,
                        fontFamily: "Inter_600SemiBold",
                        fontSize: 10,
                      }}
                    >
                      {CATEGORY_LABEL[r.category]}
                    </Text>
                  </View>
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 4,
                      paddingHorizontal: 6,
                      paddingVertical: 2,
                      borderRadius: 5,
                      backgroundColor: c.background,
                      borderWidth: 1,
                      borderColor: c.border,
                    }}
                  >
                    <Feather
                      name={r.delivery === "LINK" ? "link" : "message-circle"}
                      size={10}
                      color={c.mutedForeground}
                    />
                    <Text
                      style={{
                        color: c.mutedForeground,
                        fontFamily: "Inter_500Medium",
                        fontSize: 10,
                      }}
                    >
                      {r.delivery.toLowerCase()}
                    </Text>
                  </View>
                  <Text
                    style={{
                      color: c.mutedForeground,
                      fontFamily: "Inter_400Regular",
                      fontSize: 11,
                    }}
                  >
                    {timeAgo(r.createdAt)}
                  </Text>
                </View>
                <Text
                  style={{
                    color: c.mutedForeground,
                    fontFamily: "Inter_400Regular",
                    fontSize: 13,
                    lineHeight: 19,
                  }}
                  numberOfLines={3}
                >
                  {r.content}
                </Text>
              </View>
            </View>
          ))}
        </View>
      )}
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
