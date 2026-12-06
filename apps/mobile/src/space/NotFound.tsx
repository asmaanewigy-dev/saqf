import { router } from "expo-router";
import { Button, Screen, Txt } from "@/ui";

export function NotFound() {
  return (
    <Screen>
      <Txt variant="title">الحيز ده مش موجود</Txt>
      <Button title="رجوع للشقة" variant="outline" onPress={() => router.replace("/")} />
    </Screen>
  );
}
