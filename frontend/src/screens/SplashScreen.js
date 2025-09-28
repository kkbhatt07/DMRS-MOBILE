import React from "react";
import {
  SafeAreaView,
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
} from "react-native";

import heroImg from "../../assets/home_img.png";     
import logoImg from "../../assets/home_logo.png";         

export default function SplashScreen({ navigation }) {
  return (
    <SafeAreaView style={s.screen}>
      <StatusBar barStyle="dark-content" />
      <View style={s.container}>
        {/* Hero Image with rounded corners */}
        <View style={s.heroWrap}>
          <Image source={heroImg} style={s.heroImage} resizeMode="cover" />

          {/* Circular logo overlapping the hero image */}
          <View style={s.logoBadge}>
            <Image source={logoImg} style={s.logo} resizeMode="contain" />
          </View>
        </View>

        {/* Title + subtitle */}
        <Text style={s.title}>
          Disaster Management{"\n"}Relief System
        </Text>
        <Text style={s.subtitle}>
          Powered by MoA&FW
        </Text>

        {/* Next button */}
        <TouchableOpacity
          style={s.btn}
          onPress={() => navigation?.navigate?.("UserType")}
          activeOpacity={0.85}
        >
          <Text style={s.btnText}>Next  →</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#fff" },
  container: {
    flex: 1,
    paddingHorizontal: 0,
    paddingTop: 0,
  },

  // ----- Hero image -----
  heroWrap: {
    width: "100%",
    borderRadius: 30,
    marginTop: 70,
    elevation: 3,
    position: "relative", 
  },
  heroImage: {
    width: "100%",
    borderRadius: 30,
    height: 350 ,
  },

  // ----- Circular overlapping logo -----
  logoBadge: {
    position: "absolute",
    bottom: -50,           
    alignSelf: "center",   
    width: 110,
    height: 110,
    borderRadius: "50%",
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },
  logo: { width: "100%", height: "100%" },

  // ----- Text -----
  title: {
    marginTop: 100,            
    textAlign: "center",
    fontSize: 30,
    lineHeight: 40,
    fontWeight: "800",
    color: "#111",
  },
  subtitle: {
    marginTop: 15,
    fontWeight: "800",
    textAlign: "center",
    fontSize: 14,
    paddingTop: 10,
    color: "#111",
  },

  // ----- Button -----
  btn: {
  marginTop: 50,
  backgroundColor: "#25C35A",
  paddingVertical: 14,
  borderRadius: 5,
  alignItems: "center",
  width: 190,                
  alignSelf: "center",  
  },
  btnText: {
    color: "#fff",
    fontWeight: "300",
    fontSize: 16,
  },
});
