import "./global.css";
import { useEffect, useRef, useState } from "react";
import { BackHandler, Image, Linking, Platform, Pressable, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import Animated, { FadeIn } from "react-native-reanimated";
import { WebView } from "react-native-webview";

const base =
  process.env.EXPO_PUBLIC_CAMPUS_URL ||
  (__DEV__ ? "http://" + (Platform.OS === "android" ? "10.0.2.2" : "localhost") + ":3000" : "");
function Campus() {
  const browser = useRef<WebView>(null);
  const [error, setError] = useState(false),
    [attempt, retry] = useState(0),
    [flat, setFlat] = useState(false);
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
                onPress={() => {
                  setFlat(mode);
                  retry((n) => n + 1);
                  setError(false);
                }}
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
  return (
    <WebView
      key={attempt}
      ref={browser}
      source={{ uri: base + (flat ? "/?view=2d" : "") }}
      style={{ flex: 1 }}
      javaScriptEnabled
      domStorageEnabled
      scrollEnabled={false}
      bounces={false}
      onError={() => setError(true)}
      onHttpError={(e) => {
        if (e.nativeEvent.url === base + "/") setError(true);
      }}
      onMessage={(e) => {
        if (e.nativeEvent.data === "exit") BackHandler.exitApp();
      }}
      onShouldStartLoadWithRequest={({ url }) => {
        if (url === "about:blank" || new URL(url).origin === new URL(base).origin) return true;
        if (url.startsWith("https://")) void Linking.openURL(url);
        return false;
      }}
      setSupportMultipleWindows={false}
      onRenderProcessGone={() => {
        setFlat(true);
        retry((n) => n + 1);
      }}
      onContentProcessDidTerminate={() => {
        setFlat(true);
        retry((n) => n + 1);
      }}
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
