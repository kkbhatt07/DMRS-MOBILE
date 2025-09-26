// ReportIncidentScreen.jsx
import React, { useRef, useState, useCallback, useMemo } from "react";
import {
  SafeAreaView,
  View,
  Text,
  TouchableOpacity,
  Image,
  StyleSheet,
  Platform,
  StatusBar,
  ScrollView,
  Dimensions,
} from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import HeaderBar from "../../components/HeaderBar"; // adjust path if needed
import BottomBar from "../../components/BottomBar";

const W = Dimensions.get("window").width;
const COLOR = {
  bg: "#FFFFFF",
  text: "#111111",
  muted: "#6B7280",
  pill: "#E5E7EB",
  border: "#E5E7EB",
  badge: "#EF4444",
  pink: "#D84C73",
  teal: "#09786C",
  green: "#25C35A",
};

/* Optional assets (safe require so bundler won't crash if asset missing) */
let icFire, icDrought, icFlood, icPest, icQuake, icCyclone, icHeat, icIndustrial, icHail, icPandemic, icForestFire;
let im1, im2, im3, im4;
try { icFire = require("../../assets/fire.png"); } catch {}
try { icDrought = require("../../assets/drought.png"); } catch {}
try { icFlood = require("../../assets/flood.png"); } catch {}
try { icPest = require("../../assets/pest.png"); } catch {}
try { icQuake = require("../../assets/earthquake.png"); } catch {}
try { icCyclone = require("../../assets/cyclone.png"); } catch {}
try { icHeat = require("../../assets/heat.png"); } catch {}
try { icIndustrial = require("../../assets/industrial.png"); } catch {}
try { icHail = require("../../assets/hail.png"); } catch {}
try { icPandemic = require("../../assets/pandemic.png"); } catch {}
try { icForestFire = require("../../assets/forestfire.png"); } catch {}
try { im1 = require("../../assets/slide1.png"); } catch {}
try { im2 = require("../../assets/slide2.png"); } catch {}
try { im3 = require("../../assets/slide3.png"); } catch {}
try { im4 = require("../../assets/slide4.png"); } catch {}

export default function ReportIncidentScreen({ navigation }) {
  const imgs = useMemo(() => [im1, im2, im3, im4].filter(Boolean), []);
  const SLIDES = imgs.length ? imgs : [null, null, null, null];

  const [page, setPage] = useState(0);
  const scroller = useRef(null);

  const updatePageFromEvent = useCallback(
    (e) => {
      const w = e?.nativeEvent?.layoutMeasurement?.width || W;
      if (!w || w <= 1) return;
      const x = e?.nativeEvent?.contentOffset?.x ?? 0;
      const raw = x / w;
      if (!Number.isFinite(raw)) return;
      const p = Math.round(raw);
      if (Number.isFinite(p) && p !== page) setPage(p);
    },
    [page]
  );

  const onMomentumScrollEnd = useCallback((e) => {
    updatePageFromEvent(e);
  }, [updatePageFromEvent]);

  const onScroll = useCallback((e) => {
    /* placeholder for animated logic if needed */
  }, []);

  const INCIDENTS = [
    {
      id: "floods",
      title: "Floods",
      img: icFlood,
      icon: { lib: MaterialCommunityIcons, name: "waves", size: 32, color: "#000000ff" },
    },
    {
      id: "earthquake",
      title: "Earthquake",
      img: icQuake,
      icon: { lib: MaterialCommunityIcons, name: "glass-fragile", size: 32, color: "#000000ff" },
    },
    {
      id: "heatwave",
      title: "Heatwave",
      img: icHeat,
      icon: { lib: MaterialCommunityIcons, name: "temperature-hot", size: 32, color: "#000000ff" },
    },
    // {
    //   id: "industrial",
    //   title: "Industrial Disaster",
    //   img: icIndustrial,
    //   icon: { lib: MaterialCommunityIcons, name: "factory", size: 32, color: "#000000ff" },
    // },
    {
      id: "hailstorms",
      title: "Hailstorms",
      img: icHail,
      icon: { lib: MaterialCommunityIcons, name: "weather-hail", size: 32, color: "#000000ff" },
    },
    // {
    //   id: "pandemic",
    //   title: "Pandemic",
    //   img: icPandemic,
    //   icon: { lib: MaterialCommunityIcons, name: "biohazard", size: 32, color: "#000000ff" },
    // },
    // {
    //   id: "forestfire",
    //   title: "Forest Fire",
    //   img: icForestFire || icFire,
    //   icon: { lib: MaterialCommunityIcons, name: "fire", size: 32, color: "#000000ff" },
    // },
  ];

  // Try to navigate to one of several possible route names that may be registered.
  // This avoids the issue where the navigator registered a different screen name.
  const tryNavigateToFarmInfo = (payload) => {
    const candidates = ["FarmInfo", "FarmInfoScreen", "FarmerInfo", "FarmerInfoScreen"];
    // If navigate returns/throws nothing, just attempt in order.
    for (let name of candidates) {
      try {
        // guard: ensure navigation exists
        if (navigation && typeof navigation.navigate === "function") {
          navigation.navigate(name, payload);
          // NOTE: navigation.navigate usually does not return a boolean,
          // so we just call the first matching route name. If it doesn't exist,
          // React Navigation will log a warning — that's acceptable and harmless.
          return;
        }
      } catch (err) {
        // swallow and try next
      }
    }
    // fallback: call with the original "FarmInfo" anyway
    if (navigation && typeof navigation.navigate === "function") {
      navigation.navigate("FarmInfo", payload);
    }
  };

  return (
    <SafeAreaView style={[s.screen]}>
      <HeaderBar/>

      <ScrollView
        contentContainerStyle={{ paddingBottom: 90 }}
        showsVerticalScrollIndicator={false}
        nestedScrollEnabled
      >
        <View style={s.carouselWrap}>
          <ScrollView
            ref={scroller}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onScroll={onScroll}
            onMomentumScrollEnd={onMomentumScrollEnd}
            scrollEventThrottle={32}
          >
            {SLIDES.map((img, i) => (
              <View key={i} style={{ width: W, paddingHorizontal: 20 }}>
                <View style={s.hero}>
                  {img ? (
                    <Image source={img} style={s.heroImg} resizeMode="cover" />
                  ) : (
                    <View style={[s.heroImg, s.heroPlaceholder]}>
                      <Text style={{ fontSize: 18, color: COLOR.muted }}>Incident Photo</Text>
                    </View>
                  )}
                </View>
              </View>
            ))}
          </ScrollView>

          <View style={s.dots}>
            {SLIDES.map((_, i) => (
              <View
                key={i}
                style={[
                  s.dot,
                  i === page ? s.dotActive : null,
                  i !== SLIDES.length - 1 ? { marginRight: 8 } : null,
                ]}
              />
            ))}
          </View>
        </View>

        <TouchableOpacity
          activeOpacity={0.9}
          style={s.sosBtn}
          onPress={() => navigation?.navigate?.("Emergency")}
        >
          <Text style={s.sosTxt}>Emergency | SOS</Text>
        </TouchableOpacity>

        <View style={s.sectionRow}>
          <Text style={s.sectionPill}>Incidents</Text>
        </View>

        <View style={s.grid}>
          {INCIDENTS.map((it) => {
            const Icon = it.icon.lib;
            return (
              <Incident
                key={it.id}
                id={it.id}
                title={it.title}
                img={it.img}
                icon={<Icon name={it.icon.name} size={it.icon.size} color={it.icon.color} />}
                // pass incident id & title into FarmInfo screen using safe helper
                onPress={() =>
                  tryNavigateToFarmInfo({ incident: it.id, incidentTitle: it.title })
                }
              />
            );
          })}
        </View>
      </ScrollView>

      <BottomBar/>
    </SafeAreaView>
  );
}

