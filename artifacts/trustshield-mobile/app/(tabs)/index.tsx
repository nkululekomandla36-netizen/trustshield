import React, { useMemo, useState, useRef } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as Clipboard from "expo-clipboard";
import { useQueryClient } from "@tanstack/react-query";
import {
  useCreateScan,
  useCreateReport,
  useGetScanHistory,
  getGetScanHistoryQueryKey,
  getGetReportsQueryKey,
} from "@workspace/api-client-react";

import { useColors } from "@/hooks/useColors";
import {
  detectDelivery,
  findRedFlags,
  FAMILY_MESSAGE,
  type DeliveryType,
  type Verdict,
} from "@/lib/scam-detect";

const VERDICT_LABEL: Record<Verdict, string> = {
  SAFE: "Safe",
  CAUTION: "Caution",
  HIGH_RISK: "High Risk",
  CRITICAL: "Critical",
};

function getVerdictMeta(verdict: string, c: ReturnType<typeof useColors>) {
  switch (verdict) {
    case "SAFE":
      return {
        label: VERDICT_LABEL.SAFE,
        icon: "shield" as const,
        color: c.safe,
        bg: c.safeBg,
        border: c.safeBorder,
      };
    case "CRITICAL":
      return {
        label: VERDICT_LABEL.CRITICAL,
        icon: "alert-octagon" as const,
        color: c.critical,
        bg: c.criticalBg,
        border: c.criticalBorder,
      };
    case "HIGH_RISK":
      return {
        label: VERDICT_LABEL.HIGH_RISK,
        icon: "alert-octagon" as const,
        color: c.highRisk,
        bg: c.highRiskBg,
        border: c.highRiskBorder,
      };
    default:
      return {
        label: VERDICT_LABEL.CAUTION,
        icon: "alert-triangle" as const,
        color: c.caution,
        bg: c.cautionBg,
        border: c.cautionBorder,
      };
  }
}

function calculateScore(scans: { verdict: string }[]): number {
  let score = 50;
  scans.forEach((s) => {
    if (s.verdict === "CRITICAL") score -= 25;
    else if (s.verdict === "HIGH_RISK") score -= 15;
    else if (s.verdict === "CAUTION") score -= 5;
    else if (s.verdict === "SAFE") score += 2;
  });
  return Math.max(0, Math.min(100, score));
}

function getScoreStatus(score: number, c: ReturnType<typeof useColors>) {
  if (score >= 80)
    return {
      label: "Strong",
      color: c.safe,
      bg: c.safeBg,
      border: c.safeBorder,
      message: "You're scanning carefully and staying protected.",
    };
  if (score >= 50)
    return {
      label: "Watchful",
      color: c.caution,
      bg: c.cautionBg,
      border: c.cautionBorder,
      message: "Stay alert — keep checking suspicious messages.",
    };
  return {
    label: "At Risk",
    color: c.danger,
    bg: c.dangerBg,
    border: c.dangerBorder,
    message: "You've encountered many threats. Be extra careful.",
  };
}

