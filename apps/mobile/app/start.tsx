import { Redirect, router } from "expo-router";
import { StyleSheet, View } from "react-native";
import type { ProjectKind } from "@saqf/engine";
import { useFlat } from "@/state/flat";
import { useColors } from "@/theme";
import { Button, Card, Hero, Screen, Txt } from "@/ui";

const DEMOS: [ProjectKind, string, string][] = [
  ["flat", "شقة تجريبية", "ريسبشن وأوضتين وحمام ومطبخ"],
  ["villa", "فيلا تجريبية", "دورين وسلم وواجهة وسطح"],
  ["commercial", "محل تجريبي", "صالة عرض ومكتب وواجهة زجاج"],
];

/** أول شاشة: تبدأ شقة جديدة، أو تجرّب ببيانات جاهزة */
export default function Start() {
  const { flat, start } = useFlat();
  const c = useColors();
  if (flat) return <Redirect href="/" />;

  const go = (from: "new" | ProjectKind) => {
    start(from);
    router.replace(from === "new" ? "/add" : "/");
  };

  return (
    <Screen
      top={
        <Hero>
          <Txt variant="big" style={{ color: c.yellow }}>
            سقف
          </Txt>
          <Txt variant="title" style={{ color: c.heroText }}>
            اعرف تشطيب شقتك هيتكلف كام، قبل ما تبدأ.
          </Txt>
          <Txt style={{ color: c.heroMuted }}>
            دخّل مقاسات الأوض، وإحنا نحسب البنود والكميات والتكلفة بأسعار موردين إسكندرية، ونساعدك تفضل تحت ميزانيتك.
          </Txt>
        </Hero>
      }
    >
      <Button title="ابدأ شقتي" variant="yellow" onPress={() => go("new")} />
      <Txt variant="h2">أو جرّب الأول</Txt>
      {DEMOS.map(([kind, title, hint]) => (
        <Card key={kind} style={styles.demo}>
          <View style={{ flex: 1 }}>
            <Txt weight="bold">{title}</Txt>
            <Txt variant="small" muted>
              {hint}
            </Txt>
          </View>
          <Button title="جرّب" variant="outline" size="sm" accessibilityLabel={`جرّب ${title}`} onPress={() => go(kind)} />
        </Card>
      ))}
      <Txt variant="small" muted>
        بياناتك محفوظة على الموبايل ده بس. الأسعار في النسخة دي تقديرية.
      </Txt>
    </Screen>
  );
}

const styles = StyleSheet.create({
  demo: { flexDirection: "row", alignItems: "center" },
});
