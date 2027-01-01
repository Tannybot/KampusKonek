import "./global.css";
import { useEffect, useRef, useState } from "react";
import { BackHandler, Image, Linking, Platform, Pressable, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import Animated, { FadeIn } from "react-native-reanimated";
import { WebView } from "react-native-webview";

function campusUrl() {
  const host = Platform.OS === "android" ? "10.0.2.2" : "localhost";
  const configured =
    process.env.EXPO_PUBLIC_CAMPUS_URL?.trim() || (__DEV__ && `http://${host}:3000`);
  if (!configured) return null;
  try {
    const url = new URL(configured);
    return url.protocol === "https:" || url.protocol === "http:" ? url : null;
  } catch {
    return null;
  }
}

const base = campusUrl();
const flatUrl = base && new URL(base.href);
if (flatUrl) flatUrl.searchParams.set("view", "2d");

function Campus() {
  const browser = useRef<WebView>(null);
  const [error, setError] = useState(false),
    [attempt, retry] = useState(0),
    [flat, setFlat] = useState(false);
  function reload(mode: boolean) {
    setFlat(mode);
    retry((n) => n + 1);
    setError(false);
  }
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (!browser.current) return false;
      browser.current.injectJavaScript(
        `if(document.querySelector('[aria-label="Close"]'))document.querySelector('[aria-label="Close"]').click();else window.ReactNativeWebView.postMessage('exit');true;`,
      );
      return true;
    });
    return () => sub.remove();
  }, []);
  if (!base || error)
    return (
      <Animated.ScrollView
        entering={FadeIn}
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: "center",
          alignItems: "center",
          padding: 16,
        }}
      >
        <Image
          source={require("./assets/snsu-seal.png")}
          accessibilityLabel="SNSU seal"
          style={{ width: 96, height: 96, marginBottom: 16 }}
        />
        <Text className="text-2xl font-bold text-[#152b25]">KampusKonek</Text>
        <Text className="mt-4 text-base text-center text-[#4c615a]">
          {!base
            ? "Set EXPO_PUBLIC_CAMPUS_URL before building."
            : "Campus unavailable. Check your connection and try again."}
        </Text>
        {base && (
          <View className="flex-row flex-wrap justify-center gap-2 mt-6">
            {[false, true].map((mode) => (
              <Pressable
                key={String(mode)}
                className={mode ? "rounded-2xl bg-[#edf1ef] p-4" : "rounded-2xl bg-[#00644c] p-4"}
                onPress={() => reload(mode)}
              >
                <Text
                  className={
                    mode ? "text-base font-bold text-[#152b25]" : "text-base font-bold text-white"
                  }
                >
                  {mode ? "Open 2D map" : "Retry"}
                </Text>
              </Pressable>
            ))}
          </View>
        )}
      </Animated.ScrollView>
    );
  const uri = flat ? flatUrl!.href : base.href;
  return (
    <WebView
      key={attempt}
      ref={browser}
      source={{ uri }}
      style={{ flex: 1 }}
      javaScriptEnabled
      domStorageEnabled
      scrollEnabled={false}
      bounces={false}
      onError={() => setError(true)}
      onHttpError={(e) => {
        if (e.nativeEvent.url === uri) setError(true);
      }}
      onMessage={(e) => {
        if (e.nativeEvent.data === "exit") BackHandler.exitApp();
      }}
      onShouldStartLoadWithRequest={({ url }) => {
        if (url === "about:blank") return true;
        try {
          if (new URL(url).origin === base.origin) return true;
        } catch {
          return false;
        }
        if (url.startsWith("https://")) void Linking.openURL(url).catch(() => {});
        return false;
      }}
      setSupportMultipleWindows={false}
      onRenderProcessGone={() => reload(true)}
      onContentProcessDidTerminate={() => reload(true)}
    />
  );
}
export default function App() {
  return (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: "#eaf6eb" }}>
        <StatusBar style="dark" />
        <Campus />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
