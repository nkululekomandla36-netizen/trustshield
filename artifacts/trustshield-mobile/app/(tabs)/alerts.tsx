import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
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
  SCAM_CATEGORIES,
  type ScamCategory,
} from "@workspace/intelligence";

import { useColors } from "@/hooks/useColors";
import { timeAgo } from "@/lib/scam-detect";

type Risk = "HIGH" | "MEDIUM";
type CategoryFilter = "ALL" | ScamCategory;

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
  {
    category: "FAKE_SUPPORT",
    title: "Fake Microsoft Support Call",
    description:
      "Callers posing as Microsoft, Apple or your bank claiming your device is hacked and asking for remote access.",
    risk: "HIGH",
  },
  {
    category: "CRYPTO_SCAM",
    title: "Guaranteed Crypto Returns",
    description:
      "WhatsApp groups promising 200% returns on Bitcoin investments through a 'trader' or signal group.",
    risk: "HIGH",
  },
  {
    category: "ROMANCE_SCAM",
    title: "Online Dating Money Request",
    description:
      "A long-distance partner you've never met asks for money for an emergency, flight, or customs fees.",
    risk: "HIGH",
  },
  {
    category: "GIVEAWAY_SCAM",
    title: "Verified Tweet Giveaway",
    description:
      "Posts claiming Elon Musk or a celebrity is doubling crypto sent to a wallet for a giveaway.",
    risk: "MEDIUM",
  },
  {
    category: "AI_IMPERSONATION",
    title: "AI Voice Clone — Family Emergency",
    description:
      "A call using a cloned voice of your child or parent claiming to be in an accident and needing urgent funds.",
    risk: "HIGH",
  },
  {
    category: "BUSINESS_PARTNERSHIP",
    title: "Fake Influencer Brand Deal",
    description:
      "Brands or 'managers' offering paid partnerships that require you to pay shipping or buy product first.",
    risk: "MEDIUM",
  },
  {
    category: "IMPERSONATION",
    title: "WhatsApp 'Mom, new number'",
    description:
      "Texts pretending to be a family member from a new phone asking you to transfer money urgently.",
    risk: "HIGH",
  },
  {
    category: "MOBILE_MONEY_SCAM",
    title: "EcoCash / M-Pesa Reversal Scam",
    description:
      "A message claiming money was sent to you by mistake, asking you to 'reverse' it or share your mobile money PIN.",
    risk: "HIGH",
  },
  {
    category: "GRANT_SCAM",
    title: "Fake SASSA / NSFAS Approval",
    description:
      "Texts saying your SASSA grant or NSFAS allowance is approved, asking for a fee or your banking details to release it.",
    risk: "HIGH",
  },
  {
    category: "ADVANCE_FEE_SCAM",
    title: "419 Inheritance / Funds Release",
    description:
      "Messages promising a large inheritance or lottery payout if you first pay a small 'clearance' or 'transfer' fee.",
    risk: "HIGH",
  },
  {
    category: "SIM_SWAP",
    title: "SIM Swap Attack",
    description:
      "Scammers impersonate you at a network store to port your number to a new SIM, then intercept your bank OTPs.",
    risk: "HIGH",
  },
  {
    category: "WHATSAPP_HIJACK",
    title: "WhatsApp OTP Hijack",
    description:
      "Someone asks you to 'forward the 6-digit code' WhatsApp just sent you — this hands over full control of your account.",
    risk: "HIGH",
  },
  {
    category: "ELECTRICITY_SCAM",
    title: "Fake Eskom Electricity Tokens",
    description:
      "Messages selling free or discounted electricity tokens, often exploiting load-shedding frustration to steal payment.",
    risk: "MEDIUM",
  },
  {
    category: "SHOPPING_FRAUD",
    title: "Online Shopping Deposit Scam",
    description:
      "Fake sellers on Facebook Marketplace or Gumtree ask for a deposit to 'hold' an item, then disappear.",
    risk: "MEDIUM",
  },
  {
    category: "PARCEL_SCAM",
    title: "Fake DHL / Post Office Fee",
    description:
      "A message claims your parcel is held at customs and demands a small 'clearance fee' before delivery.",
    risk: "MEDIUM",
  },
];

export default function AlertsScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { data: reports = [], isLoading } = useGetReports();
  const { data: feed } = useGetIntelFeed();
  const intel = buildUnifiedIntel(feed?.trending);
  const [filter, setFilter] = useState<CategoryFilter>("ALL");

  const isTrending = (category: ScamCategory) =>
    intel.trending.some((t) => t.category === category);

  const presentCategories = useMemo<ScamCategory[]>(() => {
    const seen = new Set<string>();
    for (const a of CURATED_ALERTS) seen.add(a.category);
    for (const r of reports) if (r.category) seen.add(r.category);
    return SCAM_CATEGORIES.filter((cat) => seen.has(cat));
  }, [reports]);

  const filteredAlerts =
    filter === "ALL"
      ? CURATED_ALERTS
      : CURATED_ALERTS.filter((a) => a.category === filter);
  const filteredReports =
    filter === "ALL" ? reports : reports.filter((r) => r.category === filter);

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

      {presentCategories.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8, paddingRight: 4 }}
          style={{ marginBottom: 18, marginHorizontal: -18, paddingHorizontal: 18 }}
          testID="filter-categories"
        >
          {(["ALL", ...presentCategories] as CategoryFilter[]).map((cat) => {
            const active = filter === cat;
            const label = cat === "ALL" ? "All" : CATEGORY_LABEL[cat];
            return (
              <Pressable
                key={cat}
                onPress={() => setFilter(cat)}
                testID={`filter-chip-${cat}`}
                style={({ pressed }) => [
                  {
                    paddingHorizontal: 12,
                    paddingVertical: 7,
                    borderRadius: 999,
                    borderWidth: 1,
                    borderColor: active ? c.primary : c.border,
                    backgroundColor: active ? c.primary : c.card,
                    opacity: pressed ? 0.7 : 1,
                  },
                ]}
              >
                <Text
                  style={{
                    color: active ? c.primaryForeground : c.foreground,
                    fontFamily: "Inter_500Medium",
                    fontSize: 12,
                  }}
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      )}

      <SectionHeader label="Trending threats" />
      {filteredAlerts.length === 0 ? (
        <View
          testID="empty-alerts"
          style={{
            backgroundColor: c.card,
            borderColor: c.border,
            borderWidth: 1,
            borderStyle: "dashed",
            borderRadius: 14,
            padding: 18,
            marginBottom: 24,
            alignItems: "center",
          }}
        >
          <Text
            style={{
              color: c.mutedForeground,
              fontFamily: "Inter_400Regular",
              fontSize: 13,
              textAlign: "center",
            }}
          >
            No curated alerts in this category.
          </Text>
        </View>
      ) : (
      <View style={{ gap: 10, marginBottom: 24 }}>
        {filteredAlerts.map((alert, i) => {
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
      )}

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
          Reported by users{filteredReports.length > 0 ? ` (${filteredReports.length})` : ""}
        </Text>
      </View>

      {isLoading ? (
        <View style={{ paddingVertical: 40, alignItems: "center" }}>
          <ActivityIndicator size="small" color={c.mutedForeground} />
        </View>
      ) : filteredReports.length === 0 ? (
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
            {reports.length === 0 ? (
              <>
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
              </>
            ) : (
              "No community reports in this category yet."
            )}
          </Text>
        </View>
      ) : (
        <View style={{ gap: 10 }}>
          {filteredReports.map((r) => (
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
