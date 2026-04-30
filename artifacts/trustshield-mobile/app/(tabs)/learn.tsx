import React from "react";
import { Platform, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";

import { useColors } from "@/hooks/useColors";

type IconName = React.ComponentProps<typeof Feather>["name"];

interface Article {
  title: string;
  desc: string;
  icon: IconName;
}

const ARTICLES: Article[] = [
  {
    title: "Never share your OTP",
    desc: "Banks, SARS, and delivery services will never ask for your one-time PIN. Anyone asking for it is a scammer.",
    icon: "key",
  },
  {
    title: "Check links carefully",
    desc: "Fake links are designed to look real: g00gle.com, paypa1.com, fnb-secure.xyz. Inspect the domain before you tap.",
    icon: "link",
  },
  {
    title: "Too good to be true = scam",
    desc: "Winning prize money you never entered, free iPhones, or guaranteed investments are always fake. No exceptions.",
    icon: "star",
  },
  {
    title: "Call official numbers directly",
    desc: "If a message claims to be from your bank or a brand, hang up and call the number on the back of your card or the official website.",
    icon: "phone",
  },
  {
    title: "Watch for urgency and fear",
    desc: 'Scammers create panic — "your account will be closed", "act in 1 hour". Slow down. A real company gives you time.',
    icon: "mail",
  },
  {
    title: "Never send money to strangers",
    desc: "Romance scams, fake job recruiters, and \"investment mentors\" all end the same way. If you've never met them, don't pay them.",
    icon: "user-x",
  },
];

export default function LearnScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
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
            backgroundColor: "rgba(59, 130, 246, 0.1)",
            alignItems: "center",
            justifyContent: "center",
            marginBottom: 12,
          }}
        >
          <Feather name="book-open" size={20} color={c.primary} />
        </View>
        <Text
          style={{
            color: c.foreground,
            fontFamily: "Inter_700Bold",
            fontSize: 26,
            lineHeight: 32,
          }}
        >
          Learn protection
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
          Simple rules that stop most scams before they start.
        </Text>
      </View>

      <View style={{ gap: 10 }}>
        {ARTICLES.map((article, i) => (
          <View
            key={i}
            style={{
              backgroundColor: c.card,
              borderColor: c.border,
              borderWidth: 1,
              borderRadius: 14,
              padding: 14,
            }}
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 10,
                marginBottom: 6,
              }}
            >
              <View
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 8,
                  backgroundColor: "rgba(59, 130, 246, 0.12)",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Feather name={article.icon} size={15} color={c.primary} />
              </View>
              <Text
                style={{
                  color: c.foreground,
                  fontFamily: "Inter_600SemiBold",
                  fontSize: 15,
                  flex: 1,
                }}
              >
                {article.title}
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
              {article.desc}
            </Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}
