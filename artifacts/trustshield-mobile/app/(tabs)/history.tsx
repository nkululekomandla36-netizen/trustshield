import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetScanHistory,
  useDeleteScan,
  useClearScanHistory,
  getGetScanHistoryQueryKey,
} from "@workspace/api-client-react";
import {
  SCAM_CATEGORIES,
  CATEGORY_LABEL,
  type ScamCategory,
} from "@workspace/intelligence";

import { useColors } from "@/hooks/useColors";
import { timeAgo } from "@/lib/scam-detect";

type CategoryFilter = "ALL" | ScamCategory;

type IconName = React.ComponentProps<typeof Feather>["name"];

function getVerdictMeta(
  verdict: string,
  c: ReturnType<typeof useColors>,
): { label: string; icon: IconName; color: string; bg: string; border: string } {
  switch (verdict) {
    case "SAFE":
      return {
        label: "Safe",
        icon: "shield",
        color: c.safe,
        bg: c.safeBg,
        border: c.safeBorder,
      };
    case "CRITICAL":
      return {
        label: "Critical",
        icon: "alert-octagon",
        color: c.critical,
        bg: c.criticalBg,
        border: c.criticalBorder,
      };
    case "HIGH_RISK":
      return {
        label: "High Risk",
        icon: "alert-octagon",
        color: c.highRisk,
        bg: c.highRiskBg,
        border: c.highRiskBorder,
      };
    default:
      return {
        label: "Caution",
        icon: "alert-triangle",
        color: c.caution,
        bg: c.cautionBg,
        border: c.cautionBorder,
      };
  }
}

