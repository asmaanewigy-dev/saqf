import { Alexandria_700Bold } from "@expo-google-fonts/alexandria/700Bold";
import { IBMPlexSansArabic_400Regular } from "@expo-google-fonts/ibm-plex-sans-arabic/400Regular";
import { IBMPlexSansArabic_500Medium } from "@expo-google-fonts/ibm-plex-sans-arabic/500Medium";
import { IBMPlexSansArabic_700Bold } from "@expo-google-fonts/ibm-plex-sans-arabic/700Bold";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { CatalogProvider } from "@/state/catalog";
import { FlatProvider, useFlat } from "@/state/flat";
import { useColors } from "@/theme";
import { ToastProvider } from "@/ui";

void SplashScreen.preventAutoHideAsync().catch(() => undefined);

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({ Alexandria_700Bold, IBMPlexSansArabic_400Regular, IBMPlexSansArabic_500Medium, IBMPlexSansArabic_700Bold });
  const c = useColors();
  return (
    <SafeAreaProvider>
      <FlatProvider>
        <CatalogProvider>
          <ToastProvider>
            {/* التطبيق كله من اليمين للشمال، مهما كانت لغة الموبايل */}
            <View style={{ flex: 1, direction: "rtl", backgroundColor: c.ground }}>
              <StatusBar style="auto" />
              <Gate fontsReady={fontsLoaded || !!fontError} />
            </View>
          </ToastProvider>
        </CatalogProvider>
      </FlatProvider>
    </SafeAreaProvider>
  );
}

/** بيستنى الخطوط والشقة المحفوظة قبل ما يشيل شاشة البداية */
function Gate({ fontsReady }: { fontsReady: boolean }) {
  const { ready } = useFlat();
  const c = useColors();
  const show = fontsReady && ready;
  useEffect(() => {
    if (show) void SplashScreen.hideAsync().catch(() => undefined);
  }, [show]);
  if (!show) return null;
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.ground } }} />;
}
