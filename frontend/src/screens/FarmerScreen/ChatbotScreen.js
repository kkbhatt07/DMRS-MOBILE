// src/screens/ChatbotScreen.js
import React, { useMemo } from "react";
import { SafeAreaView, StyleSheet, View, ActivityIndicator } from "react-native";
import { WebView } from "react-native-webview";

export default function ChatbotScreen({ route }) {
  const chatbotId = route?.params?.chatbotId ?? "yFkH07s99kLf-SR11JLLc";
  const domain = route?.params?.domain ?? "www.chatbase.co";

  const html = useMemo(() => {
    return `
      <!doctype html>
      <html>
        <head>
          <meta charset="utf-8"/>
          <meta name="viewport" content="width=device-width, initial-scale=1"/>
          <title>Kisan Sakha Chatbot</title>
          <style>
            html, body {
              height: 100%;
              margin: 0;
              padding: 0;
              background: linear-gradient(135deg, #e8f5e9, #c8e6c9);
              font-family: 'Inter', sans-serif;
              display: flex;
              align-items: center;
              justify-content: center;
              color: #1b5e20;
              overflow: hidden;
            }
            .content {
              text-align: center;
              max-width: 90%;
              padding: 20px;
              background: rgba(255, 255, 255, 0.85);
              border-radius: 16px;
              box-shadow: 0 4px 12px rgba(0,0,0,0.1);
              animation: fadeIn 1s ease-in-out;
            }
            h1 {
              font-size: 22px;
              margin-bottom: 10px;
              color: #2e7d32;
              font-weight: 700;
            }
            p {
              font-size: 15px;
              opacity: 0.85;
              line-height: 1.5;
              color: #33691e;
              margin: 0 auto;
              max-width: 300px;
            }
            #root {
              position: fixed;
              bottom: 24px;
              right: 24px;
            }
            @keyframes fadeIn {
              from { opacity: 0; transform: translateY(10px); }
              to { opacity: 1; transform: translateY(0); }
            }
          </style>
        </head>
        <body>
          <div class="content">
            <h1>Welcome to Kisan Sakha</h1>
            <p>
              Ask your farming-related questions and get quick answers in your language.<br/>
              खेती से जुड़े अपने सवाल पूछें और तुरंत जवाब पाएं — आपकी भाषा में।
            </p>
          </div>

          <div id="root"></div>

          <script>
            (function() {
              const loadChatbase = () => {
                const script = document.createElement("script");
                script.src = "https://${domain}/embed.min.js";
                script.setAttribute("chatbotId", "${chatbotId}");
                script.setAttribute("domain", "${domain}");
                script.defer = true;
                document.body.appendChild(script);
              };
              if (document.readyState === "complete") loadChatbase();
              else window.addEventListener("load", loadChatbase);
            })();
          </script>
        </body>
      </html>
    `;
  }, [chatbotId, domain]);

  return (
    <SafeAreaView style={styles.container}>
      <WebView
        originWhitelist={["*"]}
        source={{ html }}
        startInLoadingState={true}
        renderLoading={() => (
          <View style={styles.loading}>
            <ActivityIndicator size="large" color="#2e7d32" />
          </View>
        )}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        mixedContentMode="always"
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#e8f5e9" },
  loading: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    justifyContent: "center",
    alignItems: "center",
  },
});
// src/screens/ChatbotScreen.js