export default function HistoryScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();

  const { data: history, isLoading } = useGetScanHistory();
  const { mutate: deleteScan } = useDeleteScan();
  const { mutate: clearHistory, isPending: isClearing } =
    useClearScanHistory();

  const [expanded, setExpanded] = useState<Set<number>>(new Set());
  const [filter, setFilter] = useState<CategoryFilter>("ALL");

  const filteredHistory = useMemo(() => {
    if (!history) return [];
    if (filter === "ALL") return history;
    return history.filter((s) => s.category === filter);
  }, [history, filter]);

  const allCategories = useMemo<readonly ScamCategory[]>(
    () => SCAM_CATEGORIES,
    [],
  );

  const toggleExpand = (id: number) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleDelete = (id: number) => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    deleteScan(
      { id },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({
            queryKey: getGetScanHistoryQueryKey(),
          });
        },
      },
    );
  };

  const confirmClear = () => {
    if (!history || history.length === 0) return;
    Alert.alert(
      "Clear all history?",
      `This will permanently delete all ${history.length} saved scans. This cannot be undone.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Clear all",
          style: "destructive",
          onPress: () => {
            clearHistory(undefined, {
              onSuccess: () => {
                queryClient.invalidateQueries({
                  queryKey: getGetScanHistoryQueryKey(),
                });
              },
            });
          },
        },
      ],
    );
  };

  const webBottomPad = Platform.OS === "web" ? 84 : 90;

  if (isLoading) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: c.background,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <ActivityIndicator size="small" color={c.mutedForeground} />
      </View>
    );
  }

  const hasHistory = history && history.length > 0;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={{
        paddingTop: insets.top + (Platform.OS === "web" ? 67 : 16),
        paddingBottom: insets.bottom + webBottomPad,
        paddingHorizontal: 18,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "flex-start",
          justifyContent: "space-between",
          marginBottom: 22,
          gap: 12,
        }}
      >
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text
            style={{
              color: c.foreground,
              fontFamily: "Inter_700Bold",
              fontSize: 26,
              lineHeight: 32,
            }}
          >
            History
          </Text>
          <Text
            style={{
              color: c.mutedForeground,
              fontFamily: "Inter_400Regular",
              fontSize: 13,
              marginTop: 4,
            }}
          >
            {hasHistory
              ? `${history.length} ${history.length === 1 ? "scan" : "scans"} saved`
              : "Your scans will appear here"}
          </Text>
        </View>
        {hasHistory && (
          <Pressable
            onPress={confirmClear}
            disabled={isClearing}
            style={({ pressed }) => [
              {
                flexDirection: "row",
                alignItems: "center",
                gap: 6,
                paddingHorizontal: 12,
                paddingVertical: 8,
                borderRadius: 8,
                borderWidth: 1,
                borderColor: c.border,
                backgroundColor: c.card,
                opacity: pressed ? 0.7 : 1,
                marginTop: 4,
              },
            ]}
          >
            <Feather name="trash-2" size={13} color={c.foreground} />
            <Text
              style={{
                color: c.foreground,
                fontFamily: "Inter_500Medium",
                fontSize: 12,
              }}
            >
              Clear
            </Text>
          </Pressable>
        )}
      </View>

      {hasHistory && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8, paddingRight: 4 }}
          style={{ marginBottom: 16, marginHorizontal: -18, paddingHorizontal: 18 }}
          testID="filter-categories"
        >
          {(["ALL", ...allCategories] as CategoryFilter[]).map((cat) => {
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

      {!hasHistory ? (
        <View
          style={{
            backgroundColor: c.card,
            borderColor: c.border,
            borderWidth: 1,
            borderStyle: "dashed",
            borderRadius: 14,
            paddingVertical: 48,
            paddingHorizontal: 24,
            alignItems: "center",
          }}
        >
          <Feather name="clock" size={36} color={c.mutedForeground} />
          <Text
            style={{
              color: c.foreground,
              fontFamily: "Inter_600SemiBold",
              fontSize: 15,
              marginTop: 14,
            }}
          >
            No scans yet
          </Text>
          <Text
            style={{
              color: c.mutedForeground,
              fontFamily: "Inter_400Regular",
              fontSize: 13,
              textAlign: "center",
              marginTop: 6,
              lineHeight: 19,
            }}
          >
            Run your first scan to start protecting yourself from scams and
            phishing.
          </Text>
        </View>
      ) : filteredHistory.length === 0 ? (
        <View
          testID="empty-filter"
          style={{
            backgroundColor: c.card,
            borderColor: c.border,
            borderWidth: 1,
            borderStyle: "dashed",
            borderRadius: 14,
            paddingVertical: 36,
            paddingHorizontal: 24,
            alignItems: "center",
          }}
        >
          <Feather name="filter" size={28} color={c.mutedForeground} />
          <Text
            style={{
              color: c.foreground,
              fontFamily: "Inter_600SemiBold",
              fontSize: 14,
              marginTop: 12,
            }}
          >
            No scans in this category
          </Text>
          <Pressable
            onPress={() => setFilter("ALL")}
            style={({ pressed }) => [
              {
                marginTop: 12,
                paddingHorizontal: 14,
                paddingVertical: 8,
                borderRadius: 8,
                borderWidth: 1,
                borderColor: c.border,
                backgroundColor: c.background,
                opacity: pressed ? 0.7 : 1,
              },
            ]}
          >
            <Text
              style={{
                color: c.foreground,
                fontFamily: "Inter_500Medium",
                fontSize: 12,
              }}
            >
              Show all
            </Text>
          </Pressable>
        </View>
      ) : (
        <View style={{ gap: 10 }}>
          {filteredHistory.map((scan) => {
            const meta = getVerdictMeta(scan.verdict, c);
            const isExpanded = expanded.has(scan.id);

            return (
              <View
                key={scan.id}
                style={{
                  backgroundColor: c.card,
                  borderColor: c.border,
                  borderWidth: 1,
                  borderRadius: 14,
                  padding: 14,
                }}
              >
                <View style={{ flexDirection: "row", gap: 10 }}>
                  <View
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 8,
                      backgroundColor: c.background,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Feather name={meta.icon} size={16} color={meta.color} />
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        flexWrap: "wrap",
                        gap: 6,
                        marginBottom: 5,
                      }}
                    >
                      <View
                        style={{
                          paddingHorizontal: 6,
                          paddingVertical: 2,
                          borderRadius: 5,
                          backgroundColor: meta.bg,
                          borderWidth: 1,
                          borderColor: meta.border,
                        }}
                      >
                        <Text
                          style={{
                            color: meta.color,
                            fontFamily: "Inter_600SemiBold",
                            fontSize: 10,
                          }}
                        >
                          {meta.label}
                        </Text>
                      </View>
                      <View
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          gap: 3,
                        }}
                      >
                        <Feather
                          name={scan.delivery === "LINK" ? "link" : "message-circle"}
                          size={10}
                          color={c.mutedForeground}
                        />
                        <Text
                          style={{
                            color: c.mutedForeground,
                            fontFamily: "Inter_500Medium",
                            fontSize: 11,
                          }}
                        >
                          {scan.delivery.toLowerCase()}
                        </Text>
                      </View>
                      <Text
                        style={{
                          color: c.mutedForeground,
                          fontFamily: "Inter_400Regular",
                          fontSize: 11,
                          marginLeft: "auto",
                        }}
                      >
                        {timeAgo(scan.createdAt)}
                      </Text>
                    </View>

                    <Text
                      style={{
                        color: c.foreground,
                        fontFamily: "Inter_500Medium",
                        fontSize: 13,
                        lineHeight: 18,
                        marginBottom: 3,
                      }}
                      numberOfLines={2}
                    >
                      {scan.summary}
                    </Text>

                    <Text
                      style={{
                        color: c.mutedForeground,
                        fontFamily: "Inter_400Regular",
                        fontSize: 11.5,
                      }}
                      numberOfLines={1}
                    >
                      {scan.content}
                    </Text>

                    {isExpanded && (
                      <View
                        style={{
                          marginTop: 12,
                          paddingTop: 12,
                          borderTopWidth: 1,
                          borderTopColor: c.border,
                          gap: 10,
                        }}
                      >
                        {scan.threats && scan.threats.length > 0 && (
                          <View>
                            <Text
                              style={{
                                color: c.mutedForeground,
                                fontFamily: "Inter_600SemiBold",
                                fontSize: 10,
                                letterSpacing: 0.6,
                                textTransform: "uppercase",
                                marginBottom: 5,
                              }}
                            >
                              Red flags
                            </Text>
                            <View
                              style={{
                                flexDirection: "row",
                                flexWrap: "wrap",
                                gap: 5,
                              }}
                            >
                              {scan.threats.map((t: string, i: number) => (
                                <View
                                  key={i}
                                  style={{
                                    paddingHorizontal: 6,
                                    paddingVertical: 2,
                                    borderRadius: 5,
                                    backgroundColor: c.background,
                                    borderWidth: 1,
                                    borderColor: c.border,
                                  }}
                                >
                                  <Text
                                    style={{
                                      color: c.foreground,
                                      fontFamily: "Inter_400Regular",
                                      fontSize: 11,
                                    }}
                                  >
                                    {t}
                                  </Text>
                                </View>
                              ))}
                            </View>
                          </View>
                        )}
                        <View>
                          <Text
                            style={{
                              color: c.mutedForeground,
                              fontFamily: "Inter_600SemiBold",
                              fontSize: 10,
                              letterSpacing: 0.6,
                              textTransform: "uppercase",
                              marginBottom: 4,
                            }}
                          >
                            Advice
                          </Text>
                          <Text
                            style={{
                              color: c.mutedForeground,
                              fontFamily: "Inter_400Regular",
                              fontSize: 12.5,
                              lineHeight: 18,
                            }}
                          >
                            {scan.advice}
                          </Text>
                        </View>
                        <View>
                          <Text
                            style={{
                              color: c.mutedForeground,
                              fontFamily: "Inter_600SemiBold",
                              fontSize: 10,
                              letterSpacing: 0.6,
                              textTransform: "uppercase",
                              marginBottom: 4,
                            }}
                          >
                            Full content
                          </Text>
                          <Text
                            style={{
                              color: c.foreground,
                              fontFamily: "Inter_400Regular",
                              fontSize: 11.5,
                              backgroundColor: c.background,
                              padding: 10,
                              borderRadius: 8,
                              borderWidth: 1,
                              borderColor: c.border,
                            }}
                          >
                            {scan.content}
                          </Text>
                        </View>
                      </View>
                    )}

                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 4,
                        marginTop: 10,
                      }}
                    >
                      <Pressable
                        onPress={() => toggleExpand(scan.id)}
                        style={({ pressed }) => [
                          {
                            flexDirection: "row",
                            alignItems: "center",
                            gap: 4,
                            paddingHorizontal: 8,
                            paddingVertical: 5,
                            borderRadius: 6,
                            opacity: pressed ? 0.6 : 1,
                          },
                        ]}
                      >
                        <Feather
                          name={isExpanded ? "chevron-up" : "chevron-down"}
                          size={13}
                          color={c.mutedForeground}
                        />
                        <Text
                          style={{
                            color: c.mutedForeground,
                            fontFamily: "Inter_500Medium",
                            fontSize: 11.5,
                          }}
                        >
                          {isExpanded ? "Less" : "Details"}
                        </Text>
                      </Pressable>
                      <Pressable
                        onPress={() => handleDelete(scan.id)}
                        style={({ pressed }) => [
                          {
                            flexDirection: "row",
                            alignItems: "center",
                            gap: 4,
                            paddingHorizontal: 8,
                            paddingVertical: 5,
                            borderRadius: 6,
                            opacity: pressed ? 0.6 : 1,
                          },
                        ]}
                      >
                        <Feather
                          name="trash-2"
                          size={13}
                          color={c.mutedForeground}
                        />
                        <Text
                          style={{
                            color: c.mutedForeground,
                            fontFamily: "Inter_500Medium",
                            fontSize: 11.5,
                          }}
                        >
                          Delete
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                </View>
              </View>
            );
          })}
        </View>
      )}
    </ScrollView>
  );
}