export default function ScanScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const inputRef = useRef<TextInput>(null);

  const [content, setContent] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [reported, setReported] = useState(false);
  const [familyCopied, setFamilyCopied] = useState(false);

  const { mutate: scan, data: result, isPending, reset } = useCreateScan();
  const { mutate: report, isPending: reporting } = useCreateReport();
  const { data: history = [] } = useGetScanHistory();

  const detectedDelivery: DeliveryType = useMemo(
    () => (content.trim() ? detectDelivery(content) : "MESSAGE"),
    [content],
  );
  const redFlags = useMemo(
    () => (content.trim().length > 5 ? findRedFlags(content) : []),
    [content],
  );

  const score = calculateScore(history);
  const status = getScoreStatus(score, c);

  const handleScan = () => {
    setError(null);
    setReported(false);
    const trimmed = content.trim();
    if (!trimmed) {
      setError("Please paste a link or message to scan.");
      return;
    }
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    const delivery = detectDelivery(trimmed);
    scan(
      { data: { delivery, content: trimmed } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({
            queryKey: getGetScanHistoryQueryKey(),
          });
          if (Platform.OS !== "web") {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          }
        },
        onError: () => {
          setError("Could not complete the scan. Please try again in a moment.");
        },
      },
    );
  };

  const handleNew = () => {
    setContent("");
    setError(null);
    setReported(false);
    reset();
    inputRef.current?.focus();
  };

  const handleReport = () => {
    if (!result) return;
    report(
      {
        data: {
          delivery: result.delivery,
          category: result.category,
          content: result.content,
        },
      },
      {
        onSuccess: () => {
          setReported(true);
          queryClient.invalidateQueries({
            queryKey: getGetReportsQueryKey(),
          });
          if (Platform.OS !== "web") {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          }
        },
      },
    );
  };

  const handleProtectFamily = async () => {
    await Clipboard.setStringAsync(FAMILY_MESSAGE);
    setFamilyCopied(true);
    if (Platform.OS !== "web") {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    setTimeout(() => setFamilyCopied(false), 2200);
  };

  const verdict = result ? getVerdictMeta(result.verdict, c) : null;

  const webBottomPad = Platform.OS === "web" ? 84 : 90;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={{
        paddingTop: insets.top + (Platform.OS === "web" ? 67 : 16),
        paddingBottom: insets.bottom + webBottomPad,
        paddingHorizontal: 18,
      }}
      keyboardShouldPersistTaps="handled"
    >
      {/* Header */}
      <View style={{ marginBottom: 22 }}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 8,
            marginBottom: 14,
          }}
        >
          <View
            style={{
              width: 32,
              height: 32,
              borderRadius: 8,
              backgroundColor: c.primary,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Feather name="shield" size={18} color={c.primaryForeground} />
          </View>
          <Text
            style={{
              color: c.foreground,
              fontFamily: "Inter_700Bold",
              fontSize: 18,
            }}
          >
            TrustShield
          </Text>
        </View>
        <Text
          style={{
            color: c.foreground,
            fontFamily: "Inter_700Bold",
            fontSize: 28,
            lineHeight: 34,
          }}
        >
          Is it a scam?
        </Text>
        <Text
          style={{
            color: c.mutedForeground,
            fontFamily: "Inter_400Regular",
            fontSize: 15,
            lineHeight: 21,
            marginTop: 6,
          }}
        >
          Paste any suspicious link or message — get an answer in seconds.
        </Text>
      </View>

      {/* Security Score */}
      {history.length > 0 && (
        <View
          style={[
            styles.card,
            {
              backgroundColor: status.bg,
              borderColor: status.border,
              marginBottom: 16,
            },
          ]}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
            <View
              style={{
                width: 42,
                height: 42,
                borderRadius: 21,
                backgroundColor: c.background,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Feather name="shield" size={20} color={status.color} />
            </View>
            <View style={{ flex: 1 }}>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 8,
                  marginBottom: 2,
                }}
              >
                <Text
                  style={{
                    color: c.mutedForeground,
                    fontFamily: "Inter_600SemiBold",
                    fontSize: 11,
                    letterSpacing: 0.6,
                    textTransform: "uppercase",
                  }}
                >
                  Security Score
                </Text>
                <Text
                  style={{
                    color: status.color,
                    fontFamily: "Inter_600SemiBold",
                    fontSize: 11,
                  }}
                >
                  {status.label}
                </Text>
              </View>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "baseline",
                  gap: 4,
                  marginBottom: 8,
                }}
              >
                <Text
                  style={{
                    color: c.foreground,
                    fontFamily: "Inter_700Bold",
                    fontSize: 26,
                  }}
                >
                  {score}
                </Text>
                <Text
                  style={{
                    color: c.mutedForeground,
                    fontFamily: "Inter_400Regular",
                    fontSize: 13,
                  }}
                >
                  /100
                </Text>
              </View>
              <View
                style={{
                  height: 6,
                  borderRadius: 3,
                  backgroundColor: c.background,
                  overflow: "hidden",
                }}
              >
                <View
                  style={{
                    height: "100%",
                    width: `${score}%`,
                    backgroundColor: status.color,
                  }}
                />
              </View>
              <Text
                style={{
                  color: c.mutedForeground,
                  fontFamily: "Inter_400Regular",
                  fontSize: 12,
                  marginTop: 8,
                }}
              >
                {status.message}
              </Text>
            </View>
          </View>
        </View>
      )}

      {/* Input card */}
      <View
        style={[
          styles.card,
          { backgroundColor: c.card, borderColor: c.border, padding: 14 },
        ]}
      >
        <View style={{ position: "relative" }}>
          <TextInput
            ref={inputRef}
            value={content}
            onChangeText={setContent}
            placeholder="Paste a link, SMS, WhatsApp, or email…"
            placeholderTextColor={c.mutedForeground}
            multiline
            editable={!isPending}
            style={{
              minHeight: 130,
              maxHeight: 260,
              color: c.foreground,
              fontFamily: "Inter_400Regular",
              fontSize: 15,
              lineHeight: 22,
              padding: 12,
              paddingRight: content.trim() ? 110 : 12,
              backgroundColor: c.background,
              borderRadius: 8,
              borderWidth: 1,
              borderColor: c.border,
              textAlignVertical: "top",
            }}
          />
          {content.trim().length > 0 && (
            <View
              style={{
                position: "absolute",
                top: 10,
                right: 10,
                flexDirection: "row",
                alignItems: "center",
                gap: 4,
                paddingVertical: 4,
                paddingHorizontal: 8,
                borderRadius: 6,
                backgroundColor: c.muted,
                borderWidth: 1,
                borderColor: c.border,
              }}
            >
              <Feather
                name={detectedDelivery === "LINK" ? "link" : "message-circle"}
                size={11}
                color={c.mutedForeground}
              />
              <Text
                style={{
                  color: c.mutedForeground,
                  fontFamily: "Inter_500Medium",
                  fontSize: 10.5,
                }}
              >
                {detectedDelivery === "LINK" ? "Link" : "Message"}
              </Text>
            </View>
          )}
        </View>

        {redFlags.length > 0 && !result && (
          <View
            style={{
              marginTop: 10,
              padding: 10,
              borderRadius: 8,
              backgroundColor: c.cautionBg,
              borderWidth: 1,
              borderColor: c.cautionBorder,
              flexDirection: "row",
              gap: 8,
            }}
          >
            <Feather
              name="alert-triangle"
              size={15}
              color={c.caution}
              style={{ marginTop: 1 }}
            />
            <View style={{ flex: 1 }}>
              <Text
                style={{
                  color: c.caution,
                  fontFamily: "Inter_600SemiBold",
                  fontSize: 13,
                }}
              >
                Common scam patterns detected
              </Text>
              <Text
                style={{
                  color: c.caution,
                  fontFamily: "Inter_400Regular",
                  fontSize: 12,
                  marginTop: 2,
                  opacity: 0.85,
                }}
              >
                Suspicious words: {redFlags.join(", ")}
              </Text>
            </View>
          </View>
        )}

        {error && (
          <View
            style={{
              marginTop: 10,
              padding: 10,
              borderRadius: 8,
              backgroundColor: c.dangerBg,
              borderWidth: 1,
              borderColor: c.dangerBorder,
              flexDirection: "row",
              gap: 8,
            }}
          >
            <Feather name="alert-circle" size={15} color={c.danger} />
            <Text
              style={{
                color: c.danger,
                fontFamily: "Inter_500Medium",
                fontSize: 13,
                flex: 1,
              }}
            >
              {error}
            </Text>
          </View>
        )}

        <View style={{ flexDirection: "row", gap: 8, marginTop: 12 }}>
          <Pressable
            onPress={handleScan}
            disabled={isPending || !content.trim()}
            style={({ pressed }) => [
              {
                flex: 1,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                paddingVertical: 14,
                borderRadius: 10,
                backgroundColor:
                  isPending || !content.trim() ? c.muted : c.primary,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            {isPending ? (
              <>
                <ActivityIndicator size="small" color={c.primaryForeground} />
                <Text
                  style={{
                    color: c.primaryForeground,
                    fontFamily: "Inter_600SemiBold",
                    fontSize: 15,
                  }}
                >
                  Analyzing…
                </Text>
              </>
            ) : (
              <>
                <Feather
                  name="search"
                  size={16}
                  color={
                    !content.trim() ? c.mutedForeground : c.primaryForeground
                  }
                />
                <Text
                  style={{
                    color: !content.trim()
                      ? c.mutedForeground
                      : c.primaryForeground,
                    fontFamily: "Inter_600SemiBold",
                    fontSize: 15,
                  }}
                >
                  Scan now
                </Text>
              </>
            )}
          </Pressable>

          {result && !isPending && (
            <Pressable
              onPress={handleNew}
              style={({ pressed }) => [
                {
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 6,
                  paddingHorizontal: 16,
                  paddingVertical: 14,
                  borderRadius: 10,
                  borderWidth: 1,
                  borderColor: c.border,
                  backgroundColor: c.card,
                  opacity: pressed ? 0.7 : 1,
                },
              ]}
            >
              <Feather name="refresh-cw" size={14} color={c.foreground} />
              <Text
                style={{
                  color: c.foreground,
                  fontFamily: "Inter_500Medium",
                  fontSize: 14,
                }}
              >
                New
              </Text>
            </Pressable>
          )}
        </View>
      </View>

      {/* Result card */}
      {result && verdict && !isPending && (
        <View
          style={[
            styles.card,
            {
              marginTop: 16,
              backgroundColor: verdict.bg,
              borderColor: verdict.border,
              borderWidth: 2,
              padding: 16,
            },
          ]}
        >
          <View style={{ flexDirection: "row", gap: 12 }}>
            <View
              style={{
                width: 48,
                height: 48,
                borderRadius: 24,
                backgroundColor: c.background,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Feather name={verdict.icon} size={22} color={verdict.color} />
            </View>
            <View style={{ flex: 1 }}>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 8,
                  marginBottom: 6,
                  flexWrap: "wrap",
                }}
              >
                <View
                  style={{
                    paddingHorizontal: 8,
                    paddingVertical: 3,
                    borderRadius: 6,
                    backgroundColor: verdict.bg,
                    borderWidth: 1,
                    borderColor: verdict.border,
                  }}
                >
                  <Text
                    style={{
                      color: verdict.color,
                      fontFamily: "Inter_600SemiBold",
                      fontSize: 12,
                    }}
                  >
                    {verdict.label}
                  </Text>
                </View>
                <Text
                  style={{
                    color: c.mutedForeground,
                    fontFamily: "Inter_500Medium",
                    fontSize: 12,
                  }}
                >
                  {result.confidence}% confidence
                </Text>
              </View>
              <Text
                style={{
                  color: c.foreground,
                  fontFamily: "Inter_600SemiBold",
                  fontSize: 15,
                  lineHeight: 21,
                }}
              >
                {result.summary}
              </Text>
            </View>
          </View>

          {/* Confidence bar */}
          <View style={{ marginTop: 14 }}>
            <View
              style={{
                height: 5,
                borderRadius: 3,
                backgroundColor: c.background,
                overflow: "hidden",
              }}
            >
              <View
                style={{
                  height: "100%",
                  width: `${result.confidence}%`,
                  backgroundColor: verdict.color,
                }}
              />
            </View>
          </View>

          {/* Threats */}
          {result.threats && result.threats.length > 0 && (
            <View style={{ marginTop: 14 }}>
              <Text
                style={{
                  color: c.mutedForeground,
                  fontFamily: "Inter_600SemiBold",
                  fontSize: 11,
                  letterSpacing: 0.6,
                  textTransform: "uppercase",
                  marginBottom: 6,
                }}
              >
                Red flags detected
              </Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                {result.threats.map((t: string, i: number) => (
                  <View
                    key={i}
                    style={{
                      paddingHorizontal: 8,
                      paddingVertical: 4,
                      borderRadius: 6,
                      backgroundColor: c.background,
                      borderWidth: 1,
                      borderColor: c.border,
                    }}
                  >
                    <Text
                      style={{
                        color: c.foreground,
                        fontFamily: "Inter_400Regular",
                        fontSize: 12,
                      }}
                    >
                      {t}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Manipulation tactics */}
          {result.manipulationTactics && result.manipulationTactics.length > 0 && (
            <View style={{ marginTop: 14 }} testID="section-manipulation-tactics">
              <Text
                style={{
                  color: c.mutedForeground,
                  fontFamily: "Inter_600SemiBold",
                  fontSize: 11,
                  letterSpacing: 0.6,
                  textTransform: "uppercase",
                  marginBottom: 6,
                }}
              >
                Manipulation tactics
              </Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                {result.manipulationTactics.map((t: string, i: number) => (
                  <View
                    key={i}
                    style={{
                      paddingHorizontal: 8,
                      paddingVertical: 4,
                      borderRadius: 6,
                      backgroundColor: c.purpleBg,
                      borderWidth: 1,
                      borderColor: c.purpleBorder,
                    }}
                  >
                    <Text
                      style={{
                        color: c.purple,
                        fontFamily: "Inter_500Medium",
                        fontSize: 12,
                      }}
                    >
                      {t}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Next steps */}
          {result.nextSteps && result.nextSteps.length > 0 && (
            <View style={{ marginTop: 14 }} testID="section-next-steps">
              <Text
                style={{
                  color: c.mutedForeground,
                  fontFamily: "Inter_600SemiBold",
                  fontSize: 11,
                  letterSpacing: 0.6,
                  textTransform: "uppercase",
                  marginBottom: 6,
                }}
              >
                What to do next
              </Text>
              <View style={{ gap: 6 }}>
                {result.nextSteps.map((step: string, i: number) => (
                  <View
                    key={i}
                    style={{ flexDirection: "row", gap: 8, alignItems: "flex-start" }}
                  >
                    <Text
                      style={{
                        color: c.primary,
                        fontFamily: "Inter_600SemiBold",
                        fontSize: 13,
                        marginTop: 1,
                      }}
                    >
                      →
                    </Text>
                    <Text
                      style={{
                        color: c.foreground,
                        fontFamily: "Inter_400Regular",
                        fontSize: 13,
                        lineHeight: 19,
                        flex: 1,
                      }}
                    >
                      {step}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Intelligence — live signal: HIGH (trending) / MEDIUM (rising) */}
          {result.intelligence?.message && (
            <View
              style={{
                marginTop: 12,
                padding: 12,
                borderRadius: 10,
                backgroundColor:
                  result.intelligence.level === "HIGH"
                    ? "#ff174422"
                    : "#ffaa0022",
                borderWidth: 1,
                borderColor:
                  result.intelligence.level === "HIGH"
                    ? "#ff1744"
                    : "#ffaa00",
              }}
              testID="banner-intelligence"
              accessible
              accessibilityLabel={`Intelligence ${result.intelligence.level}: ${result.intelligence.message
                .replace(/\p{Extended_Pictographic}/gu, "")
                .replace(/\s+/g, " ")
                .trim()}`}
              accessibilityLiveRegion="polite"
            >
              <Text
                style={{
                  color: c.foreground,
                  fontFamily: "Inter_600SemiBold",
                  fontSize: 13,
                  lineHeight: 19,
                }}
              >
                {result.intelligence.message}
              </Text>
            </View>
          )}

          {/* Advice */}
          <View
            style={{
              marginTop: 14,
              padding: 12,
              borderRadius: 10,
              backgroundColor: c.background,
              borderWidth: 1,
              borderColor: c.border,
              flexDirection: "row",
              gap: 10,
            }}
          >
            <Feather
              name="zap"
              size={16}
              color={c.primary}
              style={{ marginTop: 1 }}
            />
            <View style={{ flex: 1 }}>
              <Text
                style={{
                  color: c.foreground,
                  fontFamily: "Inter_600SemiBold",
                  fontSize: 13,
                  marginBottom: 3,
                }}
              >
                What to do
              </Text>
              <Text
                style={{
                  color: c.mutedForeground,
                  fontFamily: "Inter_400Regular",
                  fontSize: 13,
                  lineHeight: 19,
                }}
              >
                {result.advice}
              </Text>
            </View>
          </View>

          {/* Action buttons */}
          {result.verdict !== "SAFE" && (
            <View style={{ flexDirection: "row", gap: 8, marginTop: 14 }}>
              <Pressable
                onPress={handleReport}
                disabled={reporting || reported}
                style={({ pressed }) => [
                  {
                    flex: 1,
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 6,
                    paddingVertical: 12,
                    borderRadius: 10,
                    backgroundColor: c.background,
                    borderWidth: 1,
                    borderColor: reported ? c.safeBorder : c.border,
                    opacity: pressed ? 0.7 : 1,
                  },
                ]}
              >
                <Feather
                  name={reported ? "check" : "flag"}
                  size={14}
                  color={reported ? c.safe : c.danger}
                />
                <Text
                  style={{
                    color: reported ? c.safe : c.foreground,
                    fontFamily: "Inter_500Medium",
                    fontSize: 13,
                  }}
                >
                  {reported ? "Reported" : "Report scam"}
                </Text>
              </Pressable>
              <Pressable
                onPress={handleProtectFamily}
                style={({ pressed }) => [
                  {
                    flex: 1,
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 6,
                    paddingVertical: 12,
                    borderRadius: 10,
                    backgroundColor: c.background,
                    borderWidth: 1,
                    borderColor: c.border,
                    opacity: pressed ? 0.7 : 1,
                  },
                ]}
              >
                <Feather name="heart" size={14} color={c.pink} />
                <Text
                  style={{
                    color: c.foreground,
                    fontFamily: "Inter_500Medium",
                    fontSize: 13,
                  }}
                >
                  {familyCopied ? "Copied!" : "Protect family"}
                </Text>
              </Pressable>
            </View>
          )}
        </View>
      )}

      {/* Protect Family CTA when no result */}
      {!result && (
        <Pressable
          onPress={handleProtectFamily}
          style={({ pressed }) => [
            {
              marginTop: 16,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              paddingVertical: 12,
              paddingHorizontal: 14,
              borderRadius: 10,
              borderWidth: 1,
              borderColor: c.border,
              backgroundColor: c.card,
              opacity: pressed ? 0.7 : 1,
            },
          ]}
        >
          <Feather name="heart" size={14} color={c.pink} />
          <Text
            style={{
              color: c.foreground,
              fontFamily: "Inter_500Medium",
              fontSize: 13,
            }}
          >
            {familyCopied
              ? "Copied — paste in WhatsApp"
              : "Copy a warning to share with family"}
          </Text>
        </Pressable>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
  },
});