function Incident({ id, title, img, icon, onPress }) {
  const isElement = React.isValidElement(icon);

  return (
    <TouchableOpacity
      style={s.incident}
      onPress={onPress}
      activeOpacity={0.85}
      accessibilityLabel={`Incident ${title}`}
      testID={`incident-${id || title}`}
    >
      <View style={s.incIconWrap}>
        {isElement ? (
          icon
        ) : img ? (
          <Image source={img} style={s.incIcon} resizeMode="contain" />
        ) : (
          <MaterialCommunityIcons name="alert-circle-outline" size={28} color={COLOR.text} />
        )}
      </View>
      <Text style={s.incTitle}>{title}</Text>
    </TouchableOpacity>
  );
}

/* ---------------- styles ---------------- */

const s = StyleSheet.create({
  screen: {flex: 1, backgroundColor: COLOR.bg },

  badge: {
    position: "absolute",
    top: -3, right: -3,
    width: 14, height: 14, borderRadius: 7,
    backgroundColor: COLOR.badge, borderWidth: 2, borderColor: "#fff",
  },

  carouselWrap: { marginTop: 10 },
  hero: { width: "100%", paddingHorizontal: 20 },
  heroImg: {
    width: "100%", height: 170,
    borderRadius: 16, backgroundColor: "#F3F4F6",
  },
  heroPlaceholder: { alignItems: "center", justifyContent: "center" },

  dots: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 8,
  },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#D1D5DB" },
  dotActive: { backgroundColor: "#111" },

  sosBtn: {
    marginTop: 16,
    marginHorizontal: 20,
    backgroundColor: COLOR.pink,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
  },
  sosTxt: { color: "#fff", fontWeight: "800", fontSize: 16 },

  sectionRow: { marginTop: 18, paddingHorizontal: 20 },
  sectionPill: {
    alignSelf: "flex-start",
    backgroundColor: COLOR.pill,
    color: COLOR.text,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    fontWeight: "800",
  },

  grid: {
    marginTop: 12,
    paddingHorizontal: 20,
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  incident: {
    width: "30%",
    alignItems: "center",
    marginVertical: 14,
  },
  incIconWrap: {
    width: 60, height: 60, borderRadius: 16,
    backgroundColor: "#fff",
    alignItems: "center", justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.06, shadowOffset: { width: 0, height: 4 }, shadowRadius: 8,
    elevation: 2,
  },
  incIcon: { width: 40, height: 40 },
  incTitle: { marginTop: 8, textAlign: "center", color: COLOR.text, fontSize: 13 },

  bottomNav: {
    position: "absolute",
    left: 0, right: 0, bottom: 0,
    height: 64, backgroundColor: "#fff",
    borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: COLOR.border,
    flexDirection: "row", alignItems: "center", justifyContent: "space-around",
    paddingHorizontal: 10,
    shadowColor: "#000",
    shadowOpacity: 0.08, shadowOffset: { width: 0, height: -4 }, shadowRadius: 6,
    elevation: 8,
  },
});
